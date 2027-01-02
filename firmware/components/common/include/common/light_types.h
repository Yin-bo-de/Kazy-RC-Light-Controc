#ifndef COMMON_LIGHT_TYPES_H
#define COMMON_LIGHT_TYPES_H

#include <stdbool.h>
#include <stdint.h>

/* 5 路 RC PWM 输入通道，具体引脚映射由 BSP 决定 */
typedef enum {
    LIGHT_IN_THR = 0,
    LIGHT_IN_STEER,
    LIGHT_IN_AUX1,
    LIGHT_IN_AUX2,
    LIGHT_IN_AUX3,
    LIGHT_IN_COUNT
} light_input_ch_t;

/* 8 路逻辑输出通道，bit 位序与 light_output_mask_t 一一对应 */
typedef enum {
    LIGHT_OUT_BRAKE = 0,
    LIGHT_OUT_REVERSE,
    LIGHT_OUT_TURN_L,
    LIGHT_OUT_TURN_R,
    LIGHT_OUT_HEADLIGHT,
    LIGHT_OUT_DIY1,
    LIGHT_OUT_DIY2,
    LIGHT_OUT_DIY3,
    LIGHT_OUT_COUNT
} light_output_ch_t;

/* bit=1 表示该灯点亮（逻辑有效），驱动层负责转成低有效开漏 */
typedef uint8_t light_output_mask_t;

/* 单次输入快照：各通道脉宽与有效标志 */
typedef struct {
    uint16_t width_us[LIGHT_IN_COUNT];
    bool valid[LIGHT_IN_COUNT];
} light_input_snapshot_t;

/* AUX 三档开关位置 */
typedef enum {
    LIGHT_AUX_LOW = 0,
    LIGHT_AUX_MID,
    LIGHT_AUX_HIGH
} light_aux_pos_t;

/* DIY 模式 1..5 的亮灯序列：每步一个 3-bit 组合掩码（bit0=DIY1 bit1=DIY2 bit2=DIY3，取值 1..7），
 * 多步按顺序每步 1s 循环，单步则常亮；对应 AUX3 反转档位 1..5 */
#define LIGHT_DIY_PATTERN_COUNT 5
#define LIGHT_DIY_MAX_STEPS 6

typedef struct {
    uint8_t step_count;                    /* 1..LIGHT_DIY_MAX_STEPS */
    uint8_t steps[LIGHT_DIY_MAX_STEPS];    /* 每步亮灯组合 1..7 */
} light_diy_pattern_t;

/* 运行期配置，字段含义见灯控方案 */
typedef struct {
    uint16_t thr_neutral_us, steer_neutral_us;
    uint16_t thr_deadband_us, steer_deadband_us;
    uint16_t aux_low_threshold_us, aux_high_threshold_us;
    uint32_t forward_hold_ms, brake_to_reverse_ms, turn_off_delay_ms;
    uint32_t blink_period_ms, headlight_delay_ms, aux_debounce_ms;
    uint32_t failsafe_timeout_ms, failsafe_recover_ms;
    bool failsafe_enable;
    light_diy_pattern_t diy_patterns[LIGHT_DIY_PATTERN_COUNT];
} light_config_t;

#endif /* COMMON_LIGHT_TYPES_H */
