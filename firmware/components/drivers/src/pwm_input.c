#include "drivers/pwm_input.h"

#include <stdbool.h>
#include <stdint.h>
#include <string.h>

#include "bsp/board_pins.h"
#include "common/light_types.h"
#include "driver/gpio.h"
#include "esp_attr.h"
#include "esp_log.h"
#include "esp_timer.h"
#include "freertos/FreeRTOS.h"
#include "freertos/task.h"

#define TAG "pwm_input"

/* 每通道保存最近 3 个有效脉宽做中值滤波 */
#define PWM_IN_FILTER_DEPTH 3

typedef struct {
    int64_t rise_us;          /* 上升沿时间戳 */
    bool has_rise;            /* 是否已记录到上升沿 */
    uint16_t samples[PWM_IN_FILTER_DEPTH]; /* 有效脉宽环形缓冲 */
    uint8_t sample_count;     /* 已累积的有效样本数，最大 3 */
    uint8_t sample_idx;       /* 环形缓冲下一个写入位置 */
    uint16_t width_us;        /* 中值滤波后的脉宽 */
    int64_t last_valid_us;    /* 最近一次有效脉宽的时间戳 */
    bool has_valid;           /* 是否收到过有效脉宽 */
} pwm_input_ch_state_t;

static pwm_input_ch_state_t s_ch[LIGHT_IN_COUNT];
/* 引脚表在初始化时缓存，ISR 内不调用可能位于 Flash 的 board_input_pin() */
static int s_pins[LIGHT_IN_COUNT];
static portMUX_TYPE s_lock = portMUX_INITIALIZER_UNLOCKED;
/* true 时由控制台注入样本接管，ISR 忽略真实引脚边沿 */
static bool s_override_active;

/* 中值滤波：1 个样本取自身，2 个取平均，3 个取中间值 */
static inline __attribute__((always_inline)) uint16_t median_filter(const uint16_t *samples, uint8_t count)
{
    if (count == 1) {
        return samples[0];
    }
    if (count == 2) {
        return (uint16_t)(((uint32_t)samples[0] + (uint32_t)samples[1] + 1u) / 2u);
    }

    /* count == 3：三数排序后取中间值，排序顺序不影响结果 */
    uint16_t a = samples[0];
    uint16_t b = samples[1];
    uint16_t c = samples[2];
    if (a > b) {
        uint16_t t = a;
        a = b;
        b = t;
    }
    if (b > c) {
        uint16_t t = b;
        b = c;
        c = t;
    }
    if (a > b) {
        uint16_t t = a;
        a = b;
        b = t;
    }
    return b;
}

/* 清空单个通道状态（调用方需持有 s_lock） */
static inline __attribute__((always_inline)) void reset_channel_locked(int ch)
{
    memset(&s_ch[ch], 0, sizeof(s_ch[ch]));
}

/* 接收一个有效脉宽样本：真实 PWM 中断与控制台注入共用同一套中值滤波逻辑 */
static inline __attribute__((always_inline)) void accept_sample_locked(int ch, uint16_t width, int64_t now_us)
{
    pwm_input_ch_state_t *st = &s_ch[ch];
    st->samples[st->sample_idx] = width;
    st->sample_idx = (uint8_t)((st->sample_idx + 1u) % PWM_IN_FILTER_DEPTH);
    if (st->sample_count < PWM_IN_FILTER_DEPTH) {
        st->sample_count++;
    }
    st->width_us = median_filter(st->samples, st->sample_count);
    st->last_valid_us = now_us;
    st->has_valid = true;
}

/* 双边沿中断：只做时间戳与脉宽计算，禁止日志/阻塞/动态内存 */
static void IRAM_ATTR pwm_input_isr(void *arg)
{
    int ch = (int)(intptr_t)arg;
    if (ch < 0 || ch >= LIGHT_IN_COUNT) {
        return;
    }

    int pin = s_pins[ch];
    if (pin < 0) {
        return;
    }

    int64_t now_us = esp_timer_get_time();
    int level = gpio_get_level((gpio_num_t)pin);

    portENTER_CRITICAL_ISR(&s_lock);
    pwm_input_ch_state_t *st = &s_ch[ch];

    if (s_override_active) {
        /* 控制台接管期间忽略真实引脚边沿，避免与注入样本混入同一滤波器 */
        st->has_rise = false;
    } else if (level != 0) {
        /* 上升沿：记录时间戳，等待下降沿算脉宽 */
        st->rise_us = now_us;
        st->has_rise = true;
    } else if (st->has_rise) {
        /* 下降沿：计算脉宽，仅合法范围视为有效样本 */
        int64_t width = now_us - st->rise_us;
        if (width >= PWM_IN_MIN_US && width <= PWM_IN_MAX_US) {
            accept_sample_locked(ch, (uint16_t)width, now_us);
        }
        /* 无论脉宽是否合法都清上升沿标志，避免跨周期误算 */
        st->has_rise = false;
    }
    portEXIT_CRITICAL_ISR(&s_lock);
}

