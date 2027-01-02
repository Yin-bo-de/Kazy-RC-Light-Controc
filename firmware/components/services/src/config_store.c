#include "services/config_store.h"

#include <stdbool.h>
#include <stdint.h>
#include <string.h>

#include "common/light_types.h"
#include "esp_log.h"
#include "nvs.h"

#define TAG "config_store"

#define CONFIG_STORE_NAMESPACE "light_cfg"
#define CONFIG_STORE_KEY       "cfg"

#define CONFIG_STORE_MAGIC   0x4C434647u /* "LCFG" */
#define CONFIG_STORE_VERSION 2 /* v2：新增 DIY 各模式亮灯序列 */

/* 带 magic/version 的持久化结构，用于识别格式变化和脏数据 */
typedef struct {
    uint32_t magic;
    uint16_t version;
    light_config_t cfg;
} config_store_blob_t;

/* 字段范围校验：任一字段越界都视为配置不可用 */
bool config_store_validate(const light_config_t *cfg)
{
    if (cfg->thr_neutral_us < 1000 || cfg->thr_neutral_us > 2000) {
        return false;
    }
    if (cfg->steer_neutral_us < 1000 || cfg->steer_neutral_us > 2000) {
        return false;
    }
    if (cfg->thr_deadband_us > 300 || cfg->steer_deadband_us > 300) {
        return false;
    }
    if (cfg->aux_low_threshold_us < 1000 || cfg->aux_low_threshold_us > 2000 ||
        cfg->aux_high_threshold_us < 1000 || cfg->aux_high_threshold_us > 2000 ||
        cfg->aux_low_threshold_us >= cfg->aux_high_threshold_us) {
        return false;
    }
    if (cfg->forward_hold_ms > 10000) {
        return false;
    }
    if (cfg->brake_to_reverse_ms < 100 || cfg->brake_to_reverse_ms > 5000) {
        return false;
    }
    if (cfg->turn_off_delay_ms > 3000) {
        return false;
    }
    if (cfg->blink_period_ms < 200 || cfg->blink_period_ms > 2000) {
        return false;
    }
    if (cfg->headlight_delay_ms > 10000) {
        return false;
    }
    if (cfg->aux_debounce_ms > 1000) {
        return false;
    }
    if (cfg->failsafe_timeout_ms < 100 || cfg->failsafe_timeout_ms > 5000) {
        return false;
    }
    if (cfg->failsafe_recover_ms < 100 || cfg->failsafe_recover_ms > 5000) {
        return false;
    }
    for (int i = 0; i < LIGHT_DIY_PATTERN_COUNT; i++) {
        const light_diy_pattern_t *pat = &cfg->diy_patterns[i];
        if (pat->step_count < 1 || pat->step_count > LIGHT_DIY_MAX_STEPS) {
            return false;
        }
        for (int s = 0; s < (int)pat->step_count; s++) {
            if (pat->steps[s] < 0x01u || pat->steps[s] > 0x07u) {
                return false;
            }
        }
    }
    return true;
}

void config_store_load(light_config_t *cfg, const light_config_t *fallback)
{
    if (!cfg || !fallback) {
        return;
    }

    /* 先填默认值，后续任一环节失败都直接返回，保证 cfg 始终可用 */
    *cfg = *fallback;

    nvs_handle_t handle;
    esp_err_t err = nvs_open(CONFIG_STORE_NAMESPACE, NVS_READONLY, &handle);
    if (err != ESP_OK) {
        ESP_LOGW(TAG, "打开 NVS 命名空间失败(%s)，使用默认配置", esp_err_to_name(err));
        return;
    }

    config_store_blob_t blob;
    memset(&blob, 0, sizeof(blob));
    size_t len = sizeof(blob);
    err = nvs_get_blob(handle, CONFIG_STORE_KEY, &blob, &len);
    nvs_close(handle);

    if (err != ESP_OK) {
        ESP_LOGW(TAG, "读取配置失败(%s)，使用默认配置", esp_err_to_name(err));
        return;
    }
    if (len != sizeof(blob)) {
        ESP_LOGW(TAG, "配置长度不符(%u != %u)，使用默认配置",
                 (unsigned)len, (unsigned)sizeof(blob));
        return;
    }
    if (blob.magic != CONFIG_STORE_MAGIC || blob.version != CONFIG_STORE_VERSION) {
        ESP_LOGW(TAG, "配置 magic/version 不符(magic=0x%08lx, version=%u)，使用默认配置",
                 (unsigned long)blob.magic, (unsigned)blob.version);
        return;
    }
    if (!config_store_validate(&blob.cfg)) {
        ESP_LOGW(TAG, "配置字段校验失败，使用默认配置");
        return;
    }

    *cfg = blob.cfg;
    ESP_LOGI(TAG, "已从 NVS 加载配置");
}

esp_err_t config_store_save(const light_config_t *cfg)
{
    if (!cfg) {
        return ESP_ERR_INVALID_ARG;
    }
    if (!config_store_validate(cfg)) {
        ESP_LOGW(TAG, "配置字段越界，拒绝保存");
        return ESP_ERR_INVALID_ARG;
    }

    config_store_blob_t blob;
    memset(&blob, 0, sizeof(blob));
    blob.magic = CONFIG_STORE_MAGIC;
    blob.version = CONFIG_STORE_VERSION;
    blob.cfg = *cfg;

    nvs_handle_t handle;
    esp_err_t err = nvs_open(CONFIG_STORE_NAMESPACE, NVS_READWRITE, &handle);
    if (err != ESP_OK) {
        ESP_LOGW(TAG, "打开 NVS 命名空间失败(%s)", esp_err_to_name(err));
        return err;
    }

    err = nvs_set_blob(handle, CONFIG_STORE_KEY, &blob, sizeof(blob));
    if (err != ESP_OK) {
        ESP_LOGW(TAG, "写入配置失败(%s)", esp_err_to_name(err));
        nvs_close(handle);
        return err;
    }

    err = nvs_commit(handle);
    nvs_close(handle);
    if (err != ESP_OK) {
        ESP_LOGW(TAG, "提交配置失败(%s)", esp_err_to_name(err));
        return err;
    }

    ESP_LOGI(TAG, "配置已保存到 NVS");
    return ESP_OK;
}
