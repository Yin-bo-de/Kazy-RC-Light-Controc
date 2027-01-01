# 测试记录

## 1. 固件主机单测（宿主机 C11）

命令：

```bash
cmake -S firmware/tests/native -B firmware/tests/native/build
cmake --build firmware/tests/native/build
ctest --test-dir firmware/tests/native/build --output-on-failure
```

结果：`test_light_logic` 通过，20 个用例、704 项检查、0 失败。覆盖：上电中位、前进、前进刹车、刹车保持 1200ms 转倒车、刹车回中再倒车、静止倒车、左/右转 1.5Hz 闪烁、左转回正 800ms 延时、双闪覆盖转向、信号丢失 300ms 触发与恢复 500ms 退出、大灯低/中/高与自动 3s 延时、DIY 三档、AUX 100ms 去抖/丢失回落、AUX 丢失不触发失效保护等。

> 本次 v3 硬件改版未改 GPIO 分配和固件，以上为 2026-12-22 的记录，`firmware/` 之后未改动。

## 2. ESP-IDF 目标构建

- ESP-IDF v5.5.2，目标 `esp32c3`，`PROJECT_VER = 0.2.0`。
- 构建命令：`firmware/tools/build.sh`（等价于 `idf.py set-target esp32c3` + `idf.py build`）。
- 结果：构建成功，`firmware/build/light-control.bin` 大小 `0x31570` 字节（约 202 KB）；最小 app 分区 0x1e0000 字节，剩余 90%。
- 分区表：nvs 24KB、otadata 8KB、ota_0 1920KB、ota_1 1920KB、coredump 64KB；4MB Flash。
- 固件默认不初始化 WiFi/BLE；日志与下载走 USB Serial/JTAG（GPIO18/19），GPIO20/21 用作输出。
- 烧录动作未执行，按约定由用户完成：`firmware/tools/flash.sh /dev/cu.usbmodemXXXX`。

## 3. 嘉立创 EDA 流程验证

- 环境探测：`doctor` 返回 `connected: true`、`versionMatch: true`，客户端 4.1.128；`mode query = HALF_OFFLINE`；证据 `hardware/evidence/00_doctor.json`。
- 能力探针：在临时工程验证了工程创建、原理图 Source 器件/导线/网络标签/No-Connect、ERC、网表、PDF、PCB 导入、器件移动、板框、过孔、铺铜、DRC、Gerber/BOM/坐标/PDF/STEP 导出。
- 正式工程：`hardware/light-control-v3.eprj3/`（v3，50×60mm 板上 LM2596T 直插版；4 页原理图 POWER/MCU/INPUT/OUTPUT、ERC 0 错误/0 警告、PCB 89 个器件、板框 1968×2362mil、最终 DRC 0 违规、制造文件已导出到 `hardware/fabrication/`）。v2 工程保留在 `hardware/light-control-v2.eprj3/`。2026-12-28 取消 `J_LED_PWR`/`JP_LED_SEL`，LED 电源直接取电调 BEC，并重排 84 器件（板高 50→44mm）；2026-12-30 去掉 U5 外置模块排针，改为板载 LM2596T-5.0 固定 5V 降压电路（新增 U5/L1/D13/C15/C16/C17，板框加高到 50×56mm，89 器件）；2026-12-31 U5 换直排 5 脚 TO-220-5L、L1 换 47µH 直插工字电感（SL1010T-470K-N）、D13 换 SB560 直插 DO-201AD，板框加高到 50×60mm。
- 每一步 CLI 返回 JSON 均保存在 `hardware/evidence_v3/`（v2 证据在 `hardware/evidence_v2/`，v1 在 `hardware/evidence/`）。
- v3 关键校验：原理图/PCB 网表 57 网络 / 242 引脚一致；自动布线 1415 段、146 过孔；GND 底层铺铜；`ANT_KEEPOUT` 无铜进入（最小铜边距 8.46mil）；2×M2.5 安装孔；`Channel ID` 已同步（否则 PCB DRC 会报 1 条 `Import Changes | Netlist Error`）。

