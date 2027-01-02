#ifndef APP_WEB_CONSOLE_H
#define APP_WEB_CONSOLE_H

#include "esp_err.h"

/* 安装日志捕获钩子（越早调用越好，供 /api/logs 环形缓冲读取） */
void web_console_log_init(void);

/* 启动 SoftAP 热点与 HTTP 控制台（页面 + JSON API + OTA） */
esp_err_t web_console_start(void);

#endif /* APP_WEB_CONSOLE_H */