esp_err_t pwm_input_init(void)
{
    /* 清空各通道状态，避免重复初始化残留旧数据 */
    s_override_active = false;
    memset(s_ch, 0, sizeof(s_ch));

    board_pwm_inputs_init();

    esp_err_t err = gpio_install_isr_service(0);
    if (err != ESP_OK && err != ESP_ERR_INVALID_STATE) {
        ESP_LOGE(TAG, "GPIO ISR 服务安装失败: %s", esp_err_to_name(err));
        return err;
    }

    for (int ch = 0; ch < LIGHT_IN_COUNT; ch++) {
        int pin = board_input_pin(ch);
        if (pin < 0) {
            ESP_LOGE(TAG, "输入通道 %d 无对应引脚", ch);
            return ESP_ERR_INVALID_ARG;
        }
        s_pins[ch] = pin;
        err = gpio_isr_handler_add((gpio_num_t)pin, pwm_input_isr, (void *)(intptr_t)ch);
        if (err != ESP_OK) {
            ESP_LOGE(TAG, "通道 %d(GPIO%d) 中断注册失败: %s", ch, pin, esp_err_to_name(err));
            return err;
        }
    }
    return ESP_OK;
}

void pwm_input_get_snapshot(light_input_snapshot_t *out)
{
    if (!out) {
        return;
    }

    uint16_t width_us[LIGHT_IN_COUNT];
    int64_t last_valid_us[LIGHT_IN_COUNT];
    bool has_valid[LIGHT_IN_COUNT];

    /* 临界区只拷贝几个标量，耗时极短 */
    taskENTER_CRITICAL(&s_lock);
    for (int i = 0; i < LIGHT_IN_COUNT; i++) {
        width_us[i] = s_ch[i].width_us;
        last_valid_us[i] = s_ch[i].last_valid_us;
        has_valid[i] = s_ch[i].has_valid;
    }
    taskEXIT_CRITICAL(&s_lock);

    int64_t now_us = esp_timer_get_time();
    for (int i = 0; i < LIGHT_IN_COUNT; i++) {
        bool valid = has_valid[i] && (now_us - last_valid_us[i] <= PWM_IN_TIMEOUT_US);
        out->valid[i] = valid;
        out->width_us[i] = valid ? width_us[i] : 0;
    }
}

bool pwm_input_override_active(void)
{
    bool active;
    taskENTER_CRITICAL(&s_lock);
    active = s_override_active;
    taskEXIT_CRITICAL(&s_lock);
    return active;
}

esp_err_t pwm_input_override_set(const light_input_snapshot_t *snap)
{
    if (!snap) {
        return ESP_ERR_INVALID_ARG;
    }

    int64_t now_us = esp_timer_get_time();
    bool was_active;

    taskENTER_CRITICAL(&s_lock);
    was_active = s_override_active;
    if (!s_override_active) {
        /* 进入接管先清空真实通道旧样本，避免接收机样本混入中值滤波 */
        for (int i = 0; i < LIGHT_IN_COUNT; i++) {
            reset_channel_locked(i);
        }
        s_override_active = true;
    }
    for (int i = 0; i < LIGHT_IN_COUNT; i++) {
        uint16_t w = snap->width_us[i];
        if (snap->valid[i] && w >= PWM_IN_MIN_US && w <= PWM_IN_MAX_US) {
            /* 每次注入等效 2 个相同脉冲：3 点中值滤波立即收敛到新值 */
            accept_sample_locked(i, w, now_us);
            accept_sample_locked(i, w, now_us);
        } else {
            /* 显式无效或脉宽越界：立即清掉该通道，等同信号丢失 */
            reset_channel_locked(i);
        }
    }
    taskEXIT_CRITICAL(&s_lock);

    if (!was_active) {
        ESP_LOGI(TAG, "控制台输入接管已启用（%dms 无刷新按信号丢失处理）",
                 (int)(PWM_IN_TIMEOUT_US / 1000));
    }
    return ESP_OK;
}

void pwm_input_override_clear(void)
{
    bool was_active;

    taskENTER_CRITICAL(&s_lock);
    was_active = s_override_active;
    if (s_override_active) {
        s_override_active = false;
        /* 回到真实 PWM：清空注入样本，由后续真实脉冲重新建立有效值 */
        for (int i = 0; i < LIGHT_IN_COUNT; i++) {
            reset_channel_locked(i);
        }
    }
    taskEXIT_CRITICAL(&s_lock);

    if (was_active) {
        ESP_LOGI(TAG, "控制台输入接管已退出，恢复真实 PWM 输入");
    }
}
