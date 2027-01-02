#include "app/web_console.h"

#include <stdarg.h>
#include <stdbool.h>
#include <stdint.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>

#include "app/light_app.h"
#include "app/light_logic.h"
#include "cJSON.h"
#include "common/light_types.h"
#include "esp_err.h"
#include "esp_event.h"
#include "esp_http_server.h"
#include "esp_log.h"
#include "esp_mac.h"
#include "esp_netif.h"
#include "esp_ota_ops.h"
#include "esp_system.h"
#include "esp_timer.h"
#include "esp_wifi.h"
#include "freertos/FreeRTOS.h"
#include "freertos/task.h"
#include "sdkconfig.h"

#ifndef LIGHT_FW_VERSION
#define LIGHT_FW_VERSION "unknown"
#endif
#ifndef CONFIG_LIGHT_WEB_AP_SSID_PREFIX
#define CONFIG_LIGHT_WEB_AP_SSID_PREFIX "LightCtrl"
#endif
#ifndef CONFIG_LIGHT_WEB_AP_PASSWORD
#define CONFIG_LIGHT_WEB_AP_PASSWORD "lightctrl"
#endif

#define TAG "web_console"

/* 日志环形缓冲：手机端每秒拉取一次，48 行足够覆盖最近一段启动/运行日志 */
#define WEB_LOG_MAX_LINES 48
#define WEB_LOG_LINE_LEN  160

/* JSON 请求体与 OTA 写入块大小 */
#define WEB_JSON_MAX_LEN 1536
#define WEB_OTA_CHUNK    2048
#define WEB_REBOOT_DELAY_US (900 * 1000)

/* 控制台页面由构建系统直接嵌入（docs/light-console-sim.html 单一来源） */
extern const uint8_t light_console_sim_html_start[] asm("_binary_light_console_sim_html_start");
extern const uint8_t light_console_sim_html_end[] asm("_binary_light_console_sim_html_end");

static httpd_handle_t s_httpd;
static esp_timer_handle_t s_reboot_timer;
static volatile bool s_ota_busy;

/* ---------------- 日志环形缓冲 ---------------- */
static char s_log_lines[WEB_LOG_MAX_LINES][WEB_LOG_LINE_LEN];
static uint32_t s_log_total;
static portMUX_TYPE s_log_mux = portMUX_INITIALIZER_UNLOCKED;
static vprintf_like_t s_orig_vprintf;
static bool s_log_hook_installed;

static void log_store_line(const char *text)
{
    portENTER_CRITICAL(&s_log_mux);
    uint32_t idx = s_log_total % WEB_LOG_MAX_LINES;
    strlcpy(s_log_lines[idx], text, WEB_LOG_LINE_LEN);
    s_log_total++;
    portEXIT_CRITICAL(&s_log_mux);
}

static int web_log_vprintf(const char *fmt, va_list args)
{
    char buf[WEB_LOG_LINE_LEN];
    va_list copy;
    va_copy(copy, args);
    vsnprintf(buf, sizeof(buf), fmt, copy);
    va_end(copy);

    /* 去掉行尾换行，方便 Web 端逐行展示 */
    size_t n = strlen(buf);
    while (n > 0 && (buf[n - 1] == '\n' || buf[n - 1] == '\r')) {
        buf[--n] = '\0';
    }
    if (n > 0) {
        log_store_line(buf);
    }

    if (s_orig_vprintf) {
        return s_orig_vprintf(fmt, args);
    }
    return vprintf(fmt, args);
}

void web_console_log_init(void)
{
    if (s_log_hook_installed) {
        return;
    }
    s_log_hook_installed = true;
    vprintf_like_t prev = esp_log_set_vprintf(web_log_vprintf);
    if (prev && prev != web_log_vprintf) {
        s_orig_vprintf = prev;
    }
}

static bool log_get_line(uint32_t seq_index, char *out, size_t out_len)
{
    bool ok = false;
    portENTER_CRITICAL(&s_log_mux);
    uint32_t oldest = s_log_total > WEB_LOG_MAX_LINES ? s_log_total - WEB_LOG_MAX_LINES : 0;
    if (seq_index < s_log_total && seq_index >= oldest) {
        strlcpy(out, s_log_lines[seq_index % WEB_LOG_MAX_LINES], out_len);
        ok = true;
    }
    portEXIT_CRITICAL(&s_log_mux);
    return ok;
}

