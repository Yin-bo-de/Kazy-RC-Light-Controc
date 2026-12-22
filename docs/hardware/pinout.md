# 引脚分配表（light-control v0.2.0 硬件）

主控：ESP32-C3 SuperMini（U1，插在 J1/J2 两排 1×8 2.54mm 排母上）。  
PCB：100mm × 75mm，2 层，1.6mm，1oz，四角 M3 安装孔（NPTH 3.2mm）。

## U1 引脚分配

| U1 排针脚 | GPIO | 功能网络 | 方向 | 电平/有效态 | 复用与注意事项 | 上电默认 |
| --- | --- | --- | --- | --- | --- | --- |
| J1-1 / U1-1 | GPIO5 | `PWM_IN_AUX3` | 输入 | 3.3V，经 74HC4050 | 接 J_RX5 pin1；内部/外部 100k 下拉 | 高阻下拉 |
| J1-2 / U1-2 | GPIO6 | `LED_BRAKE` | 输出 | 低有效，开漏 | 经 74HC14 驱动 Q1 | 高电平，MOSFET 关 |
| J1-3 / U1-3 | GPIO7 | `LED_REVERSE` | 输出 | 低有效，开漏 | 经 74HC14 驱动 Q2 | 高电平，MOSFET 关 |
| J1-4 / U1-4 | GPIO8 | `LED_DIY2` | 输出 | 低有效，开漏 | Strapping，10k 上拉；板载 LED 低有效 | 高电平，MOSFET 关 |
| J1-5 / U1-5 | GPIO9 | `LED_DIY3` | 输出 | 低有效，仅开漏 | Strapping，接 BOOT 按键，严禁推挽输出高 | 高电平；按 BOOT 拉低 |
| J1-6 / U1-6 | GPIO10 | `LED_TURN_L` | 输出 | 低有效，开漏 | 经 74HC14 驱动 Q3 | 高电平，MOSFET 关 |
| J1-7 / U1-7 | GPIO20 | `LED_TURN_R` | 输出 | 低有效，开漏 | UART0 RX 改作输出；日志走 USB Serial/JTAG | 高电平，MOSFET 关 |
| J1-8 / U1-8 | GPIO21 | `LED_HEADLIGHT` | 输出 | 低有效，开漏 | UART0 TX 改作输出 | 高电平，MOSFET 关 |
| J2-1 / U1-9 | GPIO0 | `PWM_IN_THR` | 输入 | 3.3V，经 74HC4050 | 接 J_RX2 pin1（油门）；100k 下拉 | 高阻下拉 |
| J2-2 / U1-10 | GPIO1 | `PWM_IN_STEER` | 输入 | 3.3V，经 74HC4050 | 接 J_RX1 pin1（转向）；100k 下拉 | 高阻下拉 |
| J2-3 / U1-11 | GPIO2 | `LED_DIY1` | 输出 | 低有效，开漏 | Strapping，外部 10k 上拉；部分克隆板带 LED | 高电平，MOSFET 关 |
| J2-4 / U1-12 | GPIO3 | `PWM_IN_AUX1` | 输入 | 3.3V，经 74HC4050 | 接 J_RX3 pin1（大灯模式） | 高阻下拉 |
| J2-5 / U1-13 | GPIO4 | `PWM_IN_AUX2` | 输入 | 3.3V，经 74HC4050 | 接 J_RX4 pin1（双闪） | 高阻下拉 |
| J2-6 / U1-14 | —（3V3） | `3V3` | 电源 | 3.3V | 板载 LDO 输出，给逻辑器件与上拉供电 | 3.3V |
| J2-7 / U1-15 | GND | `GND` | 电源 | 0V | 完整地平面 | 0V |
| J2-8 / U1-16 | 5V | `5V` | 电源 | 5V | 经 D1 由 U5 供电，可由 USB-C 供电 | 5V |

## 对外接口

