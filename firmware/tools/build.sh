#!/usr/bin/env bash
# 构建固件：首次构建或 sdkconfig 不存在时先 set-target esp32c3，再执行 build
set -euo pipefail

# 加载 ESP-IDF 环境
source /Users/yinbo/.espressif/esp-idf-v5.5.2/export.sh

# 脚本位于 firmware/tools 下，切到固件工程根目录
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_DIR="$(cd "${SCRIPT_DIR}/.." && pwd)"
cd "${PROJECT_DIR}"

# sdkconfig 不进版本库，不存在说明是首次构建或换了目标芯片
if [ ! -f "${PROJECT_DIR}/sdkconfig" ]; then
    idf.py set-target esp32c3
fi

idf.py build