/* ---------------- HTTP 通用辅助 ---------------- */
static void set_cors_headers(httpd_req_t *req)
{
    httpd_resp_set_hdr(req, "Access-Control-Allow-Origin", "*");
    httpd_resp_set_hdr(req, "Access-Control-Allow-Headers", "Content-Type, X-Firmware-Name");
    httpd_resp_set_hdr(req, "Access-Control-Allow-Methods", "GET, POST, OPTIONS");
}

static esp_err_t send_json_text(httpd_req_t *req, const char *body, const char *status)
{
    if (status) {
        httpd_resp_set_status(req, status);
    }
    httpd_resp_set_type(req, "application/json; charset=utf-8");
    set_cors_headers(req);
    return httpd_resp_sendstr(req, body);
}

static esp_err_t send_json_error(httpd_req_t *req, const char *status, const char *message)
{
    char body[192];
    snprintf(body, sizeof(body), "{\"ok\":false,\"error\":\"%s\"}", message);
    return send_json_text(req, body, status);
}

/* 读取小请求体（JSON），超限或失败返回负数 */
static int read_small_body(httpd_req_t *req, char *buf, size_t buf_size)
{
    if (req->content_len <= 0) {
        return -2;
    }
    if ((size_t)req->content_len >= buf_size) {
        return -1;
    }
    int remaining = (int)req->content_len;
    size_t off = 0;
    int timeouts = 0;
    while (remaining > 0) {
        int r = httpd_req_recv(req, buf + off, remaining);
        if (r == HTTPD_SOCK_ERR_TIMEOUT) {
            if (++timeouts > 5) {
                return -2;
            }
            continue;
        }
        if (r <= 0) {
            return -2;
        }
        off += (size_t)r;
        remaining -= r;
    }
    buf[off] = '\0';
    return (int)off;
}

/* ---------------- 静态页面 ---------------- */
static esp_err_t html_get_handler(httpd_req_t *req)
{
    size_t len = (size_t)(light_console_sim_html_end - light_console_sim_html_start);
    if (len == 0) {
        return httpd_resp_send_err(req, HTTPD_500_INTERNAL_SERVER_ERROR, "page not embedded");
    }
    httpd_resp_set_type(req, "text/html; charset=utf-8");
    httpd_resp_set_hdr(req, "Cache-Control", "no-cache");
    set_cors_headers(req);
    return httpd_resp_send(req, (const char *)light_console_sim_html_start, (ssize_t)len);
}

static esp_err_t options_handler(httpd_req_t *req)
{
    httpd_resp_set_status(req, "204 No Content");
    set_cors_headers(req);
    return httpd_resp_send(req, NULL, 0);
}

/* ---------------- /api/state ---------------- */
static cJSON *config_to_json(const light_config_t *c)
{
    cJSON *o = cJSON_CreateObject();
    if (!o) {
        return NULL;
    }
    cJSON_AddNumberToObject(o, "thr_neutral_us", c->thr_neutral_us);
    cJSON_AddNumberToObject(o, "steer_neutral_us", c->steer_neutral_us);
    cJSON_AddNumberToObject(o, "thr_deadband_us", c->thr_deadband_us);
    cJSON_AddNumberToObject(o, "steer_deadband_us", c->steer_deadband_us);
    cJSON_AddNumberToObject(o, "aux_low_threshold_us", c->aux_low_threshold_us);
    cJSON_AddNumberToObject(o, "aux_high_threshold_us", c->aux_high_threshold_us);
    cJSON_AddNumberToObject(o, "forward_hold_ms", c->forward_hold_ms);
    cJSON_AddNumberToObject(o, "brake_to_reverse_ms", c->brake_to_reverse_ms);
    cJSON_AddNumberToObject(o, "turn_off_delay_ms", c->turn_off_delay_ms);
    cJSON_AddNumberToObject(o, "blink_period_ms", c->blink_period_ms);
    cJSON_AddNumberToObject(o, "headlight_delay_ms", c->headlight_delay_ms);
    cJSON_AddNumberToObject(o, "aux_debounce_ms", c->aux_debounce_ms);
    cJSON_AddNumberToObject(o, "failsafe_timeout_ms", c->failsafe_timeout_ms);
    cJSON_AddNumberToObject(o, "failsafe_recover_ms", c->failsafe_recover_ms);
    cJSON_AddBoolToObject(o, "failsafe_enable", c->failsafe_enable);

    cJSON *pats = cJSON_AddArrayToObject(o, "diy_patterns");
    for (int i = 0; pats && i < LIGHT_DIY_PATTERN_COUNT; i++) {
        cJSON *arr = cJSON_CreateArray();
        if (!arr) {
            continue;
        }
        const light_diy_pattern_t *pat = &c->diy_patterns[i];
        int cnt = pat->step_count;
        if (cnt < 0 || cnt > LIGHT_DIY_MAX_STEPS) {
            cnt = 0;
        }
        for (int s = 0; s < cnt; s++) {
            cJSON_AddItemToArray(arr, cJSON_CreateNumber((double)pat->steps[s]));
        }
        cJSON_AddItemToArray(pats, arr);
    }
    return o;
}

