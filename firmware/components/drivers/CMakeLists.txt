idf_component_register(
    SRCS "src/pwm_input.c" "src/light_output.c"
    INCLUDE_DIRS "include"
    REQUIRES common bsp
    PRIV_REQUIRES esp_driver_gpio esp_timer
)
