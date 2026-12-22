#ifndef APP_LIGHT_APP_H
#define APP_LIGHT_APP_H

#include "esp_err.h"

/* 加载配置、初始化输出与输入、创建 20ms 灯控任务 */
esp_err_t light_app_start(void);

#endif /* APP_LIGHT_APP_H */
