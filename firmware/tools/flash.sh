#!/usr/bin/env bash
# 烧录固件：由用户手动运行，端口默认从 /dev/cu.usbmodem* 自动识别，识别不到时提示手动指定
set -euo pipefail

# 加载 ESP-IDF 环境
source /Users/yinbo/.espressif/esp-idf-v5.5.2/export.sh

# 脚本位于 firmware/tools 下，切到固件工程根目录
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_DIR="$(cd "${SCRIPT_DIR}/.." && pwd)"
cd "${PROJECT_DIR}"

# 第一个参数为串口设备，例如 /dev/cu.usbmodem1101
PORT="${1:-}"
if [ -z "${PORT}" ]; then
    shopt -s nullglob
    ports=(/dev/cu.usbmodem*)
    shopt -u nullglob
    if [ "${#ports[@]}" -eq 1 ]; then
        PORT="${ports[0]}"
    else
        echo "未指定串口或检测到多个串口，请先执行 ls /dev/cu.* 确认后重试："
        echo "  $0 /dev/cu.usbmodemXXXX"
        exit 1
    fi
fi

if [ ! -e "${PORT}" ]; then
    echo "串口设备不存在: ${PORT}"
    echo "请先执行 ls /dev/cu.* 确认后重试："
    echo "  $0 /dev/cu.usbmodemXXXX"
    exit 1
fi

idf.py -p "${PORT}" flash