static esp_err_t state_get_handler(httpd_req_t *req)
{
    light_app_status_t st;
    if (light_app_get_status(&st) != ESP_OK) {
        return send_json_error(req, "500 Internal Server Error", "状态读取失败");
    }

    cJSON *root = cJSON_CreateObject();
    if (!root) {
        return send_json_error(req, "500 Internal Server Error", "内存不足");
    }
    cJSON_AddStringToObject(root, "fw", LIGHT_FW_VERSION);
    cJSON_AddNumberToObject(root, "uptime_ms", (double)st.uptime_ms);
    cJSON_AddNumberToObject(root, "mask", (double)st.mask);
    cJSON_AddNumberToObject(root, "thr_state", (double)st.thr_state);
    cJSON_AddNumberToObject(root, "turn", (double)st.turn_dir);
    cJSON_AddBoolToObject(root, "headlight", st.headlight_on);
    cJSON_AddBoolToObject(root, "failsafe", st.failsafe);
    cJSON_AddNumberToObject(root, "diy_mode", (double)st.diy_mode);
    cJSON_AddBoolToObject(root, "input_override", st.input_override);

    cJSON *aux = cJSON_AddArrayToObject(root, "aux_stable");
    for (int i = 0; aux && i < LIGHT_AUX_COUNT; i++) {
        cJSON_AddItemToArray(aux, cJSON_CreateNumber((double)st.aux_stable[i]));
    }

    cJSON *inputs = cJSON_AddObjectToObject(root, "inputs");
    if (inputs) {
        static const char *const keys[LIGHT_IN_COUNT] = {"thr", "steer", "aux1", "aux2", "aux3"};
        cJSON *width = cJSON_AddObjectToObject(inputs, "width");
        cJSON *valid = cJSON_AddObjectToObject(inputs, "valid");
        for (int i = 0; i < LIGHT_IN_COUNT; i++) {
            if (width) {
                cJSON_AddNumberToObject(width, keys[i], (double)st.inputs.width_us[i]);
            }
            if (valid) {
                cJSON_AddBoolToObject(valid, keys[i], st.inputs.valid[i]);
            }
        }
    }
    cJSON_AddItemToObject(root, "config", config_to_json(&st.config));

    char *out = cJSON_PrintUnformatted(root);
    cJSON_Delete(root);
    if (!out) {
        return send_json_error(req, "500 Internal Server Error", "内存不足");
    }
    esp_err_t err = send_json_text(req, out, "200 OK");
    cJSON_free(out);
    return err;
}

/* ---------------- JSON 字段读取小工具 ---------------- */
static bool take_u16(cJSON *obj, const char *key, uint16_t *out)
{
    cJSON *it = cJSON_GetObjectItemCaseSensitive(obj, key);
    if (!cJSON_IsNumber(it)) {
        return false;
    }
    double v = it->valuedouble;
    if (v < 0) {
        v = 0;
    }
    if (v > 65535) {
        v = 65535;
    }
    *out = (uint16_t)(v + 0.5);
    return true;
}

