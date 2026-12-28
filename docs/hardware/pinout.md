# 引脚分配表（light-control 硬件 v3，50×44 紧凑贴片版）

主控：ESP32-C3 SuperMini（U1，插在 J1/J2 两排 1×8 2.54mm 排母上）。  
PCB：**50mm × 44mm**（1968×1732mil），2 层，1.6mm，1oz，对角 2×M2.5 NPTH 安装孔（孔 2.7mm / 焊盘 4.0mm）。  
GPIO 分配与 v2 一致；输出/输入接口沿用 v2，灯光电源改由电调 BEC 直接供电（2026-12-28 取消 `J_LED_PWR` 外接电源端子与 `JP_LED_SEL` 选择跳线）；器件封装从直插改为贴片（0805 / SOT-23 / SOIC / SMB / 贴片电解）。2026-12-28 取消外接电源后对全部 84 个器件重新布局，板高由 50mm 压到 44mm，去掉了原底部空白区。

## U1 引脚分配

| U1 排针脚 | GPIO | 功能网络 | 方向 | 电平/有效态 | 复用与注意事项 | 上电默认 |
| --- | --- | --- | --- | --- | --- | --- |
| J1-1 / U1-1 | GPIO5 | `PWM_IN_AUX3` | 输入 | 3.3V，经 74HC4050 | 接 J_RX_SIG pin4（AUX3）；100k 下拉 | 高阻下拉 |
| J1-2 / U1-2 | GPIO6 | `LED_BRAKE` | 输出 | 低有效，开漏 | 经 74HC14 驱动 Q1 | 高电平，MOSFET 关 |
| J1-3 / U1-3 | GPIO7 | `LED_REVERSE` | 输出 | 低有效，开漏 | 经 74HC14 驱动 Q2 | 高电平，MOSFET 关 |
| J1-4 / U1-4 | GPIO8 | `LED_DIY2` | 输出 | 低有效，开漏 | Strapping，10k 上拉；板载 LED 低有效 | 高电平，MOSFET 关 |
| J1-5 / U1-5 | GPIO9 | `LED_DIY3` | 输出 | 低有效，仅开漏 | Strapping，接 BOOT 按键，严禁推挽输出高 | 高电平；按 BOOT 拉低 |
| J1-6 / U1-6 | GPIO10 | `LED_TURN_L` | 输出 | 低有效，开漏 | 经 74HC14 驱动 Q3 | 高电平，MOSFET 关 |
| J1-7 / U1-7 | GPIO20 | `LED_TURN_R` | 输出 | 低有效，开漏 | UART0 RX 改作输出；日志走 USB Serial/JTAG | 高电平，MOSFET 关 |
| J1-8 / U1-8 | GPIO21 | `LED_HEADLIGHT` | 输出 | 低有效，开漏 | UART0 TX 改作输出 | 高电平，MOSFET 关 |
| J2-1 / U1-9 | GPIO0 | `PWM_IN_THR` | 输入 | 3.3V，经 74HC4050 | 接 J_RX2 pin1（油门）；100k 下拉 | 高阻下拉 |
| J2-2 / U1-10 | GPIO1 | `PWM_IN_STEER` | 输入 | 3.3V，经 74HC4050 | 接 J_RX_SIG pin1（转向 CH1）；100k 下拉 | 高阻下拉 |
| J2-3 / U1-11 | GPIO2 | `LED_DIY1` | 输出 | 低有效，开漏 | Strapping，外部 10k 上拉；部分克隆板带 LED | 高电平，MOSFET 关 |
| J2-4 / U1-12 | GPIO3 | `PWM_IN_AUX1` | 输入 | 3.3V，经 74HC4050 | 接 J_RX_SIG pin2（AUX1） | 高阻下拉 |
| J2-5 / U1-13 | GPIO4 | `PWM_IN_AUX2` | 输入 | 3.3V，经 74HC4050 | 接 J_RX_SIG pin3（AUX2） | 高阻下拉 |
| J2-6 / U1-14 | —（3V3） | `3V3` | 电源 | 3.3V | 板载 LDO 输出，给逻辑器件与上拉供电 | 3.3V |
| J2-7 / U1-15 | GND | `GND` | 电源 | 0V | 完整地平面 | 0V |
| J2-8 / U1-16 | 5V | `5V` | 电源 | 5V | 经 D1 由 U5 供电，可由 USB-C 供电 | 5V |

## 对外接口

