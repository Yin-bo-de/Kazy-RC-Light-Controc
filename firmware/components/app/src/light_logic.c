#include "app/light_logic.h"

#include "common/light_types.h"

/* 默认配置：对应方案里的默认参数 */
static const light_config_t s_default_config = {
    .thr_neutral_us = 1500,
    .steer_neutral_us = 1500,
    .thr_deadband_us = 60,
    .steer_deadband_us = 80,
    .aux_low_threshold_us = 1300,
    .aux_high_threshold_us = 1700,
    .forward_hold_ms = 3000,
    .brake_to_reverse_ms = 1200,
    .turn_off_delay_ms = 800,
    .blink_period_ms = 667, /* 1.5Hz，周期 666.7ms 取整，半周期 333ms */
    .headlight_delay_ms = 3000,
    .aux_debounce_ms = 100,
    .failsafe_timeout_ms = 300,
    .failsafe_recover_ms = 500,
    .failsafe_enable = true,
};

const light_config_t *light_config_defaults(void)
{
    return &s_default_config;
}

/* 输出通道 -> 位掩码 */
static inline light_output_mask_t out_bit(int ch)
{
    return (light_output_mask_t)(1u << ch);
}

/* AUX 丢失时的默认档位：AUX1=中（大灯自动）、AUX2=低（双闪关）、AUX3=低（DIY 全关） */
static light_aux_pos_t aux_default_pos(int idx)
{
    return (idx == 0) ? LIGHT_AUX_MID : LIGHT_AUX_LOW;
}

/* 全局闪烁相位：周期前半段为亮，时间基用绝对毫秒，避免任务抖动累积漂移 */
static bool blink_phase_on(const light_config_t *cfg, uint32_t now_ms)
{
    if (cfg->blink_period_ms == 0) {
        return true;
    }
    return (now_ms % cfg->blink_period_ms) < (cfg->blink_period_ms / 2);
}

void light_logic_init(light_logic_t *logic, const light_config_t *cfg, uint32_t now_ms)
{
    if (!logic) {
        return;
    }
    logic->cfg = cfg ? *cfg : s_default_config;

    logic->thr_state = LIGHT_THR_NEUTRAL;
    logic->forward_seen = false;
    logic->last_forward_ms = now_ms;
    logic->brake_start_ms = now_ms;

    logic->turn_dir = LIGHT_TURN_NONE;
    logic->turn_off_pending = false;
    logic->neutral_since_ms = now_ms;

    for (int i = 0; i < LIGHT_AUX_COUNT; i++) {
        light_aux_pos_t def = aux_default_pos(i);
        logic->aux_raw[i] = def;
        logic->aux_stable[i] = def;
        logic->aux_change_ms[i] = now_ms;
    }

    logic->headlight_on = false;
    logic->auto_last_forward_ms = now_ms;

    logic->failsafe = false;
    logic->failsafe_headlight_on = false;
    logic->thr_last_valid_ms = now_ms;
    logic->steer_last_valid_ms = now_ms;
    logic->recover_timing = false;
    logic->recover_start_ms = now_ms;
}

void light_logic_set_config(light_logic_t *logic, const light_config_t *cfg)
{
    if (!logic) {
        return;
    }
    logic->cfg = cfg ? *cfg : s_default_config;
}

/* AUX 三档输入与 100ms 去抖；输入丢失立即回落默认档，不走去抖 */
static void update_aux(light_logic_t *logic, const light_input_snapshot_t *in, uint32_t now_ms)
{
    const light_config_t *c = &logic->cfg;

    for (int i = 0; i < LIGHT_AUX_COUNT; i++) {
        int ch = LIGHT_IN_AUX1 + i;

        if (in && in->valid[ch]) {
            uint16_t w = in->width_us[ch];
            light_aux_pos_t raw;

            if (w < c->aux_low_threshold_us) {
                raw = LIGHT_AUX_LOW;
            } else if (w > c->aux_high_threshold_us) {
                raw = LIGHT_AUX_HIGH;
            } else {
                raw = LIGHT_AUX_MID;
            }

            if (raw != logic->aux_raw[i]) {
                logic->aux_raw[i] = raw;
                logic->aux_change_ms[i] = now_ms;
            }

            /* 新档位持续满去抖时间才提交，避免开关抖动导致模式来回跳 */
            if (logic->aux_stable[i] != logic->aux_raw[i] &&
                (uint32_t)(now_ms - logic->aux_change_ms[i]) >= c->aux_debounce_ms) {
                logic->aux_stable[i] = logic->aux_raw[i];
            }
        } else {
            light_aux_pos_t def = aux_default_pos(i);
            logic->aux_raw[i] = def;
            logic->aux_stable[i] = def;
            logic->aux_change_ms[i] = now_ms;
        }
    }
}

