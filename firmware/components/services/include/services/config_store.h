#ifndef SERVICES_CONFIG_STORE_H
#define SERVICES_CONFIG_STORE_H

#include <stdbool.h>

#include "common/light_types.h"
#include "esp_err.h"

/* 校验配置字段是否在允许范围内（不读写 NVS） */
bool config_store_validate(const light_config_t *cfg);

/* 从 NVS 读取运行期配置；打开/读取/校验失败时回落到 fallback 写入 *cfg */
void config_store_load(light_config_t *cfg, const light_config_t *fallback);

/* 校验并保存运行期配置到 NVS；参数非法或读写失败返回错误码 */
esp_err_t config_store_save(const light_config_t *cfg);

#endif /* SERVICES_CONFIG_STORE_H */