| 位号 | pin1 | pin2 | pin3 | 用途 |
| --- | --- | --- | --- | --- |
| `J_ESC` | `S_THR_FROM_RX`（直通，文本别名 `S_THR_TO_ESC`） | `V_BEC_RAW` | `GND` | 电调 3pin：BEC 输入 + 油门信号输出 |
| `J_SERVO` | `S_STEER_FROM_RX`（直通，文本别名 `S_STEER_TO_SERVO`） | `V_BEC` | `GND` | 转向舵机 3pin |
| `J_RX1` | `S_STEER_FROM_RX` | `V_BEC` | `GND` | 接收机 CH1（转向输入，直通 J_SERVO） |
| `J_RX2` | `S_THR_FROM_RX` | `V_BEC` | `GND` | 接收机 CH2（油门输入，直通 J_ESC） |
| `J_RX3` | `S_AUX1` | `V_BEC` | `GND` | 接收机 CH3，AUX1（大灯模式） |
| `J_RX4` | `S_AUX2` | `V_BEC` | `GND` | 接收机 CH4，AUX2（双闪） |
| `J_RX5` | `S_AUX3` | `V_BEC` | `GND` | 接收机 CH5，AUX3（DIY 场景） |
| `J_OUT1` | `OUT_BRAKE` | `V_LED` | `GND` | 刹车灯，Q1 / GPIO6 |
| `J_OUT2` | `OUT_REVERSE` | `V_LED` | `GND` | 倒车灯，Q2 / GPIO7 |
| `J_OUT3` | `OUT_TURN_L` | `V_LED` | `GND` | 左转向灯，Q3 / GPIO10 |
| `J_OUT4` | `OUT_TURN_R` | `V_LED` | `GND` | 右转向灯，Q4 / GPIO20 |
| `J_OUT5` | `OUT_HEADLIGHT` | `V_LED` | `GND` | 大灯，Q5 / GPIO21 |
| `J_OUT6` | `OUT_DIY1` | `V_LED` | `GND` | DIY1，Q6 / GPIO2 |
| `J_OUT7` | `OUT_DIY2` | `V_LED` | `GND` | DIY2，Q7 / GPIO8 |
| `J_OUT8` | `OUT_DIY3` | `V_LED` | `GND` | DIY3，Q8 / GPIO9 |
| `J_LED_PWR` | `V_LED_EXT` | `GND` | — | 外部灯光电源 5～12V（螺钉端子） |
| `JP_LED_SEL` | `V_BEC` | `V_LED_RAW` | `V_LED_EXT` | 跳线：1-2 用 BEC，2-3 用外部电源 |
| `TP1` | `5V` | — | — | 5V 测试点 |
| `TP2` | `3V3` | — | — | 3.3V 测试点 |
| `TP3` | `GND` | — | — | GND 测试点 |
| `TP4` | `V_BEC` | — | — | BEC 测试点 |
| `TP5` | `LED_DIY3` | — | — | BOOT/GPIO9 测试点 |
| `TP6` | NC（模块 EN 未引出） | — | — | EN 标识预留测试点 |

## 电源与保护网络

- `V_BEC_RAW` → Q9（IRF9540N，P-MOS 防反接，R35 10k 栅极下拉，D12 BZX55C12 栅源钳位）→ `V_BEC`。
- `V_BEC`：D10 P6KE9.1A TVS、C1 470µF/16V，直接供 J_SERVO/J_RX1～5 pin2 与 JP_LED_SEL pin1。
- `V_BEC` → F1 RXEF110（1.1A PPTC）→ `V_BEC_LOGIC` → U5（TPS63070 5V 升降压模块）→ `5V_U5`（C9 100nF、C2 100µF/10V）→ D1 SS34 → `5V`（C3 100µF/10V）→ U1 pin16 / TP1。
- `3V3`：U1 板载 LDO 输出，C4 100µF/10V + C6～C8 100nF 去耦，供 U2/U3/U4 与 R1～R8 上拉。
- `V_LED_EXT`（J_LED_PWR）或 `V_BEC` 经 JP_LED_SEL 选择 → `V_LED_RAW` → F2 RXEF300（3A PPTC）→ `V_LED`（D11 P6KE15A、C5 100µF/25V）→ J_OUT1～8 pin2。

## 输入滤波与直通

- J_RX1 pin1 与 J_SERVO pin1 同一网络 `S_STEER_FROM_RX`（顶层直通）；J_RX2 pin1 与 J_ESC pin1 同一网络 `S_THR_FROM_RX`（顶层直通）。
- 5 路输入各自经 1k 串联（R25～R29）、10nF 对地（C10～C14）、100k 下拉（R30～R34）后进入 U4 CD74HC4050E，输出 `PWM_IN_*` 进 U1。

## 输出驱动

- 8 路结构一致：GPIO 经 10k 上拉（R1～R8）→ U2/U3 74HC14 反相 → 100Ω 栅极电阻（R9～R16）→ Q1～Q8 IRLZ44N 栅极；栅极 100k 下拉（R17～R24）。
- 每路输出反并 SB540 续流二极管（D2～D9，阳极接 `OUT_*`，阴极接 `V_LED`）。
- 74HC14 未用输入接地（U3 pin5/9/11/13），未用输出标记 No-Connect（pin6/8/10/12）。
- 74HC4050 未用通道 6A（pin14）接地，6Y（pin15）与 NC 引脚 13/16 标记 No-Connect。