/* 油门状态机；仅当 THR 有效时更新 */
static void update_throttle(light_logic_t *logic, const light_input_snapshot_t *in, uint32_t now_ms)
{
    if (!in || !in->valid[LIGHT_IN_THR]) {
        return;
    }

    const light_config_t *c = &logic->cfg;
    int32_t w = (int32_t)in->width_us[LIGHT_IN_THR];
    int32_t hi = (int32_t)c->thr_neutral_us + (int32_t)c->thr_deadband_us;
    int32_t lo = (int32_t)c->thr_neutral_us - (int32_t)c->thr_deadband_us;

    if (w > hi) {
        /* 前进：每 tick 刷新最近前进时间 */
        logic->thr_state = LIGHT_THR_FORWARD;
        logic->last_forward_ms = now_ms;
        logic->forward_seen = true;
        return;
    }

    if (w >= lo) {
        /* 中位：任意状态回 NEUTRAL；从 FORWARD 回中位保留 forward_seen 供 3s 内转刹车 */
        logic->thr_state = LIGHT_THR_NEUTRAL;
        return;
    }

    /* 低油门 */
    switch (logic->thr_state) {
    case LIGHT_THR_FORWARD:
        logic->thr_state = LIGHT_THR_BRAKE;
        logic->brake_start_ms = now_ms;
        logic->forward_seen = false;
        break;

    case LIGHT_THR_NEUTRAL:
        if (logic->forward_seen &&
            (uint32_t)(now_ms - logic->last_forward_ms) <= c->forward_hold_ms) {
            /* 松油门后紧接着低油门，按刹车处理 */
            logic->thr_state = LIGHT_THR_BRAKE;
            logic->brake_start_ms = now_ms;
            logic->forward_seen = false;
        } else {
            /* 静止起步拉低油门，按倒车处理 */
            logic->thr_state = LIGHT_THR_REVERSE;
        }
        break;

    case LIGHT_THR_BRAKE:
        if ((uint32_t)(now_ms - logic->brake_start_ms) >= c->brake_to_reverse_ms) {
            logic->thr_state = LIGHT_THR_REVERSE;
        }
        break;

    case LIGHT_THR_REVERSE:
    default:
        break;
    }
}

/* 转向灯状态；仅当 STEER 有效时更新 */
static void update_steer(light_logic_t *logic, const light_input_snapshot_t *in, uint32_t now_ms)
{
    if (!in || !in->valid[LIGHT_IN_STEER]) {
        return;
    }

    const light_config_t *c = &logic->cfg;
    int32_t w = (int32_t)in->width_us[LIGHT_IN_STEER];
    int32_t hi = (int32_t)c->steer_neutral_us + (int32_t)c->steer_deadband_us;
    int32_t lo = (int32_t)c->steer_neutral_us - (int32_t)c->steer_deadband_us;

    light_turn_dir_t dir = LIGHT_TURN_NONE;
    if (w < lo) {
        dir = LIGHT_TURN_LEFT;
    } else if (w > hi) {
        dir = LIGHT_TURN_RIGHT;
    }

    if (dir != LIGHT_TURN_NONE) {
        /* 左/右立即切换方向并取消回正延时 */
        logic->turn_dir = dir;
        logic->turn_off_pending = false;
    } else if (logic->turn_dir != LIGHT_TURN_NONE) {
        if (!logic->turn_off_pending) {
            logic->turn_off_pending = true;
            logic->neutral_since_ms = now_ms;
        } else if ((uint32_t)(now_ms - logic->neutral_since_ms) >= c->turn_off_delay_ms) {
            logic->turn_dir = LIGHT_TURN_NONE;
            logic->turn_off_pending = false;
        }
    }
}

/* 大灯：AUX1 低=灭、高=常亮、中=自动（前进亮，离开前进延时 3s 灭） */
static void update_headlight(light_logic_t *logic, uint32_t now_ms)
{
    const light_config_t *c = &logic->cfg;
    light_aux_pos_t aux1 = logic->aux_stable[0];

    if (aux1 == LIGHT_AUX_LOW) {
        logic->headlight_on = false;
    } else if (aux1 == LIGHT_AUX_HIGH) {
        logic->headlight_on = true;
    } else if (logic->thr_state == LIGHT_THR_FORWARD) {
        logic->headlight_on = true;
        logic->auto_last_forward_ms = now_ms;
    } else if (logic->headlight_on &&
               (uint32_t)(now_ms - logic->auto_last_forward_ms) >= c->headlight_delay_ms) {
        /* 刹车/倒车期间不刷新 auto_last_forward_ms，自然保持到延时结束 */
        logic->headlight_on = false;
    }
}

