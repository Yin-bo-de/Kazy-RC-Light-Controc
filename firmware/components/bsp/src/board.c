#include "bsp/board_pins.h"

#include "common/light_types.h"
#include "driver/gpio.h"

/* 输入引脚表，下标与 light_input_ch_t 一一对应 */
static const int s_input_pins[LIGHT_IN_COUNT] = {
    BOARD_PIN_PWM_IN_THR,
    BOARD_PIN_PWM_IN_STEER,
    BOARD_PIN_PWM_IN_AUX1,
    BOARD_PIN_PWM_IN_AUX2,
    BOARD_PIN_PWM_IN_AUX3,
};

/* 输出引脚表，下标与 light_output_ch_t 一一对应 */
static const int s_output_pins[LIGHT_OUT_COUNT] = {
    BOARD_PIN_LED_BRAKE,
    BOARD_PIN_LED_REVERSE,
    BOARD_PIN_LED_TURN_L,
    BOARD_PIN_LED_TURN_R,
    BOARD_PIN_LED_HEADLIGHT,
    BOARD_PIN_LED_DIY1,
    BOARD_PIN_LED_DIY2,
    BOARD_PIN_LED_DIY3,
};

int board_input_pin(int ch)
{
    if (ch < 0 || ch >= LIGHT_IN_COUNT) {
        return -1;
    }
    return s_input_pins[ch];
}

int board_output_pin(int ch)
{
    if (ch < 0 || ch >= LIGHT_OUT_COUNT) {
        return -1;
    }
    return s_output_pins[ch];
}

void board_outputs_init(void)
{
    for (int ch = 0; ch < LIGHT_OUT_COUNT; ch++) {
        int pin = s_output_pins[ch];

        /* 先写输出锁存为高电平（灯灭），再切到输出模式，避免上电瞬间拉低点亮 */
        gpio_set_level((gpio_num_t)pin, 1);

        /* 所有输出统一用开漏加内部上拉；GPIO2/8/9 为 Strapping 引脚，严禁推挽输出高 */
        gpio_config_t cfg = {0};
        cfg.pin_bit_mask = 1ULL << pin;
        cfg.mode = GPIO_MODE_OUTPUT_OD;
        cfg.pull_up_en = GPIO_PULLUP_ENABLE;
        cfg.pull_down_en = GPIO_PULLDOWN_DISABLE;
        cfg.intr_type = GPIO_INTR_DISABLE;
        gpio_config(&cfg);
    }
}

void board_pwm_inputs_init(void)
{
    for (int ch = 0; ch < LIGHT_IN_COUNT; ch++) {
        int pin = s_input_pins[ch];

        /* 输入默认内部下拉，避免接收机未接时引脚悬空；中断服务由驱动层注册 */
        gpio_config_t cfg = {0};
        cfg.pin_bit_mask = 1ULL << pin;
        cfg.mode = GPIO_MODE_INPUT;
        cfg.pull_up_en = GPIO_PULLUP_DISABLE;
        cfg.pull_down_en = GPIO_PULLDOWN_ENABLE;
        cfg.intr_type = GPIO_INTR_ANYEDGE;
        gpio_config(&cfg);
    }
}
