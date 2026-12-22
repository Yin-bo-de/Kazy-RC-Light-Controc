#ifndef DRIVERS_LIGHT_OUTPUT_H
#define DRIVERS_LIGHT_OUTPUT_H

#include "common/light_types.h"
#include "esp_err.h"

/* 初始化 8 路输出并确保全部熄灭 */
esp_err_t light_output_init(void);

/* 把逻辑输出位掩码写到 GPIO（bit=1 点亮，驱动层转成低有效开漏） */
void light_output_apply(light_output_mask_t mask);

#endif /* DRIVERS_LIGHT_OUTPUT_H */
