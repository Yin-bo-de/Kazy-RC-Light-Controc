#include "app/light_app.h"

#include <stdbool.h>
#include <stdint.h>
#include <string.h>

#include "app/light_logic.h"
#include "app/web_console.h"
#include "common/light_types.h"
#include "drivers/light_output.h"
#include "drivers/pwm_input.h"
#include "esp_err.h"
#include "esp_log.h"
#include "esp_ota_ops.h"
#include "esp_task_wdt.h"
#include "esp_timer.h"
#include "freertos/FreeRTOS.h"
#include "freertos/semphr.h"
#include "freertos/task.h"
#include "services/config_store.h"

#define TAG "light_app"

/* 任务周期 20ms，对应 50Hz RC PWM 的两个周期 */
#define LIGHT_TASK_PERIOD_MS 20

/* 上电后中位校准窗口 1s */
#define LIGHT_CALIB_WINDOW_MS 1000

/* 中位校准可接受范围，偏离说明上电时摇杆不在中位 */
#define LIGHT_CALIB_MIN_US 1400
#define LIGHT_CALIB_MAX_US 1600

/* 任务看门狗超时 5s，与 sdkconfig.defaults 中 CONFIG_ESP_TASK_WDT_TIMEOUT_S 一致 */
#define LIGHT_WDT_TIMEOUT_MS 5000

static light_logic_t s_logic;
static light_config_t s_cfg;
/* 灯控任务与 Web 控制台共享的状态，统一由 s_lock 保护 */
static SemaphoreHandle_t s_lock;
static light_output_mask_t s_last_mask;
static light_input_snapshot_t s_last_inputs;

static void light_task(void *arg)
{
    (void)arg;

    /* 接入任务看门狗；IDF 启动阶段可能已初始化 TWDT，此时返回 INVALID_STATE 视为正常 */
    const esp_task_wdt_config_t wdt_cfg = {
        .timeout_ms = LIGHT_WDT_TIMEOUT_MS,
        .idle_core_mask = 0,
        .trigger_panic = true,
    };
    esp_err_t err = esp_task_wdt_init(&wdt_cfg);
    if (err != ESP_OK && err != ESP_ERR_INVALID_STATE) {
        ESP_LOGW(TAG, "任务看门狗初始化失败: %s", esp_err_to_name(err));
    }
    err = esp_task_wdt_add(NULL);
    if (err != ESP_OK) {
        ESP_LOGW(TAG, "接入任务看门狗失败: %s", esp_err_to_name(err));
    }

    TickType_t last_wake = xTaskGetTickCount();
    const uint32_t start_ms = (uint32_t)(esp_timer_get_time() / 1000);

    /* 上电前 1s 中位校准累计量 */
    bool calib_done = false;
    uint32_t thr_sum = 0;
    uint32_t steer_sum = 0;
    uint32_t thr_count = 0;
    uint32_t steer_count = 0;
    uint16_t thr_min = UINT16_MAX;
    uint16_t thr_max = 0;
    uint16_t steer_min = UINT16_MAX;
    uint16_t steer_max = 0;

    for (;;) {
        light_input_snapshot_t real_snap;
        pwm_input_get_snapshot(&real_snap);
        uint32_t now_ms = (uint32_t)(esp_timer_get_time() / 1000);

        xSemaphoreTake(s_lock, portMAX_DELAY);
        /* 遥控与网页注入统一从 pwm_input 快照出口进入状态机 */
        light_input_snapshot_t snap = real_snap;

        /* 中位校准只做一次：窗口内累计 THR/STEER 有效样本，到点判定 */
        if (!calib_done) {
            if (snap.valid[LIGHT_IN_THR]) {
                uint16_t w = snap.width_us[LIGHT_IN_THR];
                thr_sum += w;
                thr_count++;
                if (w < thr_min) {
                    thr_min = w;
                }
                if (w > thr_max) {
                    thr_max = w;
                }
            }
            if (snap.valid[LIGHT_IN_STEER]) {
                uint16_t w = snap.width_us[LIGHT_IN_STEER];
                steer_sum += w;
                steer_count++;
                if (w < steer_min) {
                    steer_min = w;
                }
                if (w > steer_max) {
                    steer_max = w;
                }
            }

            if ((uint32_t)(now_ms - start_ms) >= LIGHT_CALIB_WINDOW_MS) {
                calib_done = true;
                bool thr_ok = thr_count > 0 &&
                              thr_min >= LIGHT_CALIB_MIN_US && thr_max <= LIGHT_CALIB_MAX_US;
                bool steer_ok = steer_count > 0 &&
                                steer_min >= LIGHT_CALIB_MIN_US && steer_max <= LIGHT_CALIB_MAX_US;

                if (thr_ok && steer_ok) {
                    /* 平均值四舍五入作为本次上电中位值 */
                    uint16_t thr_neutral = (uint16_t)((thr_sum + thr_count / 2u) / thr_count);
                    uint16_t steer_neutral = (uint16_t)((steer_sum + steer_count / 2u) / steer_count);
                    s_cfg.thr_neutral_us = thr_neutral;
                    s_cfg.steer_neutral_us = steer_neutral;
                    light_logic_set_config(&s_logic, &s_cfg);

                    esp_err_t save_err = config_store_save(&s_cfg);
                    if (save_err != ESP_OK) {
                        ESP_LOGW(TAG, "中位校准结果保存失败: %s", esp_err_to_name(save_err));
                    }
                    ESP_LOGI(TAG, "中位校准完成: 油门=%uus 转向=%uus",
                             (unsigned)thr_neutral, (unsigned)steer_neutral);
                } else {
                    ESP_LOGW(TAG, "中位校准未通过，沿用 NVS/默认中位值: "
                                  "油门 样本=%u 范围=%d~%d, 转向 样本=%u 范围=%d~%d",
                             (unsigned)thr_count,
                             thr_count > 0 ? (int)thr_min : -1,
                             thr_count > 0 ? (int)thr_max : -1,
                             (unsigned)steer_count,
                             steer_count > 0 ? (int)steer_min : -1,
                             steer_count > 0 ? (int)steer_max : -1);
                }
            }
        }

        light_output_mask_t mask = light_logic_update(&s_logic, &snap, now_ms);
        s_last_mask = mask;
        s_last_inputs = snap;
        xSemaphoreGive(s_lock);

        light_output_apply(mask);

        esp_task_wdt_reset();
        vTaskDelayUntil(&last_wake, pdMS_TO_TICKS(LIGHT_TASK_PERIOD_MS));
    }
}

