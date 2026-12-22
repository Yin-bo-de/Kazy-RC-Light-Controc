idf_component_register(
    SRCS "src/light_logic.c" "src/light_app.c"
    INCLUDE_DIRS "include"
    REQUIRES common services drivers bsp
    PRIV_REQUIRES freertos esp_timer esp_system
)
