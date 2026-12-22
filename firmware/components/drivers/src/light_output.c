#include "drivers/light_output.h"

#include <stdint.h>

#include "bsp/board_pins.h"
#include "common/light_types.h"
#include "driver/gpio.h"

esp_err_t light_output_init(void)
{
    board_outputs_init();
    /* 初始化完成前所有输出保持关闭 */
    light_output_apply(0);
    return ESP_OK;
}

void light_output_apply(light_output_mask_t mask)
{
    for (int ch = 0; ch < LIGHT_OUT_COUNT; ch++) {
        int pin = board_output_pin(ch);
        if (pin < 0) {
            continue;
        }
        /* 逻辑亮 = GPIO 低电平，逻辑灭 = GPIO 高电平 */
        uint32_t level = (mask & (1u << ch)) ? BOARD_OUTPUT_ACTIVE_LEVEL : !BOARD_OUTPUT_ACTIVE_LEVEL;
        gpio_set_level((gpio_num_t)pin, level);
    }
}