esp_err_t light_app_get_status(light_app_status_t *out)
{
    if (!out) {
        return ESP_ERR_INVALID_ARG;
    }
    if (!s_lock) {
        return ESP_ERR_INVALID_STATE;
    }

    xSemaphoreTake(s_lock, portMAX_DELAY);
    out->mask = s_last_mask;
    out->thr_state = s_logic.thr_state;
    out->turn_dir = s_logic.turn_dir;
    out->headlight_on = s_logic.headlight_on;
    out->failsafe = s_logic.failsafe;
    for (int i = 0; i < LIGHT_AUX_COUNT; i++) {
        out->aux_stable[i] = s_logic.aux_stable[i];
    }
    out->diy_mode = (uint8_t)s_logic.diy_mode;
    out->inputs = s_last_inputs;
    out->config = s_cfg;
    out->input_override = pwm_input_override_active();
    xSemaphoreGive(s_lock);

    out->uptime_ms = (uint32_t)(esp_timer_get_time() / 1000);
    return ESP_OK;
}

esp_err_t light_app_set_config(const light_config_t *cfg)
{
    if (!cfg) {
        return ESP_ERR_INVALID_ARG;
    }
    if (!config_store_validate(cfg)) {
        return ESP_ERR_INVALID_ARG;
    }
    if (!s_lock) {
        return ESP_ERR_INVALID_STATE;
    }

    light_config_t local = *cfg;
    xSemaphoreTake(s_lock, portMAX_DELAY);
    s_cfg = local;
    light_logic_set_config(&s_logic, &s_cfg);
    xSemaphoreGive(s_lock);

    esp_err_t err = config_store_save(&local);
    if (err != ESP_OK) {
        ESP_LOGW(TAG, "新配置保存到 NVS 失败(%s)，当前运行仍使用新配置", esp_err_to_name(err));
    }
    ESP_LOGI(TAG, "灯控参数已更新并生效");
    return ESP_OK;
}