static bool take_u32(cJSON *obj, const char *key, uint32_t *out)
{
    cJSON *it = cJSON_GetObjectItemCaseSensitive(obj, key);
    if (!cJSON_IsNumber(it)) {
        return false;
    }
    double v = it->valuedouble;
    if (v < 0) {
        v = 0;
    }
    if (v > 1000000) {
        v = 1000000;
    }
    *out = (uint32_t)(v + 0.5);
    return true;
}

static bool take_bool(cJSON *obj, const char *key, bool *out)
{
    cJSON *it = cJSON_GetObjectItemCaseSensitive(obj, key);
    if (!cJSON_IsBool(it)) {
        return false;
    }
    *out = cJSON_IsTrue(it);
    return true;
}

/* ---------------- /api/input ---------------- */
static esp_err_t input_post_handler(httpd_req_t *req)
{
    char body[WEB_JSON_MAX_LEN];
    int len = read_small_body(req, body, sizeof(body));
    if (len < 0) {
        return send_json_error(req, len == -1 ? "413 Payload Too Large" : "400 Bad Request", "请求体无效");
    }
    cJSON *root = cJSON_Parse(body);
    if (!root) {
        return send_json_error(req, "400 Bad Request", "JSON 解析失败");
    }

    light_app_status_t st;
    light_input_snapshot_t snap;
    if (light_app_get_status(&st) == ESP_OK) {
        snap = st.inputs;
    } else {
        memset(&snap, 0, sizeof(snap));
    }

    static const char *const keys[LIGHT_IN_COUNT] = {"thr", "steer", "aux1", "aux2", "aux3"};
    bool updated = false;
    cJSON *w = cJSON_GetObjectItemCaseSensitive(root, "width");
    if (cJSON_IsObject(w)) {
        for (int i = 0; i < LIGHT_IN_COUNT; i++) {
            uint16_t v = 0;
            if (take_u16(w, keys[i], &v)) {
                snap.width_us[i] = v < 500 ? 500 : (v > 2500 ? 2500 : v);
                updated = true;
            }
        }
    }
    cJSON *v = cJSON_GetObjectItemCaseSensitive(root, "valid");
    if (cJSON_IsObject(v)) {
        for (int i = 0; i < LIGHT_IN_COUNT; i++) {
            bool ok = false;
            if (take_bool(v, keys[i], &ok)) {
                snap.valid[i] = ok;
                updated = true;
            }
        }
    }
    cJSON_Delete(root);

    if (!updated) {
        return send_json_error(req, "400 Bad Request", "缺少 width 或 valid 字段");
    }
    esp_err_t err = light_app_set_input_override(&snap);
    if (err != ESP_OK) {
        return send_json_error(req, "500 Internal Server Error", "输入覆盖失败");
    }
    ESP_LOGD(TAG, "输入覆盖已更新");
    return send_json_text(req, "{\"ok\":true}", "200 OK");
}

