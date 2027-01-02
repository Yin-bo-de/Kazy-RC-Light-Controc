idf_component_register(
    SRCS "src/light_logic.c" "src/light_app.c" "src/web_console.c"
    INCLUDE_DIRS "include"
    REQUIRES common services drivers bsp
    PRIV_REQUIRES freertos esp_timer esp_system esp_event esp_wifi esp_netif esp_http_server nvs_flash json app_update
)

# 固件版本号取顶层 CMakeLists 的 PROJECT_VER，经 /api/state 上报给手机端
target_compile_definitions(${COMPONENT_LIB} PRIVATE LIGHT_FW_VERSION="${PROJECT_VER}")

# 控制台页面单一来源：直接把 docs/light-console-sim.html 嵌入固件
target_add_binary_data(${COMPONENT_LIB} "${CMAKE_CURRENT_LIST_DIR}/../../../docs/light-console-sim.html" BINARY)
