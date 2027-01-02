#ifndef DRIVERS_PWM_INPUT_H
#define DRIVERS_PWM_INPUT_H

#include <stdbool.h>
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

/* 控制台输入接管（无遥控器台架调试）：
 * 进入接管模式后，网页下发的 5 路脉宽与真实接收机走同一套中值滤波、有效性与
 * 超时判定；停止刷新满 PWM_IN_TIMEOUT_US 后同样判为信号丢失。
 * 传 valid=false 或越界脉宽立即清掉对应通道。 */
esp_err_t pwm_input_override_set(const light_input_snapshot_t *snap);

/* 退出控制台接管，清空注入样本并恢复真实 PWM 输入 */
void pwm_input_override_clear(void);

/* 当前是否处于控制台输入接管模式 */
bool pwm_input_override_active(void);

#endif /* DRIVERS_PWM_INPUT_H */