/* 正常状态机 tick：更新内部状态并生成本 tick 输出 */
static light_output_mask_t normal_tick(light_logic_t *logic, const light_input_snapshot_t *in,
                                       uint32_t now_ms)
{
    const light_config_t *c = &logic->cfg;

    update_aux(logic, in, now_ms);
    update_throttle(logic, in, now_ms);
    update_steer(logic, in, now_ms);
    update_headlight(logic, now_ms);

    light_output_mask_t mask = 0;
    bool blink_on = blink_phase_on(c, now_ms);

    if (logic->thr_state == LIGHT_THR_BRAKE) {
        mask |= out_bit(LIGHT_OUT_BRAKE);
    }
    if (logic->thr_state == LIGHT_THR_REVERSE) {
        mask |= out_bit(LIGHT_OUT_REVERSE);
    }
    if (logic->headlight_on) {
        mask |= out_bit(LIGHT_OUT_HEADLIGHT);
    }

    /* 双闪优先级高于转向；AUX2 中档只在失效保护时双闪，正常路径不会触发 */
    if (logic->aux_stable[LIGHT_IN_AUX2 - LIGHT_IN_AUX1] == LIGHT_AUX_HIGH) {
        if (blink_on) {
            mask |= out_bit(LIGHT_OUT_TURN_L) | out_bit(LIGHT_OUT_TURN_R);
        }
    } else if (blink_on) {
        if (logic->turn_dir == LIGHT_TURN_LEFT) {
            mask |= out_bit(LIGHT_OUT_TURN_L);
        } else if (logic->turn_dir == LIGHT_TURN_RIGHT) {
            mask |= out_bit(LIGHT_OUT_TURN_R);
        }
    }

    /* DIY 场景：低=全灭、中=DIY1、高=DIY1+DIY2+DIY3 */
    switch (logic->aux_stable[LIGHT_IN_AUX3 - LIGHT_IN_AUX1]) {
    case LIGHT_AUX_MID:
        mask |= out_bit(LIGHT_OUT_DIY1);
        break;
    case LIGHT_AUX_HIGH:
        mask |= out_bit(LIGHT_OUT_DIY1) | out_bit(LIGHT_OUT_DIY2) | out_bit(LIGHT_OUT_DIY3);
        break;
    case LIGHT_AUX_LOW:
    default:
        break;
    }

    return mask;
}

/* 失效保护输出：双闪 + 刹车 + 锁存大灯；倒车灭、DIY 全灭 */
static light_output_mask_t failsafe_outputs(const light_logic_t *logic, uint32_t now_ms)
{
    light_output_mask_t mask = out_bit(LIGHT_OUT_BRAKE);

    if (blink_phase_on(&logic->cfg, now_ms)) {
        mask |= out_bit(LIGHT_OUT_TURN_L) | out_bit(LIGHT_OUT_TURN_R);
    }
    if (logic->failsafe_headlight_on) {
        mask |= out_bit(LIGHT_OUT_HEADLIGHT);
    }
    return mask;
}

light_output_mask_t light_logic_update(light_logic_t *logic, const light_input_snapshot_t *in,
                                       uint32_t now_ms)
{
    if (!logic) {
        return 0;
    }

    bool thr_valid = in && in->valid[LIGHT_IN_THR];
    bool steer_valid = in && in->valid[LIGHT_IN_STEER];
    if (thr_valid) {
        logic->thr_last_valid_ms = now_ms;
    }
    if (steer_valid) {
        logic->steer_last_valid_ms = now_ms;
    }

    light_output_mask_t mask = 0;

    if (!logic->failsafe) {
        /* 先按正常逻辑算出本 tick 状态（含大灯），再判断是否进入失效保护 */
        mask = normal_tick(logic, in, now_ms);

        const light_config_t *c = &logic->cfg;
        if (c->failsafe_enable &&
            ((uint32_t)(now_ms - logic->thr_last_valid_ms) >= c->failsafe_timeout_ms ||
             (uint32_t)(now_ms - logic->steer_last_valid_ms) >= c->failsafe_timeout_ms)) {
            logic->failsafe = true;
            logic->failsafe_headlight_on = logic->headlight_on;
            /* 重置油门与转向状态；失效期间内部状态冻结 */
            logic->thr_state = LIGHT_THR_NEUTRAL;
            logic->forward_seen = false;
            logic->turn_dir = LIGHT_TURN_NONE;
            logic->turn_off_pending = false;
            logic->recover_timing = false;
            logic->recover_start_ms = now_ms;
        }
    } else {
        /* 失效期间只检查 THR 与 STEER 是否同时连续有效满恢复时间 */
        if (thr_valid && steer_valid) {
            if (!logic->recover_timing) {
                logic->recover_timing = true;
                logic->recover_start_ms = now_ms;
            } else if ((uint32_t)(now_ms - logic->recover_start_ms) >=
                       logic->cfg.failsafe_recover_ms) {
                logic->failsafe = false;
                logic->recover_timing = false;
                /* 退出失效保护，回到正常状态机（保持 NEUTRAL/无转向） */
                mask = normal_tick(logic, in, now_ms);
            }
        } else {
            logic->recover_timing = false;
        }
    }

    if (logic->failsafe) {
        return failsafe_outputs(logic, now_ms);
    }
    return mask;
}
