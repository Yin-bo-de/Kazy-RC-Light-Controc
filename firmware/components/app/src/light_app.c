#include "app/light_app.h"

#include <stdbool.h>
#include <stdint.h>

#include "app/light_logic.h"
#include "common/light_types.h"
#include "drivers/light_output.h"
#include "drivers/pwm_input.h"
#include "esp_err.h"
#include "esp_log.h"
#include "esp_task_wdt.h"
#include "esp_timer.h"
#include "freertos/FreeRTOS.h"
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
        light_input_snapshot_t snap;
        pwm_input_get_snapshot(&snap);
        uint32_t now_ms = (uint32_t)(esp_timer_get_time() / 1000);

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
        light_output_apply(mask);

        esp_task_wdt_reset();
        vTaskDelayUntil(&last_wake, pdMS_TO_TICKS(LIGHT_TASK_PERIOD_MS));
    }
}

esp_err_t light_app_start(void)
{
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

    ESP_LOGI(TAG, "灯控应用启动完成");
    return ESP_OK;
}
