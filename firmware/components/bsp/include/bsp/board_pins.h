#ifndef BSP_BOARD_PINS_H
#define BSP_BOARD_PINS_H

/* 本头文件只定义板级引脚映射，不包含任何 ESP-IDF 头文件，便于上层按需引用 */

/* 5 路 RC PWM 输入引脚（经 74HC4050 电平转换） */
#define BOARD_PIN_PWM_IN_THR   0
#define BOARD_PIN_PWM_IN_STEER 1
#define BOARD_PIN_PWM_IN_AUX1  3
#define BOARD_PIN_PWM_IN_AUX2  4
#define BOARD_PIN_PWM_IN_AUX3  5

/* 8 路 LED 输出引脚：低有效，开漏输出 */
#define BOARD_PIN_LED_BRAKE     6
#define BOARD_PIN_LED_REVERSE   7
#define BOARD_PIN_LED_TURN_L    10
#define BOARD_PIN_LED_TURN_R    20
#define BOARD_PIN_LED_HEADLIGHT 21
#define BOARD_PIN_LED_DIY1      2
#define BOARD_PIN_LED_DIY2      8
#define BOARD_PIN_LED_DIY3      9

/* 输出低有效：逻辑亮对应 GPIO 低电平，灭对应 GPIO 高电平 */
#define BOARD_OUTPUT_ACTIVE_LEVEL 0

/* ch 为 light_input_ch_t 枚举值，越界返回 -1 */
int board_input_pin(int ch);

/* ch 为 light_output_ch_t 枚举值，越界返回 -1 */
int board_output_pin(int ch);

/* 初始化 8 路输出：先锁存高电平再配开漏，避免上电毛刺 */
void board_outputs_init(void);

/* 初始化 5 路 PWM 输入：内部下拉 + 双边沿中断 */
void board_pwm_inputs_init(void);

#endif /* BSP_BOARD_PINS_H */
