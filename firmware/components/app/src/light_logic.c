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
    /* DIY 模式 1..5 默认序列：DIY1 / DIY2 / DIY3 / 三灯交替 / 两两依次 */
    .diy_patterns = {
        {.step_count = 1, .steps = {0x01}},
        {.step_count = 1, .steps = {0x02}},
        {.step_count = 1, .steps = {0x04}},
        {.step_count = 3, .steps = {0x01, 0x02, 0x04}},
        {.step_count = 3, .steps = {0x03, 0x06, 0x05}},
    },
};

/* 配置非法时的 DIY 序列兜底（与 s_default_config 保持一致） */
static const light_diy_pattern_t s_diy_pattern_fallback[LIGHT_DIY_PATTERN_COUNT] = {
    {.step_count = 1, .steps = {0x01}},
    {.step_count = 1, .steps = {0x02}},
    {.step_count = 1, .steps = {0x04}},
    {.step_count = 3, .steps = {0x01, 0x02, 0x04}},
    {.step_count = 3, .steps = {0x03, 0x06, 0x05}},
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

/* DIY 交替/两两档位每步点亮时长：固定 1s */
#define LIGHT_DIY_STEP_MS 1000u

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

    /* 上电 DIY 全灭；AUX3 首次稳定档位只作基线 */
    logic->diy_mode = LIGHT_DIY_OFF;
    logic->diy_btn_seen = false;
    logic->diy_btn_pos = LIGHT_AUX_LOW;
    logic->diy_pattern_start_ms = now_ms;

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

void light_logic_set_diy_mode(light_logic_t *logic, light_diy_mode_t mode, uint32_t now_ms)
{
    if (!logic) {
        return;
    }
    if ((int)mode < 0 || (int)mode >= (int)LIGHT_DIY_MODE_COUNT) {
        return;
    }
    logic->diy_mode = mode;
    logic->diy_pattern_start_ms = now_ms;
}

/* AUX3 作为 DIY 按键：首次稳定位置仅作基线，之后每次稳定反转切一档（0..5 循环） */
static void diy_note_button_stable(light_logic_t *logic, light_aux_pos_t pos, uint32_t now_ms)
{
    if (!logic->diy_btn_seen) {
        logic->diy_btn_seen = true;
        logic->diy_btn_pos = pos;
        return;
    }
    if (pos == logic->diy_btn_pos) {
        return;
    }
    logic->diy_btn_pos = pos;
    logic->diy_mode = (light_diy_mode_t)(((int)logic->diy_mode + 1) % (int)LIGHT_DIY_MODE_COUNT);
    logic->diy_pattern_start_ms = now_ms;
}

/* AUX 三档输入与 100ms 去抖；输入丢失立即回落默认档，不走去抖 */
static void update_aux(light_logic_t *logic, const light_input_snapshot_t *in, uint32_t now_ms)
{
    const light_config_t *c = &logic->cfg;
    const int aux3_idx = LIGHT_IN_AUX3 - LIGHT_IN_AUX1;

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
                if (i == aux3_idx) {
                    diy_note_button_stable(logic, logic->aux_stable[i], now_ms);
                }
            } else if (i == aux3_idx && !logic->diy_btn_seen &&
                       logic->aux_stable[i] == logic->aux_raw[i]) {
                /* 上电首次收到就是稳定有效档位：记为基线，不当作反转 */
                diy_note_button_stable(logic, logic->aux_stable[i], now_ms);
            }
        } else {
            light_aux_pos_t def = aux_default_pos(i);
            logic->aux_raw[i] = def;
            logic->aux_stable[i] = def;
            logic->aux_change_ms[i] = now_ms;
            if (i == aux3_idx) {
                /* AUX3 丢失不算反转，档位保持不变；恢复后首个稳定位置重新作基线 */
                logic->diy_btn_seen = false;
            }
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

/* DIY 输出：由 AUX3 档位与配置的组合序列决定；多步按 1s 步进循环，单步常亮 */
static light_output_mask_t diy_outputs(const light_logic_t *logic, uint32_t now_ms)
{
    int mode = (int)logic->diy_mode;
    if (mode <= (int)LIGHT_DIY_OFF || mode >= (int)LIGHT_DIY_MODE_COUNT) {
        return 0;
    }
    int pidx = mode - 1;
    const light_diy_pattern_t *pat = &logic->cfg.diy_patterns[pidx];
    if (pat->step_count < 1 || pat->step_count > LIGHT_DIY_MAX_STEPS) {
        pat = &s_diy_pattern_fallback[pidx];
    }
    uint32_t step = (uint32_t)(now_ms - logic->diy_pattern_start_ms) / LIGHT_DIY_STEP_MS % pat->step_count;
    uint8_t combo = pat->steps[step] & 0x07u;

    light_output_mask_t mask = 0;
    if (combo & 0x01u) {
        mask |= out_bit(LIGHT_OUT_DIY1);
    }
    if (combo & 0x02u) {
        mask |= out_bit(LIGHT_OUT_DIY2);
    }
    if (combo & 0x04u) {
        mask |= out_bit(LIGHT_OUT_DIY3);
    }
    return mask;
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

    /* DIY 场景：由 AUX3 按键反转次数决定 */
    mask |= diy_outputs(logic, now_ms);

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