| 位号 | 封装 | pin1 | pin2 | pin3 / pin4 | 用途 |
| --- | --- | --- | --- | --- | --- |
| `J_ESC` | 3pin（右边缘竖排） | `S_THR_FROM_RX`（直通，文本别名 `S_THR_TO_ESC`） | `V_BEC_RAW` | 3: `GND` | 电调 3pin：BEC 输入（给整板含灯供电）+ 油门信号输出 |
| `J_RX2` | 3pin（右边缘竖排） | `S_THR_FROM_RX` | `V_BEC` | 3: `GND` | 接接收机油门通道：给接收机供电 + 取油门 PWM（3pin 杜邦线） |
| `J_SERVO` | 3pin（右边缘竖排） | `S_STEER_FROM_RX`（直通，文本别名 `S_STEER_TO_SERVO`） | `V_BEC` | 3: `GND` | 转向舵机 3pin |
| `J_RX_SIG` | 4pin（1×4，右边缘竖排） | `S_STEER_FROM_RX`（CH1） | `S_AUX1`（CH3） | 3: `S_AUX2`（CH4） 4: `S_AUX3`（CH5） | 仅信号，每路 1 个引脚；用单根杜邦线从接收机对应通道信号针取 PWM |
| `J_OUT1` | 2pin（左边缘横排） | `V_LED`（+） | `OUT_BRAKE`（-） | — | 刹车灯，Q1 / GPIO6 |
| `J_OUT2` | 2pin（左边缘横排） | `V_LED`（+） | `OUT_REVERSE`（-） | — | 倒车灯，Q2 / GPIO7 |
| `J_OUT3` | 2pin（左边缘横排） | `V_LED`（+） | `OUT_TURN_L`（-） | — | 左转向灯，Q3 / GPIO10 |
| `J_OUT4` | 2pin（左边缘横排） | `V_LED`（+） | `OUT_TURN_R`（-） | — | 右转向灯，Q4 / GPIO20 |
| `J_OUT5` | 2pin（左边缘横排） | `V_LED`（+） | `OUT_HEADLIGHT`（-） | — | 大灯，Q5 / GPIO21 |
| `J_OUT6` | 2pin（左边缘横排） | `V_LED`（+） | `OUT_DIY1`（-） | — | DIY1，Q6 / GPIO2 |
| `J_OUT7` | 2pin（左边缘横排） | `V_LED`（+） | `OUT_DIY2`（-） | — | DIY2，Q7 / GPIO8 |
| `J_OUT8` | 2pin（左边缘横排） | `V_LED`（+） | `OUT_DIY3`（-） | — | DIY3，Q8 / GPIO9 |
| `TP1` | 贴片测试点 5017 | `5V` | — | — | 5V 测试点 |
| `TP2` | 贴片测试点 5017 | `3V3` | — | — | 3.3V 测试点 |
| `TP3` | 贴片测试点 5017 | `GND` | — | — | GND 测试点 |

> v3 取消了 TP4（V_BEC）、TP5（BOOT/GPIO9）、TP6（EN 预留）；需要测 V_BEC 时可直接在 J_RX2/J_SERVO 的 pin2 或 C1 正极测。

### 输出口接法（2 线 LED）

- `J_OUT` 为 2pin：`1 = V_LED(+)`，`2 = OUT_x(-)`。LED 灯组正极接 pin1，负极接 pin2；MOSFET 导通时 pin2 被拉到 GND，灯亮；关断时悬空，灯灭。
- 输出口不再引出板子 GND；需要共地时从板子公共 GND/测试点取。
- **不装续流二极管**：本版按纯 2 线 LED 负载设计。若以后要接继电器、电磁阀等感性负载，需在负载两端外加续流二极管（阳极接 OUT_x、阴极接 V_LED），或改版加回。

## 电源与保护网络（v3 器件）

- `V_BEC_RAW` → Q9（AO4407A，P-MOS 防反接：1/2/3=S 接 V_BEC，4=G 接 Q9_GATE，5/6/7/8=D 接 V_BEC_RAW；R35 10k 栅极下拉，D12 BZX84C12 栅源 12V 钳位：1=A 接 Q9_GATE，2=NC，3=K 接 V_BEC）→ `V_BEC`。
- `V_BEC`：D10 P6SMB9.1A TVS（1=K 接 V_BEC，2=A 接 GND）、C1 220µF/16V 贴片电解（正极 pin1），直接供 J_SERVO / J_RX2 pin2 与 F2 pin1。
- `V_BEC` → F1 1812L110/33MR（1.1A PPTC）→ `V_BEC_LOGIC` → U5（TPS63070 5V 升降压模块）→ `5V_U5`（C9 100nF、C2 100µF/10V 1210）→ D1 SS34（1=K 接 5V，2=A 接 5V_U5）→ `5V`（C3 100µF/10V 1210）→ U1 pin16 / TP1。
- `3V3`：U1 板载 LDO 输出，C4 100µF/10V 1210 + C6～C8 100nF 去耦，供 U2/U3/U4 与 R1～R8 上拉。
- `V_BEC`（电调 BEC 经 Q9 防反接后）→ F2 2920L300/24GR（3A PPTC）→ `V_LED`（D11 SMBJ15A、C5 100µF/25V 贴片电解，正极 pin1）→ J_OUT1～8 pin1。**不再设外部灯电源端子和选择跳线**，LED 直接吃电调 BEC。

## 输入滤波与直通