/* ---------------- /api/config ---------------- */
static esp_err_t config_post_handler(httpd_req_t *req)
{
    char body[WEB_JSON_MAX_LEN];
    int len = read_small_body(req, body, sizeof(body));
    if (len < 0) {
        return send_json_error(req, len == -1 ? "413 Payload Too Large" : "400 Bad Request", "请求体无效");
    }
    cJSON *root = cJSON_Parse(body);
    if (!root) {
        return send_json_error(req, "400 Bad Request", "JSON 解析失败");
    }

    light_app_status_t st;
    if (light_app_get_status(&st) != ESP_OK) {
        cJSON_Delete(root);
        return send_json_error(req, "500 Internal Server Error", "状态读取失败");
    }
    light_config_t cfg = st.config;
    bool updated = false;
    uint32_t u32 = 0;

    if (take_u16(root, "thr_neutral_us", &cfg.thr_neutral_us)) updated = true;
    if (take_u16(root, "steer_neutral_us", &cfg.steer_neutral_us)) updated = true;
    if (take_u16(root, "thr_deadband_us", &cfg.thr_deadband_us)) updated = true;
    if (take_u16(root, "steer_deadband_us", &cfg.steer_deadband_us)) updated = true;
    if (take_u16(root, "aux_low_threshold_us", &cfg.aux_low_threshold_us)) updated = true;
    if (take_u16(root, "aux_high_threshold_us", &cfg.aux_high_threshold_us)) updated = true;
    if (take_u32(root, "forward_hold_ms", &u32)) { cfg.forward_hold_ms = u32; updated = true; }
    if (take_u32(root, "brake_to_reverse_ms", &u32)) { cfg.brake_to_reverse_ms = u32; updated = true; }
    if (take_u32(root, "turn_off_delay_ms", &u32)) { cfg.turn_off_delay_ms = u32; updated = true; }
    if (take_u32(root, "blink_period_ms", &u32)) { cfg.blink_period_ms = u32; updated = true; }
    if (take_u32(root, "headlight_delay_ms", &u32)) { cfg.headlight_delay_ms = u32; updated = true; }
    if (take_u32(root, "aux_debounce_ms", &u32)) { cfg.aux_debounce_ms = u32; updated = true; }
    if (take_u32(root, "failsafe_timeout_ms", &u32)) { cfg.failsafe_timeout_ms = u32; updated = true; }
    if (take_u32(root, "failsafe_recover_ms", &u32)) { cfg.failsafe_recover_ms = u32; updated = true; }
    bool en = false;
    if (take_bool(root, "failsafe_enable", &en)) { cfg.failsafe_enable = en; updated = true; }

    cJSON *pats = cJSON_GetObjectItemCaseSensitive(root, "diy_patterns");
    if (pats) {
        if (!cJSON_IsArray(pats) || cJSON_GetArraySize(pats) != LIGHT_DIY_PATTERN_COUNT) {
            cJSON_Delete(root);
            return send_json_error(req, "400 Bad Request", "diy_patterns 需包含 5 个模式序列");
        }
        for (int mi = 0; mi < LIGHT_DIY_PATTERN_COUNT; mi++) {
            cJSON *arr = cJSON_GetArrayItem(pats, mi);
            int cnt = cJSON_IsArray(arr) ? cJSON_GetArraySize(arr) : 0;
            if (cnt < 1 || cnt > LIGHT_DIY_MAX_STEPS) {
                cJSON_Delete(root);
                return send_json_error(req, "400 Bad Request", "每个 DIY 模式需 1..6 步");
            }
            light_diy_pattern_t pat;
            memset(&pat, 0, sizeof(pat));
            pat.step_count = (uint8_t)cnt;
            for (int s = 0; s < cnt; s++) {
                cJSON *it = cJSON_GetArrayItem(arr, s);
                if (!cJSON_IsNumber(it)) {
                    cJSON_Delete(root);
                    return send_json_error(req, "400 Bad Request", "DIY 步骤需为数字组合掩码");
                }
                int mask = (int)(it->valuedouble + 0.5);
                if (mask < 0x01 || mask > 0x07) {
                    cJSON_Delete(root);
                    return send_json_error(req, "400 Bad Request", "DIY 每步组合需为 1..7");
                }
                pat.steps[s] = (uint8_t)mask;
            }
            cfg.diy_patterns[mi] = pat;
            updated = true;
        }
    }
    cJSON_Delete(root);

    if (!updated) {
        return send_json_error(req, "400 Bad Request", "没有可识别的配置字段");
    }
    esp_err_t err = light_app_set_config(&cfg);
    if (err != ESP_OK) {
        return send_json_error(req, "400 Bad Request", "参数越界或校验失败");
    }
    return send_json_text(req, "{\"ok\":true}", "200 OK");
}

