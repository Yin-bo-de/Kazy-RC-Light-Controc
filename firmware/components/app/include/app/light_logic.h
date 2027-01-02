#ifndef APP_LIGHT_LOGIC_H
#define APP_LIGHT_LOGIC_H

#include <stdbool.h>
#include <stdint.h>

#include "common/light_types.h"

/* 油门状态机状态 */
typedef enum {
    LIGHT_THR_NEUTRAL = 0,
    LIGHT_THR_FORWARD,
    LIGHT_THR_BRAKE,
    LIGHT_THR_REVERSE
} light_thr_state_t;

/* 转向灯方向 */
typedef enum {
    LIGHT_TURN_NONE = 0,
    LIGHT_TURN_LEFT,
    LIGHT_TURN_RIGHT
} light_turn_dir_t;

/* AUX 路数：AUX1/AUX2/AUX3 */
#define LIGHT_AUX_COUNT 3

/* DIY 按键反转档位：上电全灭；AUX3 每稳定反转一次切一档，5 之后回到 0 循环
 * 0=全灭 1=仅DIY1 2=仅DIY2 3=仅DIY3 4=三灯交替各1s 5=两两依次各1s */
typedef enum {
    LIGHT_DIY_OFF = 0,
    LIGHT_DIY_SINGLE1,
    LIGHT_DIY_SINGLE2,
    LIGHT_DIY_SINGLE3,
    LIGHT_DIY_ALTERNATE,
    LIGHT_DIY_PAIR,
    LIGHT_DIY_MODE_COUNT
} light_diy_mode_t;

/* 纯 C 状态机实例，不依赖 ESP-IDF / FreeRTOS，可在主机上直接单测 */
typedef struct {
    light_config_t cfg;

    /* 油门状态 */
    light_thr_state_t thr_state;
    bool forward_seen;
    uint32_t last_forward_ms;
    uint32_t brake_start_ms;

    /* 转向状态 */
    light_turn_dir_t turn_dir;
    bool turn_off_pending;
    uint32_t neutral_since_ms;

    /* AUX 去抖：下标 0/1/2 分别对应 AUX1/AUX2/AUX3 */
    light_aux_pos_t aux_raw[LIGHT_AUX_COUNT];
    light_aux_pos_t aux_stable[LIGHT_AUX_COUNT];
    uint32_t aux_change_ms[LIGHT_AUX_COUNT];

    /* DIY 按键反转控制：AUX3 稳定档位变化一次计一次反转 */
    light_diy_mode_t diy_mode;
    bool diy_btn_seen;           /* 是否已记录首次稳定位置（只作基线，不计数） */
    light_aux_pos_t diy_btn_pos; /* 上一次稳定位置 */
    uint32_t diy_pattern_start_ms; /* 进入交替/两两档位的起点，用于 1s 步进 */

    /* 大灯 */
    bool headlight_on;
    uint32_t auto_last_forward_ms;

    /* 失效保护 */
    bool failsafe;
    bool failsafe_headlight_on;
    uint32_t thr_last_valid_ms;
    uint32_t steer_last_valid_ms;
    bool recover_timing;
    uint32_t recover_start_ms;
} light_logic_t;

/* 返回默认配置（静态只读） */
const light_config_t *light_config_defaults(void);

/* 初始化状态机；cfg 为 NULL 时使用默认配置 */
void light_logic_init(light_logic_t *logic, const light_config_t *cfg, uint32_t now_ms);

/* 只替换配置，不重置当前状态 */
void light_logic_set_config(light_logic_t *logic, const light_config_t *cfg);

/* 直接设置 DIY 档位（控制台模式按钮等），不依赖按键反转；不改变按键基线。
 * mode 非法时忽略；进入交替/两两档位时从第 1 步重新计时 */
void light_logic_set_diy_mode(light_logic_t *logic, light_diy_mode_t mode, uint32_t now_ms);

/* 推进一个 tick，返回 8 路逻辑输出位掩码 */
light_output_mask_t light_logic_update(light_logic_t *logic,
                                       const light_input_snapshot_t *in,
                                       uint32_t now_ms);

#endif /* APP_LIGHT_LOGIC_H */
