/*
 * light_logic 主机单测：纯 C，不依赖 ESP-IDF / FreeRTOS / 硬件。
 * 用固定时间戳按 20ms 步进喂输入，断言 8 路输出位掩码；每个用例使用独立 logic 实例。
 */
#include <stdint.h>
#include <stdio.h>
#include <string.h>

#include "app/light_logic.h"

static int g_checks = 0;
static int g_failures = 0;

#define CHECK(cond)                                                          \
    do {                                                                     \
        g_checks++;                                                          \
        if (!(cond)) {                                                       \
            g_failures++;                                                    \
            printf("FAIL %s:%d: %s\n", __FILE__, __LINE__, #cond);           \
        }                                                                    \
    } while (0)

#define CHECK_MASK(actual, expected)                                         \
    do {                                                                     \
        light_output_mask_t a_ = (light_output_mask_t)(actual);              \
        light_output_mask_t e_ = (light_output_mask_t)(expected);            \
        g_checks++;                                                          \
        if (a_ != e_) {                                                      \
            g_failures++;                                                    \
            printf("FAIL %s:%d: mask=0x%02X expected=0x%02X\n", __FILE__,    \
                   __LINE__, (unsigned)a_, (unsigned)e_);                    \
        }                                                                    \
    } while (0)

/* 输出通道 -> 位掩码 */
#define B(ch) ((light_output_mask_t)(1u << (ch)))

/* 构造全有效输入快照 */
static light_input_snapshot_t snap(uint16_t thr, uint16_t steer, uint16_t aux1, uint16_t aux2,
                                   uint16_t aux3)
{
    light_input_snapshot_t in;
    memset(&in, 0, sizeof(in));
    in.width_us[LIGHT_IN_THR] = thr;
    in.width_us[LIGHT_IN_STEER] = steer;
    in.width_us[LIGHT_IN_AUX1] = aux1;
    in.width_us[LIGHT_IN_AUX2] = aux2;
    in.width_us[LIGHT_IN_AUX3] = aux3;
    for (int i = 0; i < LIGHT_IN_COUNT; i++) {
        in.valid[i] = true;
    }
    return in;
}

/* 默认辅助输入：AUX1 中档（大灯自动）、AUX2 低档（双闪关）、AUX3 低档（DIY 关） */
static light_input_snapshot_t snap_def(uint16_t thr, uint16_t steer)
{
    return snap(thr, steer, 1500, 1000, 1000);
}

/* 全部通道无效的快照 */
static light_input_snapshot_t snap_none(void)
{
    light_input_snapshot_t in;
    memset(&in, 0, sizeof(in));
    return in;
}

/* 1. 默认配置 + 上电中位全灭 */
static void test_defaults_and_poweron_neutral(void)
{
    const light_config_t *d = light_config_defaults();
    CHECK(d != NULL);
    CHECK(d->thr_neutral_us == 1500);
    CHECK(d->steer_neutral_us == 1500);
    CHECK(d->thr_deadband_us == 60);
    CHECK(d->steer_deadband_us == 80);
    CHECK(d->aux_low_threshold_us == 1300);
    CHECK(d->aux_high_threshold_us == 1700);
    CHECK(d->forward_hold_ms == 3000);
    CHECK(d->brake_to_reverse_ms == 1200);
    CHECK(d->turn_off_delay_ms == 800);
    CHECK(d->blink_period_ms == 667);
    CHECK(d->headlight_delay_ms == 3000);
    CHECK(d->aux_debounce_ms == 100);
    CHECK(d->failsafe_timeout_ms == 300);
    CHECK(d->failsafe_recover_ms == 500);
    CHECK(d->failsafe_enable == true);
    CHECK(LIGHT_IN_COUNT == 5);
    CHECK(LIGHT_OUT_COUNT == 8);

    light_logic_t logic;
    light_logic_init(&logic, NULL, 0);
    light_input_snapshot_t in = snap_def(1500, 1500);
    for (uint32_t t = 20; t <= 400; t += 20) {
        CHECK_MASK(light_logic_update(&logic, &in, t), 0);
    }
}

/* 2. 前进：默认 AUX1 中档，大灯自动亮 */
static void test_forward_headlight_auto(void)
{
    light_logic_t logic;
    light_logic_init(&logic, NULL, 0);
    light_input_snapshot_t in = snap_def(1800, 1500);
    for (uint32_t t = 20; t <= 200; t += 20) {
        light_output_mask_t m = light_logic_update(&logic, &in, t);
        CHECK_MASK(m, B(LIGHT_OUT_HEADLIGHT));
        CHECK((m & B(LIGHT_OUT_BRAKE)) == 0);
        CHECK((m & B(LIGHT_OUT_REVERSE)) == 0);
    }
}

/* 3. 前进刹车：前进后低油门，刹车亮、倒车灭 */
static void test_forward_then_brake(void)
{
    light_logic_t logic;
    light_logic_init(&logic, NULL, 0);
    light_input_snapshot_t fwd = snap_def(1800, 1500);
    for (uint32_t t = 20; t <= 100; t += 20) {
        light_logic_update(&logic, &fwd, t);
    }
    light_input_snapshot_t low = snap_def(1200, 1500);
    for (uint32_t t = 120; t <= 240; t += 20) {
        light_output_mask_t m = light_logic_update(&logic, &low, t);
        CHECK((m & B(LIGHT_OUT_BRAKE)) != 0);
        CHECK((m & B(LIGHT_OUT_REVERSE)) == 0);
    }
}

/* 4. 刹车保持 1200ms 转倒车（含 1200ms 边界） */
static void test_brake_hold_to_reverse(void)
{
    light_logic_t logic;
    light_logic_init(&logic, NULL, 0);
    light_input_snapshot_t fwd = snap_def(1800, 1500);
    for (uint32_t t = 20; t <= 100; t += 20) {
        light_logic_update(&logic, &fwd, t);
    }

    light_input_snapshot_t low = snap_def(1200, 1500);
    /* t=120 进入刹车，brake_start_ms=120 */
    light_output_mask_t m = light_logic_update(&logic, &low, 120);
    CHECK_MASK(m, B(LIGHT_OUT_BRAKE) | B(LIGHT_OUT_HEADLIGHT));

    for (uint32_t t = 140; t <= 1300; t += 20) {
        m = light_logic_update(&logic, &low, t);
        CHECK((m & B(LIGHT_OUT_BRAKE)) != 0);
        CHECK((m & B(LIGHT_OUT_REVERSE)) == 0);
    }
    /* t=1300 时 1300-120=1180 < 1200，仍为刹车；t=1320 满 1200ms 转倒车 */
    m = light_logic_update(&logic, &low, 1320);
    CHECK((m & B(LIGHT_OUT_BRAKE)) == 0);
    CHECK((m & B(LIGHT_OUT_REVERSE)) != 0);
    CHECK((m & B(LIGHT_OUT_HEADLIGHT)) != 0); /* 距最后一次前进 1220ms < 3000ms */

    /* 倒车保持 */
    m = light_logic_update(&logic, &low, 1500);
    CHECK((m & B(LIGHT_OUT_BRAKE)) == 0);
    CHECK((m & B(LIGHT_OUT_REVERSE)) != 0);
}

/* 5. 前进→低油门→中位→低油门：第一次刹车，第二次倒车 */
static void test_forward_brake_neutral_reverse(void)
{
    light_logic_t logic;
    light_logic_init(&logic, NULL, 0);
    light_input_snapshot_t fwd = snap_def(1800, 1500);
    for (uint32_t t = 20; t <= 100; t += 20) {
        light_logic_update(&logic, &fwd, t);
    }

    light_input_snapshot_t low = snap_def(1200, 1500);
    light_output_mask_t m = light_logic_update(&logic, &low, 120);
    CHECK((m & B(LIGHT_OUT_BRAKE)) != 0);
    CHECK((m & B(LIGHT_OUT_REVERSE)) == 0);

    light_input_snapshot_t neu = snap_def(1500, 1500);
    for (uint32_t t = 140; t <= 200; t += 20) {
        m = light_logic_update(&logic, &neu, t);
        CHECK((m & B(LIGHT_OUT_BRAKE)) == 0);
        CHECK((m & B(LIGHT_OUT_REVERSE)) == 0);
    }

    /* 回中后再次低油门：前进标记已清，直接倒车 */
    for (uint32_t t = 220; t <= 300; t += 20) {
        m = light_logic_update(&logic, &low, t);
        CHECK((m & B(LIGHT_OUT_BRAKE)) == 0);
        CHECK((m & B(LIGHT_OUT_REVERSE)) != 0);
    }
}

/* 6. 静止倒车：中位后直接低油门 */
static void test_static_reverse(void)
{
    light_logic_t logic;
    light_logic_init(&logic, NULL, 0);
    light_input_snapshot_t neu = snap_def(1500, 1500);
    for (uint32_t t = 20; t <= 80; t += 20) {
        CHECK_MASK(light_logic_update(&logic, &neu, t), 0);
    }
    light_input_snapshot_t low = snap_def(1200, 1500);
    for (uint32_t t = 100; t <= 200; t += 20) {
        CHECK_MASK(light_logic_update(&logic, &low, t), B(LIGHT_OUT_REVERSE));
    }
}

/* 7. 左转 1.5Hz 闪烁：断言 t=0 亮、t=400 灭、t=667 亮等具体时刻 */
static void test_left_turn_blink(void)
{
    light_logic_t logic;
    light_logic_init(&logic, NULL, 0);
    light_input_snapshot_t in = snap_def(1500, 1200);

    CHECK_MASK(light_logic_update(&logic, &in, 0), B(LIGHT_OUT_TURN_L));
    for (uint32_t t = 20; t <= 320; t += 20) {
        CHECK_MASK(light_logic_update(&logic, &in, t), B(LIGHT_OUT_TURN_L));
    }
    /* [333,667) 灭 */
    CHECK_MASK(light_logic_update(&logic, &in, 340), 0);
    CHECK_MASK(light_logic_update(&logic, &in, 400), 0);
    CHECK_MASK(light_logic_update(&logic, &in, 660), 0);
    /* [667,1000) 亮 */
    CHECK_MASK(light_logic_update(&logic, &in, 667), B(LIGHT_OUT_TURN_L));
    CHECK_MASK(light_logic_update(&logic, &in, 1000), 0);
    CHECK_MASK(light_logic_update(&logic, &in, 1334), B(LIGHT_OUT_TURN_L));
    CHECK_MASK(light_logic_update(&logic, &in, 1667), 0);
}

/* 8. 左转回正：继续闪 800ms 后熄灭 */
static void test_left_turn_return_delay(void)
{
    light_logic_t logic;
    light_logic_init(&logic, NULL, 0);
    light_input_snapshot_t left = snap_def(1500, 1200);
    CHECK_MASK(light_logic_update(&logic, &left, 0), B(LIGHT_OUT_TURN_L));
    CHECK_MASK(light_logic_update(&logic, &left, 20), B(LIGHT_OUT_TURN_L));

    light_input_snapshot_t neu = snap_def(1500, 1500);
    /* t=40 回正，开始 800ms 回正延时 */
    CHECK_MASK(light_logic_update(&logic, &neu, 40), B(LIGHT_OUT_TURN_L));
    for (uint32_t t = 60; t <= 320; t += 20) {
        CHECK_MASK(light_logic_update(&logic, &neu, t), B(LIGHT_OUT_TURN_L));
    }
    CHECK_MASK(light_logic_update(&logic, &neu, 340), 0);
    CHECK_MASK(light_logic_update(&logic, &neu, 400), 0);
    /* 667-40=627 < 800，相位亮继续闪 */
    CHECK_MASK(light_logic_update(&logic, &neu, 667), B(LIGHT_OUT_TURN_L));
    /* 820-40=780 < 800，相位亮 */
    CHECK_MASK(light_logic_update(&logic, &neu, 820), B(LIGHT_OUT_TURN_L));
    /* 840-40=800 >= 800，方向清空 */
    CHECK_MASK(light_logic_update(&logic, &neu, 840), 0);
    CHECK_MASK(light_logic_update(&logic, &neu, 1000), 0);
}

/* 9. 右转 1.5Hz 闪烁 */
static void test_right_turn_blink(void)
{
    light_logic_t logic;
    light_logic_init(&logic, NULL, 0);
    light_input_snapshot_t in = snap_def(1500, 1800);
    CHECK_MASK(light_logic_update(&logic, &in, 0), B(LIGHT_OUT_TURN_R));
    CHECK_MASK(light_logic_update(&logic, &in, 320), B(LIGHT_OUT_TURN_R));
    CHECK_MASK(light_logic_update(&logic, &in, 400), 0);
    CHECK_MASK(light_logic_update(&logic, &in, 667), B(LIGHT_OUT_TURN_R));
}

/* 10. 双闪覆盖转向：AUX2 高档，左右同步闪，转向不影响 */
static void test_hazard_overrides_turn(void)
{
    light_logic_t logic;
    light_logic_init(&logic, NULL, 0);
    light_input_snapshot_t in = snap(1500, 1200, 1500, 2000, 1000);

    /* AUX2 高档需 100ms 去抖：t=20 记录变化，t=120 提交 */
    CHECK_MASK(light_logic_update(&logic, &in, 20), B(LIGHT_OUT_TURN_L));
    CHECK_MASK(light_logic_update(&logic, &in, 100), B(LIGHT_OUT_TURN_L)); /* 80 < 100 未提交 */
    CHECK_MASK(light_logic_update(&logic, &in, 120),
               B(LIGHT_OUT_TURN_L) | B(LIGHT_OUT_TURN_R));
    CHECK_MASK(light_logic_update(&logic, &in, 340), 0);
    CHECK_MASK(light_logic_update(&logic, &in, 667),
               B(LIGHT_OUT_TURN_L) | B(LIGHT_OUT_TURN_R));

    /* 双闪期间切换右转，仍左右同步 */
    light_input_snapshot_t in2 = snap(1500, 1800, 1500, 2000, 1000);
    CHECK_MASK(light_logic_update(&logic, &in2, 680),
               B(LIGHT_OUT_TURN_L) | B(LIGHT_OUT_TURN_R)); /* 680%667=13，相位亮 */
}

/* 11. 信号丢失 300ms 触发失效保护，恢复稳定 500ms 后退出 */
static void test_failsafe_trigger_and_recover(void)
{
    light_logic_t logic;
    light_logic_init(&logic, NULL, 0);

    /* 默认输入稳定有效，无输出；最后一次有效输入在 t=120 */
    light_input_snapshot_t valid = snap_def(1500, 1500);
    light_output_mask_t m = 0;
    for (uint32_t t = 20; t <= 120; t += 20) {
        m = light_logic_update(&logic, &valid, t);
        CHECK_MASK(m, 0);
    }

    /* 从 t=140 起全部输入无效：120+300=420 时进入失效保护 */
    light_input_snapshot_t lost = snap_none();
    for (uint32_t t = 140; t <= 400; t += 20) {
        m = light_logic_update(&logic, &lost, t);
        CHECK_MASK(m, 0); /* 未到 300ms，尚未进入失效保护 */
    }
    /* t=420 进入失效保护：刹车亮、倒车灭、DIY 灭、相位灭 */
    m = light_logic_update(&logic, &lost, 420);
    CHECK_MASK(m, B(LIGHT_OUT_BRAKE));
    CHECK((m & B(LIGHT_OUT_REVERSE)) == 0);
    CHECK((m & B(LIGHT_OUT_DIY1)) == 0);
    CHECK((m & B(LIGHT_OUT_TURN_L)) == 0);
    /* t=667 相位亮：双闪 + 刹车 */
    m = light_logic_update(&logic, &lost, 667);
    CHECK_MASK(m, B(LIGHT_OUT_BRAKE) | B(LIGHT_OUT_TURN_L) | B(LIGHT_OUT_TURN_R));

    /* 恢复输入但中途断一次，计时重来 */
    light_input_snapshot_t neu = snap_def(1500, 1500);
    light_logic_update(&logic, &neu, 680); /* 开始计时 */
    light_input_snapshot_t steer_lost = neu;
    steer_lost.valid[LIGHT_IN_STEER] = false;
    light_logic_update(&logic, &steer_lost, 700); /* 任一路无效，重新计时 */
    light_logic_update(&logic, &neu, 720);        /* 重新开始计时，start=720 */
    for (uint32_t t = 740; t <= 1200; t += 20) {
        m = light_logic_update(&logic, &neu, t);
        CHECK((m & B(LIGHT_OUT_BRAKE)) != 0); /* 仍在失效保护 */
    }
    /* 1220-720=500，退出失效保护回到正常状态机 */
    m = light_logic_update(&logic, &neu, 1220);
    CHECK_MASK(m, 0);
}

/* 11b. 失效保护锁存进入前的大灯状态 */
static void test_failsafe_latches_headlight(void)
{
    light_logic_t logic;
    light_logic_init(&logic, NULL, 0);
    light_input_snapshot_t fwd = snap_def(1800, 1500);
    for (uint32_t t = 20; t <= 120; t += 20) {
        CHECK_MASK(light_logic_update(&logic, &fwd, t), B(LIGHT_OUT_HEADLIGHT));
    }

    light_input_snapshot_t lost = snap_none();
    /* t=420 进入失效保护，锁存大灯亮 */
    light_output_mask_t m = light_logic_update(&logic, &lost, 420);
    CHECK((m & B(LIGHT_OUT_BRAKE)) != 0);
    CHECK((m & B(LIGHT_OUT_HEADLIGHT)) != 0);
    /* 失效期间大灯保持锁存值 */
    m = light_logic_update(&logic, &lost, 4400);
    CHECK((m & B(LIGHT_OUT_HEADLIGHT)) != 0);
    CHECK((m & B(LIGHT_OUT_BRAKE)) != 0);

    /* 恢复 500ms 后退出：已超出 3s 自动延时，大灯熄灭 */
    light_input_snapshot_t neu = snap_def(1500, 1500);
    light_logic_update(&logic, &neu, 4420);
    for (uint32_t t = 4440; t <= 4900; t += 20) {
        light_logic_update(&logic, &neu, t);
    }
    m = light_logic_update(&logic, &neu, 4920); /* 4420+500 */
    CHECK_MASK(m, 0);
}

/* 12. 大灯低/中/高：低灭、中自动（前进亮，离开 3s 后灭）、高常亮 */
static void test_headlight_modes(void)
{
    light_logic_t logic;
    light_logic_init(&logic, NULL, 0);

    /* AUX1 低档：t=20 记录变化，t=120 提交；低档下前进大灯不亮 */
    light_input_snapshot_t low_aux = snap(1500, 1500, 1000, 1000, 1000);
    for (uint32_t t = 20; t <= 120; t += 20) {
        CHECK_MASK(light_logic_update(&logic, &low_aux, t), 0);
    }
    light_input_snapshot_t fwd_low = snap(1800, 1500, 1000, 1000, 1000);
    for (uint32_t t = 140; t <= 300; t += 20) {
        CHECK_MASK(light_logic_update(&logic, &fwd_low, t), 0);
    }

    /* AUX1 切中档（自动）：t=320 记录变化，t=420 提交 */
    light_input_snapshot_t fwd_mid = snap(1800, 1500, 1500, 1000, 1000);
    for (uint32_t t = 320; t <= 400; t += 20) {
        CHECK_MASK(light_logic_update(&logic, &fwd_mid, t), 0); /* 80 < 100 未提交 */
    }
    CHECK_MASK(light_logic_update(&logic, &fwd_mid, 420), B(LIGHT_OUT_HEADLIGHT));
    CHECK_MASK(light_logic_update(&logic, &fwd_mid, 500), B(LIGHT_OUT_HEADLIGHT));

    /* 回中位：大灯保持，最后一次前进在 t=500，满 3000ms 后熄灭 */
    light_input_snapshot_t neu_mid = snap(1500, 1500, 1500, 1000, 1000);
    for (uint32_t t = 520; t <= 3480; t += 20) {
        CHECK_MASK(light_logic_update(&logic, &neu_mid, t), B(LIGHT_OUT_HEADLIGHT));
    }
    CHECK_MASK(light_logic_update(&logic, &neu_mid, 3500), 0); /* 3500-500=3000 */

    /* AUX1 切高档：常亮；t=3520 记录变化，t=3620 提交 */
    light_input_snapshot_t high_aux = snap(1500, 1500, 2000, 1000, 1000);
    CHECK_MASK(light_logic_update(&logic, &high_aux, 3520), 0);
    CHECK_MASK(light_logic_update(&logic, &high_aux, 3620), B(LIGHT_OUT_HEADLIGHT));
    CHECK_MASK(light_logic_update(&logic, &high_aux, 4000), B(LIGHT_OUT_HEADLIGHT));

    /* 高档切回低档：t=4020 记录变化，t=4120 提交，大灯灭 */
    light_input_snapshot_t back_low = snap(1500, 1500, 1000, 1000, 1000);
    CHECK_MASK(light_logic_update(&logic, &back_low, 4020), B(LIGHT_OUT_HEADLIGHT));
    CHECK_MASK(light_logic_update(&logic, &back_low, 4100), B(LIGHT_OUT_HEADLIGHT));
    CHECK_MASK(light_logic_update(&logic, &back_low, 4120), 0);
}

/* 13. DIY 按键反转：1 次 DIY1、2 次 DIY2、3 次 DIY3、4 次交替 1s、5 次两两 1s、6 次全灭并循环 */
static void test_diy_button_cycle(void)
{
    light_logic_t logic;
    light_logic_init(&logic, NULL, 0);

    light_input_snapshot_t low = snap_def(1500, 1500);
    light_input_snapshot_t high = snap(1500, 1500, 1500, 1000, 2000);

    /* 上电低档：首次稳定有效只记基线，不计数，DIY 全灭 */
    for (uint32_t t = 20; t <= 120; t += 20) {
        CHECK_MASK(light_logic_update(&logic, &low, t), 0);
    }
    CHECK(logic.diy_mode == LIGHT_DIY_OFF);

    /* 第 1 次反转：低→高，t=140 变化，t=240 满 100ms 提交 → DIY1 */
    light_logic_update(&logic, &high, 140);
    CHECK_MASK(light_logic_update(&logic, &high, 220), 0); /* 80 < 100 */
    CHECK_MASK(light_logic_update(&logic, &high, 240), B(LIGHT_OUT_DIY1));
    CHECK(logic.diy_mode == LIGHT_DIY_SINGLE1);
    CHECK_MASK(light_logic_update(&logic, &high, 500), B(LIGHT_OUT_DIY1));

    /* 第 2 次反转：高→低，t=520 变化，t=620 提交 → DIY2 */
    light_logic_update(&logic, &low, 520);
    CHECK_MASK(light_logic_update(&logic, &low, 600), B(LIGHT_OUT_DIY1));
    CHECK_MASK(light_logic_update(&logic, &low, 620), B(LIGHT_OUT_DIY2));
    CHECK(logic.diy_mode == LIGHT_DIY_SINGLE2);

    /* 第 3 次反转：低→高，t=640 变化，t=740 提交 → DIY3 */
    light_logic_update(&logic, &high, 640);
    CHECK_MASK(light_logic_update(&logic, &high, 720), B(LIGHT_OUT_DIY2));
    CHECK_MASK(light_logic_update(&logic, &high, 740), B(LIGHT_OUT_DIY3));
    CHECK(logic.diy_mode == LIGHT_DIY_SINGLE3);

    /* 第 4 次反转：高→低，t=760 变化，t=860 提交 → 三灯交替，每盏 1s，从 DIY1 起 */
    light_logic_update(&logic, &low, 760);
    CHECK_MASK(light_logic_update(&logic, &low, 840), B(LIGHT_OUT_DIY3));
    CHECK_MASK(light_logic_update(&logic, &low, 860), B(LIGHT_OUT_DIY1));
    CHECK_MASK(light_logic_update(&logic, &low, 1859), B(LIGHT_OUT_DIY1));
    CHECK_MASK(light_logic_update(&logic, &low, 1860), B(LIGHT_OUT_DIY2));
    CHECK_MASK(light_logic_update(&logic, &low, 2859), B(LIGHT_OUT_DIY2));
    CHECK_MASK(light_logic_update(&logic, &low, 2860), B(LIGHT_OUT_DIY3));
    CHECK_MASK(light_logic_update(&logic, &low, 3859), B(LIGHT_OUT_DIY3));
    CHECK_MASK(light_logic_update(&logic, &low, 3860), B(LIGHT_OUT_DIY1)); /* 第二轮 */
    CHECK(logic.diy_mode == LIGHT_DIY_ALTERNATE);

    /* 第 5 次反转：低→高，t=4000 变化，t=4100 提交 → 两两依次 1s：1+2 → 2+3 → 3+1 */
    CHECK_MASK(light_logic_update(&logic, &high, 4000), B(LIGHT_OUT_DIY1));
    CHECK_MASK(light_logic_update(&logic, &high, 4099), B(LIGHT_OUT_DIY1));
    CHECK_MASK(light_logic_update(&logic, &high, 4100), B(LIGHT_OUT_DIY1) | B(LIGHT_OUT_DIY2));
    CHECK_MASK(light_logic_update(&logic, &high, 5099), B(LIGHT_OUT_DIY1) | B(LIGHT_OUT_DIY2));
    CHECK_MASK(light_logic_update(&logic, &high, 5100), B(LIGHT_OUT_DIY2) | B(LIGHT_OUT_DIY3));
    CHECK_MASK(light_logic_update(&logic, &high, 6099), B(LIGHT_OUT_DIY2) | B(LIGHT_OUT_DIY3));
    CHECK_MASK(light_logic_update(&logic, &high, 6100), B(LIGHT_OUT_DIY3) | B(LIGHT_OUT_DIY1));
    CHECK_MASK(light_logic_update(&logic, &high, 7100), B(LIGHT_OUT_DIY1) | B(LIGHT_OUT_DIY2));
    CHECK(logic.diy_mode == LIGHT_DIY_PAIR);

    /* 第 6 次反转：高→低，t=7200 变化，t=7300 提交 → 三灯全灭 */
    light_logic_update(&logic, &low, 7200);
    CHECK_MASK(light_logic_update(&logic, &low, 7280), B(LIGHT_OUT_DIY1) | B(LIGHT_OUT_DIY2));
    CHECK_MASK(light_logic_update(&logic, &low, 7300), 0);
    CHECK(logic.diy_mode == LIGHT_DIY_OFF);
    CHECK_MASK(light_logic_update(&logic, &low, 7600), 0);

    /* 第 7 次反转：低→高，t=7700 变化，t=7800 提交 → 循环回 DIY1 */
    light_logic_update(&logic, &high, 7700);
    CHECK_MASK(light_logic_update(&logic, &high, 7799), 0);
    CHECK_MASK(light_logic_update(&logic, &high, 7800), B(LIGHT_OUT_DIY1));
    CHECK(logic.diy_mode == LIGHT_DIY_SINGLE1);

    /* 上电时 AUX3 已处于高档：首次稳定只作基线，不算反转 */
    light_logic_init(&logic, NULL, 0);
    for (uint32_t t = 20; t <= 120; t += 20) {
        CHECK_MASK(light_logic_update(&logic, &high, t), 0);
    }
    CHECK(logic.diy_mode == LIGHT_DIY_OFF);
    /* 高→低 反转 1 次 → DIY1 */
    light_logic_update(&logic, &low, 140);
    CHECK_MASK(light_logic_update(&logic, &low, 240), B(LIGHT_OUT_DIY1));

    /* AUX3 丢失：不计反转、档位保持；恢复后首个稳定位置重新作基线 */
    light_input_snapshot_t aux3_lost = low;
    aux3_lost.valid[LIGHT_IN_AUX3] = false;
    CHECK_MASK(light_logic_update(&logic, &aux3_lost, 260), B(LIGHT_OUT_DIY1));
    CHECK_MASK(light_logic_update(&logic, &aux3_lost, 500), B(LIGHT_OUT_DIY1));
    CHECK(logic.diy_mode == LIGHT_DIY_SINGLE1);
    for (uint32_t t = 520; t <= 620; t += 20) {
        CHECK_MASK(light_logic_update(&logic, &high, t), B(LIGHT_OUT_DIY1));
    }
    CHECK(logic.diy_mode == LIGHT_DIY_SINGLE1);
    light_logic_update(&logic, &low, 640);
    CHECK_MASK(light_logic_update(&logic, &low, 740), B(LIGHT_OUT_DIY2));
    CHECK(logic.diy_mode == LIGHT_DIY_SINGLE2);

    /* 失效保护期间 DIY 全灭；恢复后保持原档位（DIY1） */
    light_logic_init(&logic, NULL, 0);
    light_input_snapshot_t neu = snap_def(1500, 1500);
    light_logic_update(&logic, &neu, 20); /* 低档基线 */
    light_logic_update(&logic, &high, 40); /* 反转开始，t=140 提交 → DIY1 */
    for (uint32_t t = 60; t <= 140; t += 20) {
        light_logic_update(&logic, &high, t);
    }
    CHECK_MASK(light_logic_update(&logic, &high, 140), B(LIGHT_OUT_DIY1));
    light_input_snapshot_t lost = snap_none();
    for (uint32_t t = 160; t <= 420; t += 20) {
        CHECK_MASK(light_logic_update(&logic, &lost, t), B(LIGHT_OUT_DIY1)); /* 未到 300ms */
    }
    /* t=440 = 140+300：进入失效保护，刹车亮、DIY 灭 */
    CHECK_MASK(light_logic_update(&logic, &lost, 440), B(LIGHT_OUT_BRAKE));
    CHECK_MASK(light_logic_update(&logic, &lost, 667),
               B(LIGHT_OUT_BRAKE) | B(LIGHT_OUT_TURN_L) | B(LIGHT_OUT_TURN_R));
    /* 恢复输入，t=680 开始计时；满 500ms 后 t=1180 退出失效保护并恢复 DIY1 */
    CHECK_MASK(light_logic_update(&logic, &high, 680),
               B(LIGHT_OUT_BRAKE) | B(LIGHT_OUT_TURN_L) | B(LIGHT_OUT_TURN_R)); /* 680%667=13 相位亮 */
    for (uint32_t t = 700; t <= 1160; t += 20) {
        CHECK((light_logic_update(&logic, &high, t) & B(LIGHT_OUT_DIY1)) == 0);
    }
    CHECK_MASK(light_logic_update(&logic, &high, 1180), B(LIGHT_OUT_DIY1));
    CHECK(logic.diy_mode == LIGHT_DIY_SINGLE1);
}

/* 14. AUX 去抖：中途改档重新计时，满 100ms 才提交（计数一次反转） */
static void test_aux_debounce_reset(void)
{
    light_logic_t logic;
    light_logic_init(&logic, NULL, 0);

    light_input_snapshot_t low = snap_def(1500, 1500);
    light_input_snapshot_t high = snap(1500, 1500, 1500, 1000, 2000);
    light_input_snapshot_t mid = snap(1500, 1500, 1500, 1000, 1500);
    CHECK_MASK(light_logic_update(&logic, &low, 20), 0); /* 低档基线 */
    light_logic_update(&logic, &high, 40); /* 记录高档变化 */
    light_logic_update(&logic, &mid, 100); /* 中途改中档，重新计时 */
    CHECK_MASK(light_logic_update(&logic, &mid, 160), 0); /* 60 < 100 */
    CHECK_MASK(light_logic_update(&logic, &mid, 180), 0); /* 80 < 100 */
    CHECK_MASK(light_logic_update(&logic, &mid, 200), B(LIGHT_OUT_DIY1)); /* 100 >= 100 */
}

/* 15+16. AUX2 丢失回落默认档、AUX3 丢失档位保持，且都不触发失效保护 */
static void test_aux_loss_fallback_no_failsafe(void)
{
    light_logic_t logic;
    light_logic_init(&logic, NULL, 0);

    /* AUX3 低档基线 + AUX2 高档变化 */
    light_input_snapshot_t in = snap(1500, 1500, 1500, 2000, 1000);
    CHECK_MASK(light_logic_update(&logic, &in, 20), 0);
    CHECK_MASK(light_logic_update(&logic, &in, 100), 0); /* 80 < 100 未提交 */
    /* t=120 提交 AUX2 高（双闪），相位亮 */
    CHECK_MASK(light_logic_update(&logic, &in, 120),
               B(LIGHT_OUT_TURN_L) | B(LIGHT_OUT_TURN_R));

    /* AUX3 反转 1 次：t=140 变高，t=240 提交 → DIY1 */
    light_input_snapshot_t in2 = snap(1500, 1500, 1500, 2000, 2000);
    light_logic_update(&logic, &in2, 140);
    CHECK_MASK(light_logic_update(&logic, &in2, 220),
               B(LIGHT_OUT_TURN_L) | B(LIGHT_OUT_TURN_R)); /* 220 < 333 相位亮 */
    CHECK_MASK(light_logic_update(&logic, &in2, 240),
               B(LIGHT_OUT_TURN_L) | B(LIGHT_OUT_TURN_R) | B(LIGHT_OUT_DIY1));

    /* AUX2/AUX3 丢失：立即回落默认档；AUX3 丢失不计反转、DIY1 保持；不触发失效保护 */
    light_input_snapshot_t lost = in2;
    lost.valid[LIGHT_IN_AUX2] = false;
    lost.valid[LIGHT_IN_AUX3] = false;
    CHECK_MASK(light_logic_update(&logic, &lost, 260), B(LIGHT_OUT_DIY1));
    for (uint32_t t = 280; t <= 460; t += 20) {
        CHECK_MASK(light_logic_update(&logic, &lost, t), B(LIGHT_OUT_DIY1)); /* 无刹车、无双闪 */
    }
    CHECK_MASK(light_logic_update(&logic, &lost, 667), B(LIGHT_OUT_DIY1)); /* 相位亮也没有双闪 */
    CHECK(logic.diy_mode == LIGHT_DIY_SINGLE1);

    /* AUX1 高档常亮与丢失回落（用新实例避免 DIY 干扰）：t=780 提交，t=800 丢失 */
    light_logic_init(&logic, NULL, 0);
    light_input_snapshot_t a1_high = snap(1500, 1500, 2000, 1000, 1000);
    light_logic_update(&logic, &a1_high, 680);
    CHECK_MASK(light_logic_update(&logic, &a1_high, 760), 0); /* 80 < 100 */
    CHECK_MASK(light_logic_update(&logic, &a1_high, 780), B(LIGHT_OUT_HEADLIGHT)); /* 100 */

    /* AUX1 丢失回落到中档（自动）：大灯亮着，auto_last_forward 仍为初始 0，满 3s 熄灭 */
    light_input_snapshot_t a1_lost = a1_high;
    a1_lost.valid[LIGHT_IN_AUX1] = false;
    CHECK_MASK(light_logic_update(&logic, &a1_lost, 800), B(LIGHT_OUT_HEADLIGHT));
    CHECK_MASK(light_logic_update(&logic, &a1_lost, 2980), B(LIGHT_OUT_HEADLIGHT));
    CHECK_MASK(light_logic_update(&logic, &a1_lost, 3000), 0);
}

/* 17. 转向直接左右切换：立即生效，回正延时按新方向重新计时 */
static void test_turn_direct_switch(void)
{
    light_logic_t logic;
    light_logic_init(&logic, NULL, 0);

    light_input_snapshot_t left = snap_def(1500, 1200);
    CHECK_MASK(light_logic_update(&logic, &left, 0), B(LIGHT_OUT_TURN_L));
    CHECK_MASK(light_logic_update(&logic, &left, 20), B(LIGHT_OUT_TURN_L));

    light_input_snapshot_t right = snap_def(1500, 1800);
    /* 左转直接切右转，立即生效 */
    CHECK_MASK(light_logic_update(&logic, &right, 40), B(LIGHT_OUT_TURN_R));
    for (uint32_t t = 60; t <= 320; t += 20) {
        CHECK_MASK(light_logic_update(&logic, &right, t), B(LIGHT_OUT_TURN_R));
    }
    CHECK_MASK(light_logic_update(&logic, &right, 340), 0);

    light_input_snapshot_t neu = snap_def(1500, 1500);
    /* t=400 回正，右转继续闪 800ms */
    CHECK_MASK(light_logic_update(&logic, &neu, 400), 0); /* 相位灭 */
    CHECK_MASK(light_logic_update(&logic, &neu, 667), B(LIGHT_OUT_TURN_R)); /* 267 < 800 */
    CHECK_MASK(light_logic_update(&logic, &neu, 980), B(LIGHT_OUT_TURN_R)); /* 580 < 800，相位亮 */
    CHECK_MASK(light_logic_update(&logic, &neu, 1000), 0); /* 相位灭 */
    CHECK_MASK(light_logic_update(&logic, &neu, 1200), 0); /* 1200-400=800，方向清空 */
    CHECK_MASK(light_logic_update(&logic, &neu, 1334), 0); /* 相位亮但方向已清空 */
}

/* 18. 配置切换 / 失效保护开关 / 无 GPIO 依赖 */
static void test_config_switch_and_failsafe_disable(void)
{
    /* 关闭失效保护：信号丢失也不点刹车、不双闪 */
    light_config_t cfg = *light_config_defaults();
    cfg.failsafe_enable = false;
    light_logic_t logic;
    light_logic_init(&logic, &cfg, 0);
    light_input_snapshot_t neu = snap_def(1500, 1500);
    light_logic_update(&logic, &neu, 20);
    light_input_snapshot_t lost = snap_none();
    for (uint32_t t = 40; t <= 1000; t += 20) {
        light_output_mask_t m = light_logic_update(&logic, &lost, t);
        CHECK((m & B(LIGHT_OUT_BRAKE)) == 0);
        CHECK((m & (B(LIGHT_OUT_TURN_L) | B(LIGHT_OUT_TURN_R))) == 0);
    }

    /* set_config 只换配置，不重置状态 */
    light_logic_init(&logic, NULL, 0);
    light_input_snapshot_t fwd = snap_def(1800, 1500);
    CHECK_MASK(light_logic_update(&logic, &fwd, 20), B(LIGHT_OUT_HEADLIGHT));
    light_logic_set_config(&logic, light_config_defaults());
    light_input_snapshot_t neu2 = snap_def(1500, 1500);
    light_output_mask_t m = light_logic_update(&logic, &neu2, 40);
    CHECK_MASK(m, B(LIGHT_OUT_HEADLIGHT)); /* 距最后一次前进 20ms，大灯保持 */
    CHECK(sizeof(light_output_mask_t) == sizeof(uint8_t));

    /* 自定义中位值：1550 在新中位 1600 的死区内，视为中位 */
    light_config_t custom = *light_config_defaults();
    custom.thr_neutral_us = 1600;
    light_logic_init(&logic, &custom, 0);
    light_input_snapshot_t mid = snap_def(1550, 1500);
    CHECK_MASK(light_logic_update(&logic, &mid, 20), 0);
    light_input_snapshot_t fwd2 = snap_def(1700, 1500);
    CHECK_MASK(light_logic_update(&logic, &fwd2, 40), B(LIGHT_OUT_HEADLIGHT));
}

/* 19. 油门死区边界：等于 neutral±deadband 为中位，超出才动作 */
static void test_throttle_deadband_boundary(void)
{
    light_logic_t logic;
    light_logic_init(&logic, NULL, 0);

    light_input_snapshot_t hi_edge = snap_def(1560, 1500); /* 恰好 neutral+60：中位 */
    CHECK_MASK(light_logic_update(&logic, &hi_edge, 20), 0);

    light_input_snapshot_t fwd = snap_def(1561, 1500); /* 超过 neutral+60：前进 */
    light_output_mask_t m = light_logic_update(&logic, &fwd, 40);
    CHECK((m & B(LIGHT_OUT_HEADLIGHT)) != 0);

    light_input_snapshot_t lo_edge = snap_def(1440, 1500); /* 恰好 neutral-60：中位 */
    m = light_logic_update(&logic, &lo_edge, 60);
    CHECK((m & B(LIGHT_OUT_BRAKE)) == 0);
    CHECK((m & B(LIGHT_OUT_REVERSE)) == 0);

    light_input_snapshot_t low = snap_def(1439, 1500); /* 低于 neutral-60：刹车 */
    m = light_logic_update(&logic, &low, 80);
    CHECK((m & B(LIGHT_OUT_BRAKE)) != 0);
    CHECK((m & B(LIGHT_OUT_REVERSE)) == 0);
}

/* 20. 前进保持 3000ms 边界：<= 按刹车，> 按静止倒车 */
static void test_forward_hold_boundary(void)
{
    light_logic_t logic;
    light_input_snapshot_t fwd = snap_def(1800, 1500);
    light_input_snapshot_t neu = snap_def(1500, 1500);
    light_input_snapshot_t low = snap_def(1200, 1500);

    /* 场景 A：最后一次前进在 t=40，3040-40=3000 <= 3000，按刹车 */
    light_logic_init(&logic, NULL, 0);
    light_logic_update(&logic, &fwd, 20);
    light_logic_update(&logic, &fwd, 40);
    for (uint32_t t = 60; t <= 3020; t += 20) {
        light_logic_update(&logic, &neu, t);
    }
    light_output_mask_t m = light_logic_update(&logic, &low, 3040);
    CHECK((m & B(LIGHT_OUT_BRAKE)) != 0);
    CHECK((m & B(LIGHT_OUT_REVERSE)) == 0);

    /* 场景 B：3060-40=3020 > 3000，按静止倒车 */
    light_logic_init(&logic, NULL, 0);
    light_logic_update(&logic, &fwd, 20);
    light_logic_update(&logic, &fwd, 40);
    for (uint32_t t = 60; t <= 3040; t += 20) {
        light_logic_update(&logic, &neu, t);
    }
    m = light_logic_update(&logic, &low, 3060);
    CHECK((m & B(LIGHT_OUT_BRAKE)) == 0);
    CHECK((m & B(LIGHT_OUT_REVERSE)) != 0);
}

/* 21. 控制台直接设置 DIY 档位：立即生效、图案从第 1 步开始、后续按键反转在该档位基础上累加 */
static void test_diy_direct_mode_set(void)
{
    light_logic_t logic;
    light_logic_init(&logic, NULL, 0);
    light_input_snapshot_t low = snap_def(1500, 1500);
    light_input_snapshot_t high = snap(1500, 1500, 1500, 1000, 2000);
    light_logic_update(&logic, &low, 20); /* 低档基线 */

    light_logic_set_diy_mode(&logic, LIGHT_DIY_SINGLE2, 30);
    CHECK_MASK(light_logic_update(&logic, &low, 40), B(LIGHT_OUT_DIY2));

    /* 直接切到交替档：从 DIY1 开始按 1s 步进 */
    light_logic_set_diy_mode(&logic, LIGHT_DIY_ALTERNATE, 100);
    CHECK_MASK(light_logic_update(&logic, &low, 100), B(LIGHT_OUT_DIY1));
    CHECK_MASK(light_logic_update(&logic, &low, 1099), B(LIGHT_OUT_DIY1));
    CHECK_MASK(light_logic_update(&logic, &low, 1100), B(LIGHT_OUT_DIY2));

    /* 直接切到两两档：从 DIY1+2 开始按 1s 步进 */
    light_logic_set_diy_mode(&logic, LIGHT_DIY_PAIR, 2000);
    CHECK_MASK(light_logic_update(&logic, &low, 2000), B(LIGHT_OUT_DIY1) | B(LIGHT_OUT_DIY2));
    CHECK_MASK(light_logic_update(&logic, &low, 3000), B(LIGHT_OUT_DIY2) | B(LIGHT_OUT_DIY3));

    /* 直接切全灭 */
    light_logic_set_diy_mode(&logic, LIGHT_DIY_OFF, 3500);
    CHECK_MASK(light_logic_update(&logic, &low, 3500), 0);

    /* 非法档位忽略 */
    light_logic_set_diy_mode(&logic, (light_diy_mode_t)9, 3600);
    CHECK(logic.diy_mode == LIGHT_DIY_OFF);

    /* 直接设 DIY3 后再用按键反转：在所选档位基础上 +1 → 交替档（从 DIY1 开始） */
    light_logic_set_diy_mode(&logic, LIGHT_DIY_SINGLE3, 4000);
    CHECK_MASK(light_logic_update(&logic, &low, 4020), B(LIGHT_OUT_DIY3));
    light_logic_update(&logic, &high, 4100); /* 高电平变化，100ms 后提交 */
    CHECK_MASK(light_logic_update(&logic, &high, 4199), B(LIGHT_OUT_DIY3));
    CHECK_MASK(light_logic_update(&logic, &high, 4200), B(LIGHT_OUT_DIY1));
    CHECK(logic.diy_mode == LIGHT_DIY_ALTERNATE);
}

/* 22. DIY 模式亮灯顺序可配置：组合、步数与循环顺序按配置执行 */
static void test_diy_custom_patterns(void)
{
    light_config_t cfg = *light_config_defaults();
    /* 默认值校验：模式 4 = DIY1→DIY2→DIY3，模式 5 = 1+2 → 2+3 → 3+1 */
    CHECK(cfg.diy_patterns[3].step_count == 3);
    CHECK(cfg.diy_patterns[3].steps[0] == 0x01 && cfg.diy_patterns[3].steps[1] == 0x02 &&
          cfg.diy_patterns[3].steps[2] == 0x04);
    CHECK(cfg.diy_patterns[4].step_count == 3);
    CHECK(cfg.diy_patterns[4].steps[0] == 0x03 && cfg.diy_patterns[4].steps[1] == 0x06 &&
          cfg.diy_patterns[4].steps[2] == 0x05);

    /* 模式 1 改为两步循环：DIY1+DIY2 亮 1s → DIY3 亮 1s */
    cfg.diy_patterns[0].step_count = 2;
    cfg.diy_patterns[0].steps[0] = 0x03;
    cfg.diy_patterns[0].steps[1] = 0x04;
    /* 模式 4 改为逆序：DIY3 → DIY2 → DIY1 */
    cfg.diy_patterns[3].step_count = 3;
    cfg.diy_patterns[3].steps[0] = 0x04;
    cfg.diy_patterns[3].steps[1] = 0x02;
    cfg.diy_patterns[3].steps[2] = 0x01;
    /* 模式 5 改为单步常亮 DIY1+DIY3 */
    cfg.diy_patterns[4].step_count = 1;
    cfg.diy_patterns[4].steps[0] = 0x05;

    light_logic_t logic;
    light_logic_init(&logic, &cfg, 0);
    light_input_snapshot_t low = snap_def(1500, 1500);
    light_logic_update(&logic, &low, 20);

    light_logic_set_diy_mode(&logic, LIGHT_DIY_SINGLE1, 100);
    CHECK_MASK(light_logic_update(&logic, &low, 100), B(LIGHT_OUT_DIY1) | B(LIGHT_OUT_DIY2));
    CHECK_MASK(light_logic_update(&logic, &low, 1099), B(LIGHT_OUT_DIY1) | B(LIGHT_OUT_DIY2));
    CHECK_MASK(light_logic_update(&logic, &low, 1100), B(LIGHT_OUT_DIY3));
    CHECK_MASK(light_logic_update(&logic, &low, 2099), B(LIGHT_OUT_DIY3));
    CHECK_MASK(light_logic_update(&logic, &low, 2100), B(LIGHT_OUT_DIY1) | B(LIGHT_OUT_DIY2));

    light_logic_set_diy_mode(&logic, LIGHT_DIY_ALTERNATE, 3000);
    CHECK_MASK(light_logic_update(&logic, &low, 3000), B(LIGHT_OUT_DIY3));
    CHECK_MASK(light_logic_update(&logic, &low, 4000), B(LIGHT_OUT_DIY2));
    CHECK_MASK(light_logic_update(&logic, &low, 5000), B(LIGHT_OUT_DIY1));
    CHECK_MASK(light_logic_update(&logic, &low, 6000), B(LIGHT_OUT_DIY3));

    light_logic_set_diy_mode(&logic, LIGHT_DIY_PAIR, 7000);
    CHECK_MASK(light_logic_update(&logic, &low, 7000), B(LIGHT_OUT_DIY1) | B(LIGHT_OUT_DIY3));
    CHECK_MASK(light_logic_update(&logic, &low, 9500), B(LIGHT_OUT_DIY1) | B(LIGHT_OUT_DIY3)); /* 单步常亮 */
}

int main(void)
{
    test_defaults_and_poweron_neutral();
    test_forward_headlight_auto();
    test_forward_then_brake();
    test_brake_hold_to_reverse();
    test_forward_brake_neutral_reverse();
    test_static_reverse();
    test_left_turn_blink();
    test_left_turn_return_delay();
    test_right_turn_blink();
    test_hazard_overrides_turn();
    test_failsafe_trigger_and_recover();
    test_failsafe_latches_headlight();
    test_headlight_modes();
    test_diy_button_cycle();
    test_aux_debounce_reset();
    test_aux_loss_fallback_no_failsafe();
    test_turn_direct_switch();
    test_config_switch_and_failsafe_disable();
    test_throttle_deadband_boundary();
    test_forward_hold_boundary();
    test_diy_direct_mode_set();
    test_diy_custom_patterns();

    printf("test_light_logic: %d checks, %d failures\n", g_checks, g_failures);
    return g_failures ? 1 : 0;
}