/* ---------------- /api/action ---------------- */
static esp_err_t action_post_handler(httpd_req_t *req)
{
    char body[WEB_JSON_MAX_LEN];
    int len = read_small_body(req, body, sizeof(body));
    if (len < 0) {
        return send_json_error(req, len == -1 ? "413 Payload Too Large" : "400 Bad Request", "请求体无效");
    }
    cJSON *root = cJSON_Parse(body);
    if (!root) {
        return send_json_error(req, "400 Bad Request", "JSON 解析失败");
    }
    cJSON *cmd = cJSON_GetObjectItemCaseSensitive(root, "cmd");
    if (!cJSON_IsString(cmd) || !cmd->valuestring) {
        cJSON_Delete(root);
        return send_json_error(req, "400 Bad Request", "缺少 cmd 字段");
    }

    esp_err_t err = ESP_ERR_INVALID_ARG;
    if (strcmp(cmd->valuestring, "reset") == 0) {
        err = light_app_reset();
    } else if (strcmp(cmd->valuestring, "release_input") == 0) {
        light_app_clear_input_override();
        ESP_LOGI(TAG, "已释放输入覆盖，恢复真实 PWM 输入");
        err = ESP_OK;
    } else if (strcmp(cmd->valuestring, "diy_mode") == 0) {
        cJSON *mode_item = cJSON_GetObjectItemCaseSensitive(root, "mode");
        if (!cJSON_IsNumber(mode_item)) {
            cJSON_Delete(root);
            return send_json_error(req, "400 Bad Request", "缺少 mode 字段");
        }
        int mode = (int)(mode_item->valuedouble + 0.5);
        if (mode < 0 || mode >= (int)LIGHT_DIY_MODE_COUNT) {
            cJSON_Delete(root);
            return send_json_error(req, "400 Bad Request", "mode 超出范围 0..5");
        }
        err = light_app_set_diy_mode((uint8_t)mode);
    } else {
        cJSON_Delete(root);
        return send_json_error(req, "400 Bad Request", "未知动作");
    }
    cJSON_Delete(root);
    if (err != ESP_OK) {
        return send_json_error(req, "500 Internal Server Error", "动作执行失败");
    }
    return send_json_text(req, "{\"ok\":true}", "200 OK");
}

/* ---------------- /api/logs ---------------- */
static esp_err_t logs_get_handler(httpd_req_t *req)
{
    uint32_t since = 0;
    char query[64];
    if (httpd_req_get_url_query_str(req, query, sizeof(query)) == ESP_OK) {
        char val[16];
        if (httpd_query_key_value(query, "since", val, sizeof(val)) == ESP_OK) {
            since = (uint32_t)strtoul(val, NULL, 10);
        }
    }

    portENTER_CRITICAL(&s_log_mux);
    uint32_t total = s_log_total;
    portEXIT_CRITICAL(&s_log_mux);
    uint32_t oldest = total > WEB_LOG_MAX_LINES ? total - WEB_LOG_MAX_LINES : 0;
    if (since < oldest) {
        since = oldest;
    }
    if (since > total) {
        since = total;
    }

    cJSON *root = cJSON_CreateObject();
    if (!root) {
        return send_json_error(req, "500 Internal Server Error", "内存不足");
    }
    cJSON_AddNumberToObject(root, "seq", (double)total);
    cJSON *arr = cJSON_AddArrayToObject(root, "lines");
    char line[WEB_LOG_LINE_LEN];
    for (uint32_t i = since; arr && i < total; i++) {
        if (log_get_line(i, line, sizeof(line))) {
            cJSON *item = cJSON_CreateString(line);
            if (item) {
                cJSON_AddItemToArray(arr, item);
            }
        }
    }
    char *out = cJSON_PrintUnformatted(root);
    cJSON_Delete(root);
    if (!out) {
        return send_json_error(req, "500 Internal Server Error", "内存不足");
    }
    esp_err_t err = send_json_text(req, out, "200 OK");
    cJSON_free(out);
    return err;
}

/* ---------------- /api/ota ---------------- */
static void reboot_timer_cb(void *arg)
{
    (void)arg;
    esp_restart();
}

