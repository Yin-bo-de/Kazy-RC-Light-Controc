cmake_minimum_required(VERSION 3.16)
project(light_logic_tests C)

set(CMAKE_C_STANDARD 11)
set(CMAKE_C_STANDARD_REQUIRED ON)
set(CMAKE_C_EXTENSIONS OFF)

enable_testing()

set(FIRMWARE_DIR "${CMAKE_CURRENT_SOURCE_DIR}/../..")

add_executable(test_light_logic
    "${CMAKE_CURRENT_SOURCE_DIR}/test_light_logic.c"
    "${FIRMWARE_DIR}/components/app/src/light_logic.c"
)

target_include_directories(test_light_logic PRIVATE
    "${FIRMWARE_DIR}/components/app/include"
    "${FIRMWARE_DIR}/components/common/include"
)

target_compile_options(test_light_logic PRIVATE -Wall -Wextra -Werror)

add_test(NAME test_light_logic COMMAND test_light_logic)
