#ifndef DRIVERS_PWM_INPUT_H
#define DRIVERS_PWM_INPUT_H

#include <stdint.h>

#include "common/light_types.h"
#include "esp_err.h"

/* 有效 RC PWM 脉宽范围（µs），少数接收机可到 500~2500µs */
#define PWM_IN_MIN_US 500
#define PWM_IN_MAX_US 2500

/* 超过该时间没有新有效脉宽即认为该通道信号丢失（µs） */
#define PWM_IN_TIMEOUT_US 300000

/* 初始化 5 路 PWM 输入：GPIO 配置、ISR 服务与通道中断注册 */
esp_err_t pwm_input_init(void);

/* 读取 5 路输入快照；out 为 NULL 时直接返回 */
void pwm_input_get_snapshot(light_input_snapshot_t *out);

#endif /* DRIVERS_PWM_INPUT_H */