static esp_err_t ota_post_handler(httpd_req_t *req)
{
    if (s_ota_busy) {
        return send_json_error(req, "409 Conflict", "已有固件升级在进行中");
    }
    if (req->content_len <= 0) {
        return send_json_error(req, "400 Bad Request", "固件内容为空");
    }
    const esp_partition_t *update = esp_ota_get_next_update_partition(NULL);
    if (!update) {
        return send_json_error(req, "500 Internal Server Error", "没有可用的 OTA 分区");
    }
    if ((uint32_t)req->content_len > update->size) {
        return send_json_error(req, "413 Payload Too Large", "固件超过 OTA 分区大小");
    }
    if (!s_reboot_timer) {
        return send_json_error(req, "500 Internal Server Error", "重启定时器未就绪");
    }

    s_ota_busy = true;
    esp_ota_handle_t handle = 0;
    esp_err_t err = esp_ota_begin(update, OTA_SIZE_UNKNOWN, &handle);
    if (err != ESP_OK) {
        s_ota_busy = false;
        ESP_LOGE(TAG, "OTA 开始失败: %s", esp_err_to_name(err));
        return send_json_error(req, "500 Internal Server Error", "OTA 分区写入失败");
    }

    ESP_LOGI(TAG, "开始接收 OTA 固件: %d 字节", (int)req->content_len);
    static uint8_t ota_buf[WEB_OTA_CHUNK];
    int remaining = (int)req->content_len;
    int timeouts = 0;
    bool failed = false;
    while (remaining > 0) {
        int to_read = remaining > (int)sizeof(ota_buf) ? (int)sizeof(ota_buf) : remaining;
        int received = httpd_req_recv(req, (char *)ota_buf, to_read);
        if (received == HTTPD_SOCK_ERR_TIMEOUT) {
            if (++timeouts > 5) {
                failed = true;
                break;
            }
            continue;
        }
        if (received <= 0) {
            failed = true;
            break;
        }
        timeouts = 0;
        err = esp_ota_write(handle, ota_buf, (size_t)received);
        if (err != ESP_OK) {
            failed = true;
            break;
        }
        remaining -= received;
    }

    if (!failed) {
        err = esp_ota_end(handle);
    } else {
        esp_ota_abort(handle);
        err = ESP_FAIL;
    }
    if (!failed && err == ESP_OK) {
        err = esp_ota_set_boot_partition(update);
    }

    if (failed || err != ESP_OK) {
        s_ota_busy = false;
        ESP_LOGE(TAG, "OTA 升级失败: %s", esp_err_to_name(err));
        return send_json_error(req, "500 Internal Server Error", "固件写入或校验失败");
    }

    ESP_LOGI(TAG, "OTA 固件写入完成，准备重启进入新固件");
    esp_err_t resp_err = send_json_text(req, "{\"ok\":true}", "200 OK");
    esp_timer_start_once(s_reboot_timer, WEB_REBOOT_DELAY_US);
    return resp_err;
}

/* ---------------- HTTP 服务启动 ---------------- */
static esp_err_t web_http_start(void)
{
    httpd_config_t hcfg = HTTPD_DEFAULT_CONFIG();
    hcfg.lru_purge_enable = true;
    hcfg.max_uri_handlers = 12;
    hcfg.stack_size = 8192;
    hcfg.uri_match_fn = httpd_uri_match_wildcard;

    esp_err_t err = httpd_start(&s_httpd, &hcfg);
    if (err != ESP_OK) {
        return err;
    }

    static const httpd_uri_t s_uris[] = {
        {.uri = "/", .method = HTTP_GET, .handler = html_get_handler},
        {.uri = "/index.html", .method = HTTP_GET, .handler = html_get_handler},
        {.uri = "/light-console-sim.html", .method = HTTP_GET, .handler = html_get_handler},
        {.uri = "/api/state", .method = HTTP_GET, .handler = state_get_handler},
        {.uri = "/api/logs", .method = HTTP_GET, .handler = logs_get_handler},
        {.uri = "/api/input", .method = HTTP_POST, .handler = input_post_handler},
        {.uri = "/api/config", .method = HTTP_POST, .handler = config_post_handler},
        {.uri = "/api/action", .method = HTTP_POST, .handler = action_post_handler},
        {.uri = "/api/ota", .method = HTTP_POST, .handler = ota_post_handler},
        {.uri = "/*", .method = HTTP_OPTIONS, .handler = options_handler},
    };
    for (size_t i = 0; i < sizeof(s_uris) / sizeof(s_uris[0]); i++) {
        err = httpd_register_uri_handler(s_httpd, &s_uris[i]);
        if (err != ESP_OK) {
            ESP_LOGW(TAG, "注册 URI 失败: %s (%s)", s_uris[i].uri, esp_err_to_name(err));
        }
    }
    return ESP_OK;
}