esp_err_t light_app_set_input_override(const light_input_snapshot_t *snap)
{
    /* 统一交给 pwm_input 注入：与真实接收机共用中值滤波、有效性与超时链路 */
    return pwm_input_override_set(snap);
}

void light_app_clear_input_override(void)
{
    pwm_input_override_clear();
}

esp_err_t light_app_set_diy_mode(uint8_t mode)
{
    if (mode >= (uint8_t)LIGHT_DIY_MODE_COUNT) {
        return ESP_ERR_INVALID_ARG;
    }
    if (!s_lock) {
        return ESP_ERR_INVALID_STATE;
    }

    uint32_t now_ms = (uint32_t)(esp_timer_get_time() / 1000);
    xSemaphoreTake(s_lock, portMAX_DELAY);
    light_logic_set_diy_mode(&s_logic, (light_diy_mode_t)mode, now_ms);
    xSemaphoreGive(s_lock);

    ESP_LOGI(TAG, "DIY 档位已直接切换为 %u", (unsigned)mode);
    return ESP_OK;
}

esp_err_t light_app_reset(void)
{
    if (!s_lock) {
        return ESP_ERR_INVALID_STATE;
    }

    uint32_t now_ms = (uint32_t)(esp_timer_get_time() / 1000);
    xSemaphoreTake(s_lock, portMAX_DELAY);
    light_logic_init(&s_logic, &s_cfg, now_ms);
    s_last_mask = 0;
    xSemaphoreGive(s_lock);

    pwm_input_override_clear();
    ESP_LOGI(TAG, "逻辑状态机已复位，输入接管已清除");
    return ESP_OK;
}

esp_err_t light_app_start(void)
{
    /* 尽早接管日志输出，Web 日志页才能看到启动阶段的日志 */
    web_console_log_init();

    s_lock = xSemaphoreCreateMutex();
    if (!s_lock) {
        ESP_LOGE(TAG, "状态锁创建失败");
        return ESP_ERR_NO_MEM;
    }
    memset(&s_last_inputs, 0, sizeof(s_last_inputs));
    s_last_mask = 0;

    config_store_load(&s_cfg, light_config_defaults());
    uint32_t now_ms = (uint32_t)(esp_timer_get_time() / 1000);
    light_logic_init(&s_logic, &s_cfg, now_ms);

    esp_err_t err = light_output_init();
    if (err != ESP_OK) {
        ESP_LOGE(TAG, "灯光输出初始化失败: %s", esp_err_to_name(err));
        return err;
    }

    err = pwm_input_init();
    if (err != ESP_OK) {
        ESP_LOGE(TAG, "PWM 输入初始化失败: %s", esp_err_to_name(err));
        return err;
    }

    BaseType_t ret = xTaskCreate(light_task, "light_task", 4096, NULL, 5, NULL);
    if (ret != pdPASS) {
        ESP_LOGE(TAG, "灯控任务创建失败");
        return ESP_ERR_NO_MEM;
    }

    /* OTA 新固件启动成功：确认有效并取消回滚；普通启动返回 INVALID_STATE 可忽略 */
    esp_err_t rb_err = esp_ota_mark_app_valid_cancel_rollback();
    if (rb_err == ESP_OK) {
        ESP_LOGI(TAG, "OTA 新固件启动确认成功");
    } else if (rb_err != ESP_ERR_INVALID_STATE) {
        ESP_LOGW(TAG, "OTA 启动确认失败: %s", esp_err_to_name(rb_err));
    }

    ESP_LOGI(TAG, "灯控应用启动完成");

    /* Web 控制台失败只记录日志，不影响灯控主流程 */
    esp_err_t web_err = web_console_start();
    if (web_err != ESP_OK) {
        ESP_LOGE(TAG, "Web 控制台启动失败(%s)，灯控继续运行", esp_err_to_name(web_err));
    }
    return ESP_OK;
}