- `J_RX2` pin1 与 `J_ESC` pin1 同一网络 `S_THR_FROM_RX`（顶层直通）；`J_RX_SIG` pin1 与 `J_SERVO` pin1 同一网络 `S_STEER_FROM_RX`（顶层直通）。
- 5 路输入各自经 1k 串联（R25～R29，0805）、10nF 对地（C10～C14，0805）、100k 下拉（R30～R34，0805）后进入 U4 CD74HC4050M，输出 `PWM_IN_*` 进 U1。
- 接收机供电由 `J_RX2` 的 3pin 提供（V_BEC + GND），舵机供电由 `J_SERVO` 的 3pin 提供；`J_RX_SIG` 仅取信号，不供电。

## 输出驱动（v3 器件）

- 8 路结构一致：GPIO 经 10k 上拉（R1～R8，0805）→ U2/U3 74HC14D（SOIC-14）反相 → 100Ω 栅极电阻（R9～R16，0805）→ Q1～Q8 AO3400A（SOT-23，1=G 2=S 3=D）栅极；栅极 100k 下拉（R17～R24，0805）。
- Q1～Q8 源极（pin2）接 GND，漏极（pin3）接对应 `J_OUT` pin2（`OUT_x`）。
- 74HC14D 未用输入接地（U3 pin5/9/11/13），未用输出标记 No-Connect（pin6/8/10/12）。
- CD74HC4050M 未用通道 6A（pin14）接地，6Y（pin15）与 NC 引脚 13/16 标记 No-Connect。

## v3 布局与结构说明（2026-12-28 紧凑布局版）

- **尺寸**：板框 1968×1732mil（50×44mm，面积较 50×50 初版 -12%）；左边缘 8 个 `J_OUT` 横排（160mil 行距，pin1 朝板边 V_LED、pin2 朝内 OUT_x）；右边缘自上而下为 `J_ESC`、`J_RX2`、`J_SERVO`（3pin）、`J_RX_SIG`（4pin）竖排。
- **紧凑重排**：取消 `J_LED_PWR`/`JP_LED_SEL` 后，把原底部空白重新分配：左下放 `F2` + `D11`（`R8` 在 D11 上方），底部中间放 `C1` + `C5`，顶部中间放 `F1` + `U5`（板名在 U3 上方），左上放 `D10` + `D12` + `R6/R7`，右侧列放 `Q9`、`R35`、`C9`、`C2～C4`、`D1` 和 `TP1～TP3`；全部 84 个器件重新摆放并重布线。
- **U1 下方利用**：SuperMini 通过 2×8 排母架高约 8mm，U4、5 组输入 RC（R25～R29/C10～C14/R30～R34）、C8、R1～R5 等低矮贴片器件放在 U1 模块下方（避开 U1 焊盘与天线禁布区），手工焊接时先焊这些贴片件再插模块。
- **天线禁布区**：`ANT_KEEPOUT` 位于 U1 下方 x 1009～1509mil、y 330～540mil（500×210mil = 12.7×5.3mm），禁止走线/铺铜；实测无铜进入。
- **安装孔**：2×M2.5 NPTH，位于左下 (108,93)mil 与右上 (1860,1639)mil 对角；如需四角固定，需在结构上另加支撑或改版缩器件。
- **丝印标注（v3 中文丝印，2026-12-28 紧凑布局版）**：顶层丝印 53 条中文/符号字符串（黑体，字号 18～28mil、线宽 2～4mil；`default` 字体不支持中文会被自动换成黑体）。
  - `J_OUT1～8` 左侧竖排通道名：刹车灯 / 倒车灯 / 左转向 / 右转向 / 大灯 / DIY1～3；每路左 `+`（pin1 `V_LED`）、右 `-`（pin2 `OUT_x`）。
  - `灯电源取电调BEC` 放在 F2 上方、`J_OUT1` 下方的空隙（18mil）；板名 `攀爬车灯控板V3` 放在 U3 上方空白区。
  - 右侧排针：`J_ESC`、`J_RX2` 的 `1油门/2电源/3地线` 竖排在排针左侧窄缝（20mil）；`J_SERVO` 的 `1转向/2电源/3地线` 与 `J_RX_SIG` 的 `1转向/2大灯/3双闪/4DIY` 横排在排针左侧。
  - 测试点：`TP1 5V`、`TP2 3V3`、`TP3 地线` 标在测试点左侧；`C1/C5` 正极 `+` 标在电容本体上方靠近 pin1 处。
  - 位号调整：`C2/C3/C4` 改为 20mil 竖排小字放在电容右侧；`Q9`、`U4`、`F1` 竖排；`D10`、`R6`、`R35`、`D12`、`R7`、`R9`、`D11`、`C9`、`U3`、`U5`、`F2`、`C5` 位号移到附近空白并缩小，避免出板/压焊盘。
  - 丝印与焊盘/过孔/位号/其他文字/出板重叠均为 0（`11b_silkscreen_check.json`）；Q1～Q8 等 SOT-23 器件仍按封装丝印位号装配。
- **GND 覆铜**：底层整板 GND 铺铜（内缩 20mil）+ 10mil GND 走线；2 层板满足要求。