/* ---------------- SoftAP 启动 ---------------- */
static esp_err_t wifi_ap_start(void)
{
    esp_err_t err = esp_netif_init();
    if (err != ESP_OK && err != ESP_ERR_INVALID_STATE) {
        return err;
    }
    err = esp_event_loop_create_default();
    if (err != ESP_OK && err != ESP_ERR_INVALID_STATE) {
        return err;
    }
    esp_netif_t *ap_netif = esp_netif_create_default_wifi_ap();
    if (!ap_netif) {
        return ESP_FAIL;
    }

    wifi_init_config_t init_cfg = WIFI_INIT_CONFIG_DEFAULT();
    err = esp_wifi_init(&init_cfg);
    if (err != ESP_OK) {
        return err;
    }

    uint8_t mac[6] = {0};
    esp_err_t mac_err = esp_read_mac(mac, ESP_MAC_WIFI_SOFTAP);
    if (mac_err != ESP_OK) {
        memset(mac, 0, sizeof(mac));
    }

    char ssid[33];
    snprintf(ssid, sizeof(ssid), "%s-%02X%02X", CONFIG_LIGHT_WEB_AP_SSID_PREFIX, mac[4], mac[5]);

    wifi_config_t wifi_cfg;
    memset(&wifi_cfg, 0, sizeof(wifi_cfg));
    strlcpy((char *)wifi_cfg.ap.ssid, ssid, sizeof(wifi_cfg.ap.ssid));
    wifi_cfg.ap.ssid_len = (uint8_t)strlen(ssid);
    wifi_cfg.ap.channel = 6;
    wifi_cfg.ap.max_connection = 4;
    wifi_cfg.ap.authmode = WIFI_AUTH_OPEN;

    const char *pass = CONFIG_LIGHT_WEB_AP_PASSWORD;
    size_t pass_len = strlen(pass);
    bool use_pass = pass_len >= 8;
    if (use_pass) {
        strlcpy((char *)wifi_cfg.ap.password, pass, sizeof(wifi_cfg.ap.password));
        wifi_cfg.ap.authmode = WIFI_AUTH_WPA2_PSK;
        wifi_cfg.ap.pmf_cfg.required = false;
    } else if (pass_len > 0) {
        ESP_LOGW(TAG, "SoftAP 密码短于 8 位，改为开放热点");
    }

    err = esp_wifi_set_mode(WIFI_MODE_AP);
    if (err != ESP_OK) {
        return err;
    }
    err = esp_wifi_set_config(WIFI_IF_AP, &wifi_cfg);
    if (err != ESP_OK) {
        return err;
    }
    err = esp_wifi_start();
    if (err != ESP_OK) {
        return err;
    }

    ESP_LOGI(TAG, "SoftAP 已启动: SSID=%s 地址=http://192.168.4.1 (%s)",
             ssid, use_pass ? "WPA2" : "开放");
    return ESP_OK;
}

esp_err_t web_console_start(void)
{
    web_console_log_init();

    if (!s_reboot_timer) {
        const esp_timer_create_args_t timer_args = {
            .callback = reboot_timer_cb,
            .arg = NULL,
            .name = "ota_reboot",
        };
        esp_err_t timer_err = esp_timer_create(&timer_args, &s_reboot_timer);
        if (timer_err != ESP_OK) {
            ESP_LOGW(TAG, "重启定时器创建失败: %s", esp_err_to_name(timer_err));
            s_reboot_timer = NULL;
        }
    }

    esp_err_t err = wifi_ap_start();
    if (err != ESP_OK) {
        ESP_LOGE(TAG, "SoftAP 启动失败: %s", esp_err_to_name(err));
        return err;
    }
    err = web_http_start();
    if (err != ESP_OK) {
        ESP_LOGE(TAG, "HTTP 服务启动失败: %s", esp_err_to_name(err));
        return err;
    }
    ESP_LOGI(TAG, "Web 控制台就绪: 手机连热点后打开 http://192.168.4.1");
    return ESP_OK;
}
