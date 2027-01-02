#ifndef APP_LIGHT_APP_H
#define APP_LIGHT_APP_H

#include <stdbool.h>
#include <stdint.h>

#include "app/light_logic.h"
#include "common/light_types.h"
#include "esp_err.h"

/* 运行状态快照，供 Web 控制台等接口读取 */
typedef struct {
    light_output_mask_t mask;
    light_thr_state_t thr_state;
    light_turn_dir_t turn_dir;
    bool headlight_on;
    bool failsafe;
    light_aux_pos_t aux_stable[LIGHT_AUX_COUNT];
    uint8_t diy_mode; /* DIY 按键反转档位 0..5，见 light_diy_mode_t */
    light_input_snapshot_t inputs; /* 当前生效的输入（真实 PWM 或网页覆盖） */
    light_config_t config;
    uint32_t uptime_ms;
    bool input_override; /* true 表示输入被 /api/input 覆盖 */
} light_app_status_t;

/* 加载配置、初始化输出与输入、创建 20ms 灯控任务、启动 Web 控制台 */
esp_err_t light_app_start(void);

/* 读取当前状态快照（线程安全） */
esp_err_t light_app_get_status(light_app_status_t *out);

/* 校验并应用新配置（即时生效并写入 NVS，不重置状态机） */
esp_err_t light_app_set_config(const light_config_t *cfg);

/* 控制台输入接管（台架调试）：注入的 5 路脉宽与真实接收机共用 pwm_input 的
 * 中值滤波、有效性与超时链路，再统一进入 light_logic_update → light_output_apply */
esp_err_t light_app_set_input_override(const light_input_snapshot_t *snap);
void light_app_clear_input_override(void);

/* 直接设置 DIY 档位（控制台模式按钮），mode 取值 0..5，见 light_diy_mode_t */
esp_err_t light_app_set_diy_mode(uint8_t mode);

/* 逻辑上电复位：状态机回到初始状态，并清除输入接管 */
esp_err_t light_app_reset(void);

#endif /* APP_LIGHT_APP_H */