## 4. 待用户执行的硬件 Bring-up（v3 50×60 板上 LM2596T 直插版）

> 焊接提示：先焊 0805 / SOT-23 / SOIC / SMB / 贴片电解 / PPTC 等贴片件，再焊直插件 L1（SL1010T-470K-N 47µH 工字电感）、D13（SB560 DO-201AD，注意色环端 K）、U5（LM2596T-5.0，TO-220-5L 直排 5 脚，HTC C126046）以及 U1 排母（U5 不再用排母；已无 `J_LED_PWR` 端子与 `JP_LED_SEL` 跳线）；U4、输入 RC 网络、C8、R1～R5 在 U1 模块下方，必须先焊好再插 SuperMini。C1、C5、C16、C17 为贴片电解，正极 pin1 上方有 `+` 丝印；Q1～Q8 为 SOT-23（1=G 2=S 3=D），Q9 为 SOP-8（1/2/3=S 4=G 5/6/7/8=D），D12 为 SOT-23（1=A 2=NC 3=K），U5 为 TO-220-5L（1=VIN 2=OUTPUT 3=GND 4=FB 5=ON/OFF），D13 为 SB560（1=K 2=A）。
>
> 供电说明（2026-12-30 起）：`J_LED_PWR`/`JP_LED_SEL` 已取消，LED 电源直接取电调 BEC。`J_ESC pin2` 输入 BEC 7.4～9V（U5 为板载 LM2596T-5.0 固定 5V 降压，输入需 ≥6.5V；上限受 D10 9.1V TVS 限制）→ Q9 防反接 → `V_BEC` → F2（3A PPTC）→ `V_LED` → `J_OUT1～8 pin1`。BEC 同时给接收机、舵机和灯供电，上电前确认 BEC 电压与电流余量；整板灯电流建议 ≤3A。

1. 不插 SuperMini，接 7.4～9V 限流电源到 J_ESC 的 pin2（V_BEC_RAW）与 pin3（GND），测 Q9 后 V_BEC（C1 正极）、F1 后 V_BEC_LOGIC 与 U5 输出 5V_U5（C17 正极，应为 5.0V±5%），确认无短路、无过热（此时 3V3 未建立）；同时测 F2 后 V_LED（D11/C5 处）应等于 BEC 电压（LED 支路已改为 BEC 直供）。
2. 插上 SuperMini，测 3V3（TP2）、5V（TP1，经 D1 后）与 GND（TP3），确认 USB-C 可识别串口并下载固件。
3. 用舵机测试仪/信号发生器分别给 J_RX2 pin1（油门）和 J_RX_SIG pin1～4（CH1、AUX1～AUX3）输入 1000～2000µs、50Hz PWM，示波器/逻辑分析仪看 U4 输出 `PWM_IN_*`（可在 U1 对应排针脚测）。
4. 不接负载，用万用表通断档逐路确认 J_OUT1～J_OUT8 的 pin2（OUT_x）对 GND 受控通断；再接 5V 2 线 LED 灯板（正极接 pin1 V_LED、负极接 pin2 OUT_x）逐路确认亮灭与电流（单路 1~2A，SOT-23 AO3400A 温升约 15~20°C，注意漏极铺铜散热；灯电源来自电调 BEC，整板总电流建议 ≤3A）。
5. 接接收机（3pin 杜邦线接 J_RX2 供电+油门，单根杜邦线从 CH1/AUX1～3 信号针接 J_RX_SIG）、电调、舵机，先不装车，确认油门/转向直通正常，再验证刹车、倒车、转向、双闪、大灯、DIY 场景与信号丢失保护；确认电调 BEC 能同时带接收机、舵机和灯组。
6. 结构：v3 为 2×M2.5 对角安装孔（左下、右上）；如车壳需要四角固定，需另加支撑或后续改版调整。
