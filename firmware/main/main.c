#include "app/light_app.h"
#include "esp_err.h"
#include "esp_log.h"
#include "nvs_flash.h"

#define TAG "main"

/* 组装入口：只做 NVS 初始化与启动灯控应用，不写业务逻辑 */
void app_main(void)
{
    esp_err_t err = nvs_flash_init();
    if (err == ESP_ERR_NVS_NO_FREE_PAGES || err == ESP_ERR_NVS_NEW_VERSION_FOUND) {
        ESP_LOGW(TAG, "NVS 分区需擦除重建(%s)", esp_err_to_name(err));
        ESP_ERROR_CHECK(nvs_flash_erase());
        err = nvs_flash_init();
    }
    ESP_ERROR_CHECK(err);

    ESP_ERROR_CHECK(light_app_start());
}
