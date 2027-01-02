# RC 攀爬车灯控板设计方案与实施规划

> 版本：v0.1（规划稿）  
> 日期：2026-12-22  
> 范围：ESP32-C3 SuperMini 灯控板的硬件、固件、嘉立创 EDA 专业版 CLI 实现与验收  
> 依据：[Prompts/light-control.md](../Prompts/light-control.md)、[Rules/ESP32软硬件设计规范.md](../Rules/ESP32软硬件设计规范.md)、[Rules/PCB设计规范.md](../Rules/PCB设计规范.md)

## 结论摘要

这块板子定位为“接收机与电调/舵机之间的灯控转接板”：电调 3pin 提供 BEC 电源和油门信号，接收机的 CH1、CH2 经板子直通到转向舵机和电调，ESP32-C3 只负责高阻采样这 5 路 PWM 并驱动 8 路 MOSFET 灯光输出。舵机、油门信号不经过 ESP32 生成，断电或固件跑飞时车辆仍能正常控制。

硬件使用 2 层板，ESP32-C3 SuperMini 插在板子中央的排母上，左侧布置 5 路接收机输入，右侧布置 8 路灯光输出，所有对外接口均为 3pin 排针。输出级用 74HC14 反相预驱加 IRLZ44N 低边开关，上电默认全灭；GPIO2、GPIO8、GPIO9 这三个 Strapping 引脚通过外部上拉和反相驱动保持高电平，避免启动异常。

软件使用 ESP-IDF 分层工程，PWM 采集放在驱动层，灯控行为写成不依赖硬件的纯 C 状态机，主机单测覆盖刹车、倒车、转向、双闪、失效保护等场景。嘉立创 EDA 部分按 CLI 文档执行，先探测 API 能力，再按“工程创建、原理图、PCB、DRC、制造文件、下单确认”推进，不凭记忆调用接口。

## 需求边界与关键判断

### 系统拓扑

```text
                        ┌─────────────────────────────────────────────┐
 电调 3pin ────────────▶│ J_ESC   1:S_THR_TO_ESC  2:V_BEC  3:GND       │
                        │            │              │                  │
                        │            │              ├──▶ J_SERVO 2      │
                        │            │              ├──▶ J_RX1..5 2     │
                        │            │              └──▶ 5V buck-boost  │
                        │            │                     │            │
 接收机 CH1 ───────────▶│ J_RX1 S ───┼──────────────────▶ J_SERVO 1    │
 接收机 CH2 ───────────▶│ J_RX2 S ───┴──────────────────▶ J_ESC 1      │
 接收机 CH3..5 ────────▶│ J_RX3..5 S ──▶ 74HC4050 ──▶ GPIO3/4/5        │
                        │ J_RX1/2 S ───▶ 74HC4050 ──▶ GPIO0/1          │
                        │                                             │
                        │ GPIO2/6/7/8/9/10/20/21                      │
                        │      │                                      │
                        │      ▼                                      │
                        │ 74HC14 ×2 ──▶ IRLZ44N ×8 ──▶ J_OUT1..8       │
                        └─────────────────────────────────────────────┘
```

J_OUT1..8 的引脚定义为 `1:OUT_x`、`2:V_LED`、`3:GND`。负载接在 `V_LED` 和 `OUT_x` 之间，MOSFET 导通时把 `OUT_x` 拉到 GND。这里的 pin1 是受控低边，不是舵机信号，丝印会标成 `OUT / V+ / GND`，不要按舵机插头的习惯直接插。

### 对原方案的调整建议

| 原方案 | 建议做法 | 原因 |
| --- | --- | --- |
| 油门和转向 PWM 经过 ESP32 再输出给电调、舵机 | 接收机信号在 PCB 上直接铜线直通到 J_ESC、J_SERVO，ESP32 只做高阻采样 | 避免固件延迟、复位或跑飞影响车辆控制，灯控故障不会导致失控 |
| BEC 5～9V 直接给 ESP32 供电 | BEC 先经 5V 升降压模块，再进 SuperMini 的 5V 引脚，由板上 LDO 产生 3.3V | R-78E3.3 这类常见模块最低输入约 7V，5V BEC 时不能稳压；直接用 9V 进 SuperMini 5V 引脚也会超压 |
| 13 个 GPIO 全部直接当输出 | 5 路输入占 GPIO0/1/3/4/5，8 路输出占 GPIO2/6/7/8/9/10/20/21，其中 GPIO2/8/9 按启动安全方式处理 | GPIO2/8/9 是 Strapping 引脚，上电被拉低会影响启动；GPIO9 还接 BOOT 按键 |
| 5 路 PWM 输入全部用于灯光 | 保留油门、转向两路，另外 3 路定义为 AUX1～AUX3，默认分配大灯模式、双闪开关、DIY 场景 | 没有 AUX 输入时，多出来的 3 路 PWM 没有实际控制入口；若不需要，可释放 3 个 GPIO 做更多输出 |
| 灯光负载直接吃 BEC | 提供 `V_LED` 外部电源输入和 BEC/外部跳线，默认从外部取电，BEC 只留给逻辑和小功率灯（**v3 2026-12-28 按用户要求改为取消外部电源与跳线，LED 直接取电调 BEC，需确认 BEC 余量**） | 舵机和灯组同时吃 BEC 容易把 BEC 拉垮，导致接收机掉电或重启 |
| 只用油门 PWM 判断刹车和倒车 | 用“最近是否前进过 + 低油门持续时间”推断，逻辑做成可配置 | 多数电调的刹车和倒车都是同一条低脉冲，仅凭单帧 PWM 无法区分，必须按时间序列推断 |

### 必须提前说明的限制

BEC 电压范围是 5～9V，但接收机和舵机的耐压不一定覆盖 9V。常见接收机标称 4～6.5V，高压舵机才支持 7.4V 或 8.4V。板子按“BEC 直通给接收机和舵机”设计，前提是接收机、舵机都支持实际 BEC 电压。如果 BEC 高于 6V 且接收机或舵机不是高压型号，应把电调 BEC 调到 5～6V，或在 J_ESC 与 J_SERVO/J_RX 之间加 5V/6V 大电流 UBEC。这个电压选择必须在焊接前确认。

GPIO9 接在 SuperMini 的 BOOT 按键上。把 GPIO9 用作 DIY3 输出时，固件必须配置为开漏输出，只能拉低或释放，不能推挽输出高电平；否则按下 BOOT 按键会把 GPIO9 直接短到 GND。GPIO8 接板载蓝色 LED，DIY2 导通时板载 LED 也会亮，这是正常现象。部分 SuperMini 克隆板在 GPIO2 上也有 LED，焊接前需要确认。

## 硬件方案

### 电源树

```text
J_ESC pin2 (V_BEC 5～9V)
  │
  ├─ Q9 P-MOS 防反接 ── D10 TVS ── C1 470µF
  │
  ├─ 舵机/接收机支路：J_SERVO pin2、J_RX1..5 pin2（直接 BEC）
  │
  ├─ 逻辑支路：F1 1A PPTC ── U5 5V 升降压模块 ── D1 SS34 ── SuperMini 5V
  │                                                        └─ 板载 LDO ── 3.3V
  │
  └─ 灯光支路：直接取电调 BEC（V_BEC）
                 └─ F2 3A PPTC ── D11 TVS ── V_LED ── J_OUT1..8 pin1
```

> 2026-12-28 变更：v3 取消 `J_LED_PWR` 外接电源端子与 `JP_LED_SEL` 跳线，灯光支路直接由 `V_BEC` 经 F2 供电；下文早期规划中出现的 `J_LED_PWR`/`JP_LED_SEL` 仅作历史记录。

U5 选用输入 2～16V、输出 5V/1A 以上的升降压模块（例如基于 TPS63070 的直插模块）。5V 输入时能稳住 5V，9V 输入时降压到 5V，避免 5V BEC 下普通降压模块掉压。D1 防止 USB 供电时向 U5 输出端倒灌。3.3V 由 SuperMini 板载 LDO 从 5V 产生，只给 ESP32 和 74HC14、74HC4050 供电，不对外带大电流负载。固件默认关闭 WiFi 和 BLE；如果实测板载 LDO 在射频峰值下余量不足，再改为外置 3.3V 降压模块。

BEC 入口的 Q9 用 IRF9540N（v3 改 AO4407A），栅极经 10k 电阻到 GND，源漏之间并 12V 稳压管限制 Vgs。D10 选 P6KE9.1A 这类钳位电压低于 U5 输入上限的 TVS。F1 只保护逻辑支路，舵机电流不经过 F1，避免舵机堵转时把逻辑电源一起拉断。F2 保护灯光支路；v3 取消 `J_LED_PWR`/`JP_LED_SEL`，`V_LED` 直接由 `V_BEC` 经 F2 供电（2026-12-28 用户确认），需确认电调 BEC 电流余量，整板灯电流建议 ≤3A。

### 引脚分配

ESP32-C3 SuperMini 引出 13 个 GPIO：GPIO0～GPIO10、GPIO20、GPIO21。5 路输入使用 GPIO0、GPIO1、GPIO3、GPIO4、GPIO5，剩余 8 个 GPIO 全部作为输出。

| GPIO | 功能 | 方向 | 电平与有效态 | 复用与注意事项 | 上电默认状态 |
| --- | --- | --- | --- | --- | --- |
| GPIO0 | `PWM_IN_THR` | 输入 | 3.3V，经 74HC4050 | ADC1_CH0、XTAL_32K_P；接接收机 CH2 | 高阻，100k 下拉 |
| GPIO1 | `PWM_IN_STEER` | 输入 | 3.3V，经 74HC4050 | ADC1_CH1、XTAL_32K_N；接接收机 CH1 | 高阻，100k 下拉 |
| GPIO2 | `LED_DIY1` | 输出 | 低有效，开漏 | Strapping 引脚，外部 10k 上拉；上电必须为高 | 高电平，MOSFET 关 |
| GPIO3 | `PWM_IN_AUX1` | 输入 | 3.3V，经 74HC4050 | ADC1_CH3；接接收机 CH3 | 高阻，100k 下拉 |
| GPIO4 | `PWM_IN_AUX2` | 输入 | 3.3V，经 74HC4050 | ADC1_CH4、JTAG MTMS；接接收机 CH4 | 高阻，100k 下拉 |
| GPIO5 | `PWM_IN_AUX3` | 输入 | 3.3V，经 74HC4050 | ADC2_CH0、JTAG MTDI；接接收机 CH5 | 高阻，100k 下拉 |
| GPIO6 | `LED_BRAKE` | 输出 | 低有效，开漏 | FSPICLK、JTAG MTCK；经 74HC14 驱动 Q1 | 高电平，MOSFET 关 |
| GPIO7 | `LED_REVERSE` | 输出 | 低有效，开漏 | FSPID、JTAG MTDO；经 74HC14 驱动 Q2 | 高电平，MOSFET 关 |
| GPIO8 | `LED_DIY2` | 输出 | 低有效，开漏 | Strapping 引脚，板载 LED 低有效；外部 10k 上拉 | 高电平，MOSFET 关 |
| GPIO9 | `LED_DIY3` | 输出 | 低有效，仅开漏 | Strapping 引脚，接 BOOT 按键；严禁推挽输出高 | 高电平，MOSFET 关；按下 BOOT 时拉低 |
| GPIO10 | `LED_TURN_L` | 输出 | 低有效，开漏 | FSPICS0；经 74HC14 驱动 Q4 | 高电平，MOSFET 关 |
| GPIO20 | `LED_TURN_R` | 输出 | 低有效，开漏 | UART0 RX；本设计不用 UART0，日志走 USB Serial/JTAG | 高电平，MOSFET 关 |
| GPIO21 | `LED_HEADLIGHT` | 输出 | 低有效，开漏 | UART0 TX；本设计不用 UART0 | 高电平，MOSFET 关 |

GPIO20、GPIO21 改作输出后，UART0 不再可用，调试日志和下载都走 SuperMini 的 USB-C（GPIO18/GPIO19 的 USB Serial/JTAG）。GPIO4～GPIO7 也不再作为外部 JTAG 使用，需要调试时同样走 USB-JTAG。

### 输入通道与舵机、电调直通

J_RX1 的 pin1 到 J_SERVO 的 pin1、J_RX2 的 pin1 到 J_ESC 的 pin1 用顶层粗线直接连接，中间不串电阻、不经过逻辑器件。接收机 CH1、CH2 的信号因此直接送到舵机和电调，ESP32 只从这条线上取一个高阻分支。

每个输入分支先串 1k 电阻，再并 10nF 电容和 100k 下拉电阻，然后进 CD74HC4050E。74HC4050 由 3.3V 供电，输入耐压 15V，能把 3.3V 或 5V 的接收机信号转成 3.3V 逻辑电平，避免 5V 信号直接进 ESP32。1k 和 10nF 组成约 16kHz 的低通，滤掉长线毛刺，对 50Hz、1～2ms 的 RC PWM 影响很小。U4 剩余一路输入接地、输出悬空，电源脚就近放 100nF 去耦。

J_RX1～J_RX5 的 3 个引脚顺序与常见接收机排针一致：pin1 信号、pin2 BEC、pin3 GND。用 3pin 杜邦线把接收机 CH1～CH5 分别接到 J_RX1～J_RX5，接收机由 BEC 经这些排针供电。

### 输出驱动

每路输出使用同一套结构：GPIO 经 10k 上拉到 3.3V，接 74HC14 输入；74HC14 输出经 100Ω 栅极电阻接 IRLZ44N 栅极，栅极再用 100k 下拉到 GND；MOSFET 源极接 GND，漏极接 J_OUT 的 `OUT_x`。负载正极接 `V_LED`，负极接 `OUT_x`。

74HC14 在这里起反相和整形作用。GPIO 为高或高阻时，74HC14 输入被 10k 拉高，输出低，MOSFET 关；GPIO 拉低时，74HC14 输出高，MOSFET 导通。上电复位阶段 GPIO 为高阻，外部上拉保证 74HC14 输出低，8 路灯光默认全灭。GPIO2、GPIO8、GPIO9 也被这些上拉拉高，满足 Strapping 引脚的上电要求。

74HC14 用两片 DIP-14，共 12 个反相器，实际使用 8 个，剩余输入全部接地，输出悬空。每片电源脚就近放 100nF 去耦。每路输出反并一只 1N5822 续流二极管，阳极接 `OUT_x`、阴极接 `V_LED`，驱动继电器或电磁阀等感性负载时不会反峰击穿 MOSFET；纯 LED 负载时这只二极管不导通。

IRLZ44N 是 TO-220 封装的逻辑电平 N-MOS，3.3V 栅极驱动下可承载数安培电流。受 2.54mm 排针限制，单路按 2A 连续、3A 峰值设计；需要更大电流时，把对应 J_OUT 换成 2pin 螺钉端子并加宽走线。

### 接口定义

| 位号 | pin1 | pin2 | pin3 | 用途 |
| --- | --- | --- | --- | --- |
| `J_ESC` | `S_THR_TO_ESC` | `V_BEC` | `GND` | 电调 3pin：BEC 输入，油门信号输出到电调 |
| `J_SERVO` | `S_STEER_TO_SERVO` | `V_BEC` | `GND` | 转向舵机 3pin |
| `J_RX1` | `S_STEER_FROM_RX` | `V_BEC` | `GND` | 接收机 CH1，转向信号输入，直通 J_SERVO |
| `J_RX2` | `S_THR_FROM_RX` | `V_BEC` | `GND` | 接收机 CH2，油门信号输入，直通 J_ESC |
| `J_RX3` | `S_AUX1` | `V_BEC` | `GND` | 接收机 CH3，AUX1 输入 |
| `J_RX4` | `S_AUX2` | `V_BEC` | `GND` | 接收机 CH4，AUX2 输入 |
| `J_RX5` | `S_AUX3` | `V_BEC` | `GND` | 接收机 CH5，AUX3 输入 |
| `J_OUT1` | `OUT_BRAKE` | `V_LED` | `GND` | 刹车灯，GPIO6 |
| `J_OUT2` | `OUT_REVERSE` | `V_LED` | `GND` | 倒车灯，GPIO7 |
| `J_OUT3` | `OUT_TURN_L` | `V_LED` | `GND` | 左转向灯，GPIO10 |
| `J_OUT4` | `OUT_TURN_R` | `V_LED` | `GND` | 右转向灯，GPIO20 |
| `J_OUT5` | `OUT_HEADLIGHT` | `V_LED` | `GND` | 大灯，GPIO21 |
| `J_OUT6` | `OUT_DIY1` | `V_LED` | `GND` | DIY1，GPIO2 |
| `J_OUT7` | `OUT_DIY2` | `V_LED` | `GND` | DIY2，GPIO8 |
| `J_OUT8` | `OUT_DIY3` | `V_LED` | `GND` | DIY3，GPIO9 |

> v3（2026-12-28）已取消 `J_LED_PWR` 与 `JP_LED_SEL`，LED 电源直接取电调 BEC（`V_BEC` → F2 → `V_LED`）。

测试点保留 `5V`、`3V3`、`GND`、`V_BEC`、`EN`、`BOOT/GPIO9`。SuperMini 的 USB-C 朝向板边，插线时不被排针挡住。

### 关键器件清单

| 位号 | 型号或参数 | 封装 | 数量 | 用途 |
| --- | --- | --- | --- | --- |
| U1 | ESP32-C3 SuperMini 开发板 | 模块，2×8 排针 | 1 | 主控 |
| J1、J2 | 1×8 2.54mm 排母 | 直插 | 2 | U1 插座 |
| U2、U3 | 74HC14N | DIP-14 | 2 | 8 路输出反相预驱 |
| U4 | CD74HC4050E | DIP-16 | 1 | 5 路 PWM 输入电平转换 |
| U5 | TPS63070 5V 升降压模块，输入 2～16V，输出 5V/1A 以上 | 直插排针模块 | 1 | BEC 到 5V |
| Q1～Q8 | IRLZ44NPBF | TO-220 | 8 | 8 路低边开关 |
| Q9 | IRF9540NPBF | TO-220 | 1 | BEC 防反接 |
| D1 | SS34 | DO-214AB（贴片）或轴向替代 | 1 | 5V 防倒灌 |
| D2～D9 | 1N5822 | DO-201AD 轴向 | 8 | 输出续流 |
| D10 | P6KE9.1A | DO-15 轴向 | 1 | BEC 输入 TVS |
| D11 | P6KE15A | DO-15 轴向 | 1 | V_LED 外部输入 TVS |
| D12 | BZX55C12 | DO-35 轴向 | 1 | Q9 栅源钳位 |
| F1 | RXEF100，1A PPTC | 直插 | 1 | 逻辑支路过流保护 |
| F2 | RXEF300，3A PPTC | 直插 | 1 | 灯光支路过流保护 |
| R1～R8 | 10kΩ 1/4W | 轴向 | 8 | 输出 GPIO 上拉 |
| R9～R16 | 100Ω 1/4W | 轴向 | 8 | MOSFET 栅极电阻 |
| R17～R24 | 100kΩ 1/4W | 轴向 | 8 | MOSFET 栅源下拉 |
| R25～R29 | 1kΩ 1/4W | 轴向 | 5 | PWM 输入串联电阻 |
| R30～R34 | 100kΩ 1/4W | 轴向 | 5 | PWM 输入下拉 |
| R35 | 10kΩ 1/4W | 轴向 | 1 | Q9 栅极电阻 |
| C1 | 470µF/16V 电解 | 直插 | 1 | BEC 入口储能 |
| C2、C3 | 100µF/10V 电解 | 直插 | 2 | 5V 输入、输出储能 |
| C4 | 100µF/10V 电解 | 直插 | 1 | 3.3V 逻辑储能 |
| C5 | 100µF/25V 电解 | 直插 | 1 | V_LED 储能 |
| C6～C9 | 100nF 陶瓷 | 直插 | 4 | U2、U3、U4、U5 去耦 |
| C10～C14 | 10nF 陶瓷 | 直插 | 5 | PWM 输入滤波 |
| J3～J17 | 3pin 2.54mm 排针 | 直插 | 15 | 输入、输出、舵机、电调接口 |
| J18 | 2pin 5.08mm 螺钉端子 | 直插 | 1 | 外部 V_LED 输入 |
| JP1 | 3pin 2.54mm 排针加跳帽 | 直插 | 1 | V_LED 电源选择 |
| TP1～TP6 | 1pin 测试点或排针 | 直插 | 6 | 5V、3V3、GND、V_BEC、EN、BOOT |
| H1～H4 | M3 安装孔 | — | 4 | 固定 |

D1 的 SS34 是贴片封装，和“尽量直插”的要求有一点冲突。可以改用轴向肖特基 1N5819，但压降会略高；如果坚持全直插，优先选 1N5819，并在调试时实测 5V 引脚电压。U5 是成品直插模块，内部有贴片器件，这是为了在 5～9V 输入范围内稳定得到 5V 必须接受的折中。

### PCB 布局与布线

板子目标尺寸 90mm×65mm，2 层、1.6mm 厚、1oz 铜，四角 M3 安装孔。U1 放在板子中央，USB-C 朝上边，天线端下方所有层做铺铜和走线禁布区；WiFi/BLE 固件默认关闭，但硬件仍按射频净空要求处理。

左侧从上到下排列 J_RX1～J_RX5，旁边放 J_SERVO、J_ESC；右侧排列 J_OUT1～J_OUT8，8 只 IRLZ44N 靠近各自输出排针，74HC14 放在 U1 与 MOSFET 之间。电源入口和 U5、F1、F2、D10 放在左上角，远离 PWM 输入和天线。v3 取消 `J_LED_PWR` 与 `JP_LED_SEL`，底边留空并放 `灯电源取电调BEC` 丝印。

底层保留完整 GND 平面，顶层走信号和电源。BEC、V_LED、5V、3.3V 走线宽度不低于 30mil，V_LED 主干不低于 60mil，单路输出不低于 40mil；普通信号 10～15mil。走线优先直线和 45° 折线，避免长距离平行，PWM 输入线远离 MOSFET 漏极和 V_LED 大电流回路。MOSFET 源极和 GND 焊盘打多个过孔到地平面，U5 和电解电容就近放。每个接口旁丝印标清 pin1、信号名和电压，BEC 入口丝印标注“5～9V，确认接收机/舵机耐压”，JP1 旁标注“BEC / EXT”。

DRC 规则按嘉立创常规 2 层板设置：线宽不小于 10mil，间距不小于 8mil，过孔 0.3mm/0.6mm，板框闭合，所有网络连通。布线完成后用网表对比和“点灯法”逐路确认 J_OUT 的 `OUT_x` 只连到对应 MOSFET 漏极，J_RX1/2 的直通信号确实连到 J_SERVO/J_ESC，BEC 与 GND 没有短路。

### 上电默认状态与调试

上电时 8 路输出全部为高阻，74HC14 输入被 10k 上拉，MOSFET 全关。GPIO2、GPIO8、GPIO9 同时被拉高，满足 Strapping 要求；GPIO9 只有在按下 BOOT 时才变低，此时进入下载模式，同时 DIY3 可能被点亮，这是预期现象。

调试按以下顺序进行：

1. 不插 SuperMini，先接 5～9V 限流电源到 J_ESC 的 V_BEC 和 GND，测 5V 测试点和 U5 输出，确认无短路、无过热；此时 3.3V 还没建立，因为 LDO 在 SuperMini 上。
2. 插上 SuperMini，测 3.3V、EN、BOOT 电平，确认能通过 USB-C 识别串口并下载固件。
3. 用舵机测试仪或信号发生器分别给 J_RX1～J_RX5 输入 1000～2000µs、50Hz 的 PWM，示波器或逻辑分析仪看 GPIO0/1/3/4/5 上的波形和脉宽。
4. 不接负载，用万用表通断档逐路确认 J_OUT1～J_OUT8 的 `OUT_x` 对 GND 受控通断；再接 5V LED 灯板，逐路确认亮灭和电流。
5. 接上接收机、电调和舵机，先不装车，确认油门、转向直通正常，再验证灯控逻辑。

烧录动作由用户执行，固件只负责构建和产出烧录命令。

## 软件方案

### 工程结构

固件放在 `firmware/` 下，按 ESP-IDF 标准组件结构组织：

```text
firmware/
├── CMakeLists.txt
├── sdkconfig.defaults
├── partitions.csv
├── main/
│   ├── CMakeLists.txt
│   └── main.c
├── components/
│   ├── common/
│   │   ├── include/common/light_types.h
│   │   └── CMakeLists.txt
│   ├── bsp/
│   │   ├── include/bsp/board_pins.h
│   │   ├── src/board.c
│   │   └── CMakeLists.txt
│   ├── drivers/
│   │   ├── include/drivers/pwm_input.h
│   │   ├── include/drivers/light_output.h
│   │   ├── src/pwm_input.c
│   │   ├── src/light_output.c
│   │   └── CMakeLists.txt
│   ├── services/
│   │   ├── include/services/config_store.h
│   │   ├── src/config_store.c
│   │   └── CMakeLists.txt
│   └── app/
│       ├── include/app/light_logic.h
│       ├── include/app/light_app.h
│       ├── src/light_logic.c
│       ├── src/light_app.c
│       └── CMakeLists.txt
├── tests/native/
│   ├── CMakeLists.txt
│   └── test_light_logic.c
└── tools/
```

依赖方向保持 `app → services → drivers/bsp → ESP-IDF`。`light_logic.c` 只依赖 `common/light_types.h`，不包含任何 ESP-IDF 头文件，可以直接在主机上编译测试。`main.c` 只负责初始化 NVS、板级外设、创建任务和启动调度，不写灯控业务。

### 分层与模块职责

`bsp/board_pins.h` 集中定义所有 GPIO 编号、有效电平、PWM 通道和输出通道映射。`drivers/pwm_input` 负责 GPIO 双边沿中断、脉宽计算、超时判断和快照读取。`drivers/light_output` 负责把 8 路逻辑输出写到 GPIO，所有输出按开漏方式初始化，写入前先置高电平锁存，避免启动毛刺。`services/config_store` 封装 NVS 读写，保存中位值、死区、闪烁频率、倒车判定时间、AUX 映射和失效保护策略。`app/light_logic` 是纯 C 状态机，`app/light_app` 负责 20ms 周期任务、输入快照到状态机的搬运和输出刷新。

### PWM 输入采集

5 路输入都是 50Hz 左右的 RC PWM，脉宽 1000～2000µs，少数接收机支持 500～2500µs。每路 20ms 只有两个边沿，5 路合计约 500 次中断每秒，用 GPIO 双边沿中断加 `esp_timer_get_time()` 记录时间戳就够，不需要占用 RMT 或 MCPWM。

中断服务程序只做三件事：上升沿记录时间戳，下降沿计算脉宽并检查范围，更新该通道的 `width_us`、`last_edge_us` 和序号。中断里不打日志、不分配内存、不调用阻塞 API。每路保存最近几次有效脉宽做中值滤波，滤掉单次毛刺。`light_task` 每 20ms 取一次快照，如果某个通道超过 300ms 没有新边沿，就把该通道标记为无效。

上电后前 1 秒做中位校准：油门和转向都在 1400～1600µs 内时，取平均值作为本次上电的中位值，并写入 NVS；如果上电时油门不在中位，使用 NVS 里的旧值，没有旧值就用 1500µs，同时日志给出警告。这样不同接收机和电调的 1500µs 偏差可以自动吸收。

### 灯控状态机

油门状态分为 `THR_NEUTRAL`、`THR_FORWARD`、`THR_BRAKE`、`THR_REVERSE`。默认死区 60µs，前进记录保持 3000ms，刹车持续 1200ms 后转倒车。状态迁移如下：

| 当前状态 | 油门条件 | 新状态 | 刹车灯 | 倒车灯 | 说明 |
| --- | --- | --- | --- | --- | --- |
| 任意 | `thr > neutral + 60µs` | `THR_FORWARD` | 灭 | 灭 | 记录最近前进时间 |
| `THR_FORWARD` | `thr < neutral - 60µs` | `THR_BRAKE` | 亮 | 灭 | 清除最近前进标记，进入刹车 |
| `THR_NEUTRAL` | `thr < neutral - 60µs`，且最近 3s 内前进过 | `THR_BRAKE` | 亮 | 灭 | 松油门后紧接着低油门，按刹车处理 |
| `THR_NEUTRAL` | `thr < neutral - 60µs`，且最近没有前进 | `THR_REVERSE` | 灭 | 亮 | 静止起步拉低油门，按倒车处理 |
| `THR_BRAKE` | 低油门持续 ≥1200ms | `THR_REVERSE` | 灭 | 亮 | 模拟电调刹车后自动倒车 |
| `THR_BRAKE` | 回到中位 | `THR_NEUTRAL` | 灭 | 灭 | 松开刹车 |
| `THR_REVERSE` | 回到中位 | `THR_NEUTRAL` | 灭 | 灭 | 停止倒车 |
| 任意 | 中位 | `THR_NEUTRAL` | 灭 | 灭 | 前进松油门也回中位 |

这套推断覆盖两种常见电调行为：低油门保持一段时间后自动切倒车，以及刹车回中后再拉低进入倒车。它不能百分之百区分“刹车”和“倒车”，因为两者在接收机端是同一条低脉冲；如果电调支持独立倒车信号或车灯模式，可以把 AUX 通道改成直接读取倒车状态，逻辑里留配置项。

转向灯状态独立于油门状态。转向 PWM 超过中位 ±80µs 时判定左转或右转，对应输出按 1.5Hz 闪烁；回到中位后继续闪 800ms 再熄灭，避免回正瞬间立刻灭灯。左右方向切换时直接切换闪烁侧。双闪优先级高于转向，双闪打开时左右转向灯同步闪烁。

### 转向灯、大灯与 DIY 输出

AUX1～AUX2 按三档开关处理：小于 1300µs 为低档，1300～1700µs 为中档，大于 1700µs 为高档；两档开关只会用到低档和高档。输入变化做 100ms 去抖，避免开关抖动导致模式来回跳。

| 输入 | 低档 | 中档 | 高档 |
| --- | --- | --- | --- |
| AUX1 大灯 | 关 | 自动：前进时亮，松开油门后延时 3s 灭 | 常亮 |
| AUX2 双闪 | 关 | 仅信号丢失时双闪 | 常开双闪 |

AUX3 改为 DIY 按键输入：上电 DIY 全灭，首次稳定电平只作基线不计数；之后按键每反转一次（稳定档位变化，去抖 100ms）切一档：1～5 次依次为模式1～模式5，6 次三盏全灭，第 7 次回到第 1 档循环。默认序列为模式1=DIY1、模式2=DIY2、模式3=DIY3、模式4=DIY1→DIY2→DIY3 每步 1s 交替、模式5=DIY1+2→DIY2+3→DIY3+1 每步 1s 依次；各模式序列保存在 `light_config_t.diy_patterns`（每模式 1～6 步，每步 3-bit 非空组合掩码，多步按 1s 循环、单步常亮），控制台参数页可直接调整并写入 NVS；控制台也可通过 `/api/action diy_mode` 直接选模式。AUX3 信号丢失不计反转，DIY 档位保持。

大灯默认用中档自动模式。前进时大灯亮，回中位后延时 3s 熄灭，倒车和刹车状态保持当前大灯状态。

### 失效保护与启动

任意一路油门或转向信号超过 300ms 无效，进入失效保护：左右转向灯双闪，刹车灯亮，倒车灯灭，大灯保持当前状态，DIY 输出关闭。所有输入恢复有效并稳定 500ms 后退出失效保护，回到正常状态机。AUX 信号丢失不触发整车失效保护：AUX1/AUX2 丢失回落默认档（大灯自动、双闪关）；AUX3 按键丢失不计反转，DIY 档位保持。

上电初始化顺序为：NVS、GPIO 输出锁存置高、GPIO 配置为开漏输出、PWM 输入中断、20ms 任务。初始化完成前所有输出保持关闭。启动自检默认不做灯光跑马灯，避免装车后每次上电都闪一圈；需要时通过 NVS 配置打开。

### 配置与任务

`light_task` 每 20ms 运行一次，优先级 5，栈 4096 字节，用 `vTaskDelayUntil` 保持周期，接入任务看门狗。闪烁相位用 `esp_timer_get_time()` 的毫秒时间计算，不靠循环计数累加，避免任务抖动导致闪烁频率漂移。`pwm_input` 的中断只更新每通道数据，`light_task` 读取快照，两者之间用临界区保护，临界区只做几个 32 位变量的拷贝。

配置项包括：油门和转向中位值、死区、倒车保持时间、转向回正延时、闪烁频率、大灯延时、AUX 档位阈值、失效保护策略。所有配置有默认值，NVS 读取失败或校验不通过时回落到默认值。v1 不引入 WiFi、BLE、OTA 服务器，但分区表仍按规范预留双 OTA 分区和 coredump，后续加 OTA 不需要重新分区。4MB Flash 的分区按 `nvs` 24KB、`otadata` 8KB、`ota_0` 1920KB、`ota_1` 1920KB、`coredump` 64KB 规划，剩余空间留作扩展。

### 测试计划

主机单测只测 `light_logic.c`，用固定时间戳喂输入，断言 8 路输出。至少覆盖以下场景：

| 场景 | 输入 | 期望输出 |
| --- | --- | --- |
| 上电中位 | 油门、转向 1500µs | 全部熄灭 |
| 前进 | 油门 1800µs | 大灯自动亮，刹车、倒车灭 |
| 前进刹车 | 前进后油门 1200µs | 刹车亮，倒车灭 |
| 刹车保持转倒车 | 低油门保持 1200ms | 刹车灭，倒车亮 |
| 刹车回中再倒车 | 前进→低油门→中位→低油门 | 第一次刹车，第二次倒车 |
| 静止倒车 | 中位后直接低油门 | 倒车亮 |
| 左转 | 转向 1200µs | 左转向灯按 1.5Hz 闪 |
| 左转回正 | 转向回 1500µs | 继续闪 800ms 后熄灭 |
| 右转 | 转向 1800µs | 右转向灯按 1.5Hz 闪 |
| 双闪覆盖转向 | AUX2 高档 | 左右同步闪，转向不影响 |
| 信号丢失 | 油门或转向超时 300ms | 双闪加刹车，恢复 500ms 后退出 |
| 大灯模式 | AUX1 低、中、高 | 关、自动、常亮 |
| DIY 场景 | AUX3 低、中、高 | 全关、DIY1、DIY1～DIY3 |

目标板测试用舵机测试仪或信号发生器给 5 路输入，示波器看 GPIO 和栅极波形，万用表测输出导通压降。ESP-IDF 构建使用 `idf.py set-target esp32c3` 和 `idf.py build`，主机测试用 `cmake` 加 `ctest`。烧录由用户完成。

## 嘉立创 EDA CLI 实施计划

### 环境与工程目录

本机已安装嘉立创 EDA 专业版，可执行文件位于 `/Applications/嘉立创EDA(专业版).app/Contents/MacOS/LCEDA-Pro`，`~/.zshrc` 中有 `lceda-pro` 别名。CLI 需要连接正在运行的桌面客户端桥接，浏览器版和在线版不支持会话与桥接；执行前先跑 `--help` 和 `doctor`，确认版本不低于 4.1.70、`connected` 为 `true`。如果 `doctor` 显示未连接，先手动启动桌面客户端并保持半离线模式。

硬件工程和脚本放在 `hardware/`，规划文档和硬件归档文档放在 `docs/`：

```text
hardware/
├── light-control.eprj3/       # 嘉立创 EDA 本地工程
├── scripts/                   # CLI invoke 脚本
├── fabrication/               # Gerber、BOM、坐标、PDF、STEP
└── evidence/                  # 每步 CLI 返回的 JSON 和日志
docs/
├── light-control-plan.md      # 本文档
└── hardware/                  # 引脚表、BOM、DRC 报告、测试记录
```

`.eprj3` 是编辑器双向同步的文件夹工程，不直接手改磁盘文件，也不在编辑器打开时并发写文件。所有设计变更都通过 `invoke` 调用编辑器 API 完成，写完后用 `waitForPersistReady` 和 `waitForAllDocsConsistent` 等屏障，再读取或导出。

### 阶段与产物

| 阶段 | 动作 | 产物 | 验证 |
| --- | --- | --- | --- |
| 环境探测 | 运行 `--help`、`doctor`、`doc --help`、`doc api --search`，确认桥接和 API 可用 | `evidence/00_doctor.json`、API 查询记录 | 顶层 `ok` 为真，`doctor.connected` 为真 |
| 工程创建 | 查询 `DMT_Project` 的创建和打开方法，创建本地 `.eprj3` 工程 | `hardware/light-control-v2.eprj3/` | 工程树能读回，`waitForReady` 完成 |
| 原理图 | 分 4 页绘制：电源与保护、主控与 GPIO、PWM 输入与直通、MOSFET 输出 | `.esch2`、原理图 PDF、网表 | 元件、网络、引脚号与本文档一致，ERC 无错误 |
| PCB | 导入网表，画板框，布局，布线，铺铜，DRC | `.epcb2`、PCB PDF、DRC 报告 | DRC 0 错误，未连通网络 0，网表一致 |
| 制造文件 | 导出 Gerber、钻孔、BOM、坐标、装配图、STEP | `hardware/fabrication/` | 文件非空，Gerber 能在查看器中打开 |
| 下单确认 | 整理板厚、颜色、数量、交期和价格，向用户确认后再下单 | 下单记录 | 用户确认后才提交 |

原理图分页建议：

- 电源与保护页：J_ESC、Q9、D10、F1、F2、U5、D1、D11、C1～C5（v3 已取消 JP1、J_LED_PWR），以及 5V、3V3、V_BEC、V_LED、GND 网络。
- 主控页：U1 两个 1×8 排母、GPIO 引脚表、去耦、测试点、EN/BOOT 网络。
- 输入页：J_RX1～J_RX5、J_SERVO、J_ESC 信号、U4 74HC4050、1k/10nF/100k 输入网络，直通线用粗线和网络标签标清。
- 输出页：U2、U3 74HC14、8 路 R/C、Q1～Q8、D2～D9、J_OUT1～J_OUT8。

网络名统一带功能前缀：`PWM_IN_THR`、`PWM_IN_STEER`、`PWM_IN_AUX1`、`PWM_IN_AUX2`、`PWM_IN_AUX3`、`LED_BRAKE`、`LED_REVERSE`、`LED_TURN_L`、`LED_TURN_R`、`LED_HEADLIGHT`、`LED_DIY1`、`LED_DIY2`、`LED_DIY3`、`V_BEC`、`V_LED`、`5V`、`3V3`、`GND`。直通信号单独命名 `S_STEER_FROM_RX`、`S_STEER_TO_SERVO`、`S_THR_FROM_RX`、`S_THR_TO_ESC`，方便核对。

### API 查询与验证纪律

所有 API 签名以已安装客户端的 `doc api` 和 `--help` 为准，不凭记忆写。进入实现时先查这些关键词：

- 工程：`DMT_Project`、`createProject`、`openProject`、`waitForReady`、`getCurrentProjectInfo`。
- 原理图：`SCH_SourceDocument`、`SCH_SourcePrimitiveComponent`、`SCH_SourcePrimitiveWire`、`SCH_SourcePrimitiveAttribute`、`SCH_SourcePin`、`waitForPersistReady`、`waitForAllDocsConsistent`。
- 器件库与封装：`component`、`library`、`footprint`、`symbol`，确认能否直接调用库器件，以及自定义器件和封装的创建方式。
- PCB：`PCB_`、`PCB_Document`、`PCB_Primitive`、`board`、`track`、`via`、`copper`、`drc`、`netlist`。
- 导出：`gerber`、`bom`、`pick`、`pdf`、`step`、`export`。

文档明确提示 PCB 和 DMT 的 Source 类在 `doc api` 中可能没有可调用签名，属于 alpha 或未公开。因此先在一个临时小工程里做能力探针：放一个电阻、画一段线、放一个过孔、跑一次 DRC、导一次 Gerber，确认每个方法确实存在且返回业务成功。探针通过后再写正式脚本；如果某个 PCB API 不可用，改用 `invoke` 里能查询到的 PCB 扩展 API，或把该步骤拆成更小的可验证操作，不直接伪造 `.eprj3` 文件。

每次 CLI 调用都检查顶层 `ok`。`invoke` 返回 `ok: true` 只代表代码执行了，还要检查 `value` 里的业务结果，例如返回的对象 ID、`value.ok`、数组长度或导出路径。失败时保留完整 JSON 到 `evidence/`，不继续下一步。每批元件控制在 20～25 个，原理图写完后等持久化和画布一致，再跑 ERC、导出网表和 PDF。PCB 完成后先 DRC，再导出 Gerber，最后用独立 Gerber 查看器或 PDF 检查丝印、板框和焊盘。

### 风险与回退

CLI 的 PCB API 是最大不确定项。若 PCB 自动布线接口能力不足，优先用 API 完成板框、器件摆放、关键网络布线和铺铜，再评估是否需要手工补线；不把未经验证的脚本一次性跑完整板。若工程创建或库器件调用受限，使用标准排母、DIP 器件和通用无源器件搭电路，避免依赖自定义库。若客户端桥接在沙箱终端里连不上，改用允许访问桌面客户端的终端环境执行，仍然以 `doctor` 和 `invoke` 的返回值为准。

下单前必须停下来向用户确认 PCB 数量、板厚、颜色、是否 PCBA、收货信息。CLI 如果提供下单接口，只在用户确认后调用；没有下单接口就输出制造文件清单和下单参数，由用户操作。

## 实施顺序与验收

实施顺序建议先固化软件逻辑，再推进 EDA 和硬件，避免板子回来后才改状态机：

1. 确认本文档末尾的默认假设，特别是 BEC 实际电压、接收机/舵机耐压、AUX 用途和单路负载电流。
2. 在 `firmware/` 建立 ESP-IDF 工程，先写 `light_logic.c` 和主机单测，把刹车、倒车、转向、双闪、失效保护跑通。
3. 写 `pwm_input`、`light_output`、`config_store` 和 `light_app`，用 `idf.py set-target esp32c3`、`idf.py build` 验证目标构建。
4. 按 CLI 计划探测 API，创建 `.eprj3` 工程，完成 4 页原理图、ERC、网表和 PDF。
5. 完成 PCB 布局、布线、铺铜、DRC，导出 Gerber、BOM、坐标、PDF 和 STEP。
6. 把引脚表、BOM、DRC 报告、测试记录归档到 `docs/hardware/`。
7. 用户确认制造文件后下单 PCB；板子回来后由用户完成焊接和烧录，按上电顺序做 bring-up。
8. 实车验证油门、刹车、倒车、转向、大灯、双闪、DIY 场景和信号丢失保护，记录问题并回到状态机或硬件修改。

验收标准：

- 硬件：5 路 PWM 输入、8 路 MOSFET 输出、J_RX1/2 到 J_SERVO/J_ESC 直通连通；BEC 5～9V 输入时 5V、3.3V 正常；上电默认 8 路全灭；GPIO2/8/9 上电为高；PCB DRC 0 错误，未连通网络 0；Gerber、BOM、PDF 已导出。
- 软件：主机单测全部通过；ESP-IDF 目标构建成功；5 路 PWM 脉宽可读，超时能触发失效保护；20ms 任务喂看门狗；ISR 内无阻塞和日志。
- 文档：`docs/light-control-plan.md` 与最终引脚、BOM、状态机一致；`docs/hardware/` 有引脚表、BOM、DRC 报告和测试记录。
- 流程：CLI 每一步有返回 JSON 证据；PCB 下单前得到用户确认；烧录由用户执行。

## 默认假设与待确认

以下默认值用于让方案可以直接落地，改动会影响引脚、BOM 或状态机，实施前确认一遍即可：

- BEC 实际输出 5～6V，接收机和舵机支持该电压。如果 BEC 是 7.4V 或 9V，需要确认接收机和舵机耐压，否则加 5V/6V UBEC。
- 5 路 PWM 输入保留 3 路 AUX，用于大灯、双闪和 DIY 场景。如果不需要 AUX，可以释放 GPIO3/4/5 做更多输出。
- 单路灯光负载按 2A 连续、3A 峰值设计；v3 取消外部灯电源后，V_LED 直接取电调 BEC（5～9V，经 F2 3A PPTC），整板灯电流建议 ≤3A。如果负载更大，需要把对应输出改成螺钉端子并重新核算线宽和 MOSFET 散热。
- v1 只做亮灭，不做 PWM 调光、尾灯暗亮和爆闪流水。需要亮度分级时再用 LEDC 驱动 6 路，剩余 2 路保持开关。
- PCB 目标尺寸 90mm×65mm，四角 M3 安装孔，USB-C 朝板边。具体车壳或底盘有安装限制时，在布局前给出尺寸。
- 刹车和倒车按油门时序推断，默认刹车保持 1200ms 转倒车。如果电调是“刹车回中后再拉低才倒车”的模式，逻辑已经兼容；如果电调有独立倒车输出，建议改接 AUX 直接读取。

## 参考

- [嘉立创 EDA 专业版 CLI 文档](https://prodocs.lceda.cn/docs/cli-for-ai.md)
- [ESP32-C3 系列芯片技术规格书](https://www.espressif.com/sites/default/files/documentation/esp32-c3_datasheet_en.pdf)
- [ESP32-C3 硬件设计指南](https://documentation.espressif.com/projects/esp-hardware-design-guidelines/en/latest/esp32c3/schematic-checklist.html)
- [ESP32-C3 SuperMini 引脚参考](https://www.studiopieters.nl/esp32-c3-super-mini-pinout/)
- [ESP32-C3 SuperMini 引脚与启动引脚说明](https://mokxi.com/learn/esp32-c3-supermini-pinout)
- [74HC4050 数据手册](https://www.mouser.com/datasheet/2/916/74HC4050-1541820.pdf)
- [TPS63070 升降压转换器数据手册](https://www.ti.com/lit/ds/symlink/tps63070.pdf)
- 本地规范：[PCB 设计规范](../Rules/PCB设计规范.md)、[ESP32 软硬件设计规范](../Rules/ESP32软硬件设计规范.md)

## 实施结果与偏差说明（2026-12-22）

已按本方案完成固件与硬件实现：

- 固件：`firmware/`（`PROJECT_VER = 0.2.0`），主机单测 20 个用例 / 704 项检查全部通过；`idf.py build`（esp32c3）成功，`light-control.bin` 大小 `0x31570` 字节。
- 硬件：`hardware/light-control-v2.eprj3/` 包含 4 页原理图（`POWER`、`MCU`、`INPUT`、`OUTPUT`）与 2 层 PCB；原理图 ERC 0 错误/0 警告，PCB 最终 DRC `passed`（0 违规、未连通网络 0）；原理图与 PCB 网表一致（58 网络 / 265 引脚）。
- 制造文件：`hardware/fabrication/`（Gerber/钻孔、原理图与 PCB BOM、坐标、PDF、STEP、网表）。
- 文档：`docs/hardware/pinout.md`、`bom.md`、`drc-report.md`、`test-record.md`；CLI 证据在 `hardware/evidence/`。

实施中相对本规划稿的偏差（以最终文件为准）：

- PCB 尺寸由 90mm×65mm 调整为 100mm×75mm：100 个直插器件（35 只轴向电阻、8 只 DO-201AD 等）在 90×65mm 下布局与 8mil 间距布线余量不足；四角 M3 安装孔、USB-C 朝上边、天线端禁布区保持不变。
- D2～D9 用 SB540（DO-201AD，5A/40V）替代 1N5822；F1 用 RXEF110（1.1A）替代 RXEF100；U5 用 SIP4 4pin 排针接口代替 TPS63070 模块封装；D1 保留 SS34（SMA 贴片）。
- U1 使用 `ESP32-C3 SuperMini_TH` 封装提供 2×8 直插焊盘；J1/J2 为原理图/BOM 项（`Convert to PCB: no`），实际焊接在 U1 的焊盘位。
- TP6 EN 因 SuperMini 2×8 排针未引出 EN，标记 No-Connect 作标识预留。
- 直通信号在网表中为同一网络 `S_STEER_FROM_RX` / `S_THR_FROM_RX`，TO 端名称（`S_STEER_TO_SERVO` / `S_THR_TO_ESC`）以原理图文本标注。
- 底层 GND 整板覆铜并保留 10mil GND 走线；电源/输出网络按 30/40/60mil 约束布线，局部焊盘处有 10～20mil 颈缩。

## v2 接口与尺寸调整（2026-12-23）

按实车接线简化接口并压缩板子尺寸，电气拓扑、GPIO 分配和固件保持不变：

- **输出改 2pin**：`J_OUT1～J_OUT8` 由 3pin（OUT / V_LED / GND）改为 2pin `1=V_LED(+)`、`2=OUT_x(-)`，只接 2 线 LED 灯组；每路不再引出板子 GND。MOSFET 低边开关结构不变。
- **取消续流二极管 D2～D9**：按纯 LED 负载设计，去掉 8 只 SB540（DO-201AD）。如以后接继电器/电磁阀等感性负载，需在负载端外加续流二极管或改版加回。
- **输入接口简化**：`J_RX2` 保留 3pin（V_BEC + GND + 油门 PWM，用 3pin 杜邦线接接收机油门通道并给接收机供电）；`J_SERVO`、`J_ESC` 保留 3pin；其余 4 路信号（CH1 转向、AUX1～AUX3）合并为 `J_RX_SIG` 1×4 排针，每路只占 1 个信号引脚，用单根杜邦线从接收机对应通道信号针取 PWM。
- **PCB 尺寸**：由 100mm × 75mm 缩到 **92mm × 66mm**（5,888mm²，面积约 -21%），仍为 2 层、1.6mm、1oz，四角 M3 安装孔；布局上把 24 只输出电阻排成 5×5 阵列放在底部，U2/U3 移到原 D 列位置，电源区集中在上方。
- **排针间距**：输出 2pin 排针按 6.0mm 行距排列（2pin 排针塑胶体 5.08mm，留 0.92mm 间隙）；左侧 3pin 排针中心距 8.0mm（7.62mm 塑胶体，留 0.38mm 间隙），修正 v1 中 275mil（6.99mm）小于 3pin 塑胶体长度的问题。
- **结果**：原理图 ERC 0 错误/0 警告，PCB 89 个器件、1152 段走线、190 个过孔，最终 DRC `passed`（0 违规、未连通 0）；原理图/PCB 网表 58 网络 / 233 引脚完全一致。制造文件已重新导出到 `hardware/fabrication/`，证据在 `hardware/evidence_v2/`。4 层板评估结论为暂不需要：底板全是 50Hz PWM 与开关量低速信号，2 层已满足，且尺寸瓶颈是直插器件与排针而不是布线层数。

## v3 贴片改版（2026-12-27；2026-12-28 取消外接灯电源 + 紧凑布局 50×44）

目标：把 PCB 从 v2 的 92×66mm 直插版压到 **50×50mm 以内**，保持 8 路输出、接口定义、GPIO 分配和固件不变；按用户确认的“手焊版路线 B”执行（阻容 0805、MOS SOT-23、逻辑 SOIC、TVS SMB，不使用 0402/QFN/TSSOP）。2026-12-28 取消外接灯电源后，进一步把全部 84 个器件重新紧凑布局，板框压到 **50×44mm**。

- **器件贴片化**：35 只电阻改 0805（10k/100R/100k/1k，±1%）；Q1～Q8 由 IRLZ44N TO-220 改 AO3400A SOT-23（1=G 2=S 3=D，单路 1~2A）；Q9 由 IRF9540N TO-220 改 AO4407A SOP-8（1/2/3=S 4=G 5/6/7/8=D）；U2/U3 改 74HC14D SOIC-14，U4 改 CD74HC4050M SOIC-16；D10/D11 改 P6SMB9.1A / SMBJ15A SMB，D12 改 BZX84C12 SOT-23（1=A 2=NC 3=K），F1/F2 改 1812L110/33MR / 2920L300/24GR 贴片 PPTC；C1 改 220µF/16V 贴片电解（原 470µF）、C2～C4 改 100µF/10V 1210 MLCC、C5 改 100µF/25V 贴片电解、C6～C14 改 0805 MLCC。
- **连接器与结构**：8 个 `J_OUT` 2pin 2.54 改到左边缘横排（行距 160mil，总长约 43mm）；`J_ESC/J_RX2/J_SERVO` 3pin 与 `J_RX_SIG` 4pin 竖排在右边缘；**取消 `J_LED_PWR` 与 `JP_LED_SEL`**（2026-12-28），LED 电源直接取电调 BEC；测试点由 6 个直插改为 TP1～TP3 三个 5017 贴片（5V/3V3/GND）；安装孔由 4×M3 改为 **2×M2.5 NPTH**（2.7mm 孔/4.0mm 焊盘，左下/右上对角）。板框 1968×1732mil（50×44mm），仍为 2 层、1.6mm、1oz。
- **布局**：左→右依次为 J_OUT、Q1～Q8、栅极电阻/下拉、U2/U3、U1、右侧列（Q9/C9/C2～C4/D1/TP1～TP3）；U1 通过 2×8 排母架高，U4、5 组输入 RC、C8、R1～R5 等低矮贴片件放在 U1 模块下方（避开 U1 焊盘与天线禁布区 x 1009～1509 / y 330～540mil）；底部中间放 C1/C5、左下放 F2/D11（R8 在 D11 上方）、顶部中间放 F1/U5、左上放 D10/D12/R6/R7；C1/C5 正极 pin1 上方加 `+` 丝印。
- **2026-12-28 取消外接灯电源**：按用户要求删除 `J_LED_PWR`（外接 5～12V 端子）与 `JP_LED_SEL`（BEC/外接跳线），`F2` 输入由 `V_LED_RAW` 改接 `V_BEC`，LED 直接由电调 BEC 供电；删除 `V_LED_RAW`、`V_LED_EXT` 两个网络；`V_BEC`/`V_BEC_RAW` 主干加宽到 60mil。随后为消除底部空白，将全部 84 器件重新布局并重布线：PCB 84 个器件、239 焊盘、1270 段走线、139 个过孔（12/24mil）；网表 56 网络 / 231 引脚；中文丝印 53 条重新排布。
- **结果**：原理图 4 页 ERC 0 错误/0 警告；PCB 84 个器件、239 焊盘、1270 段走线（顶层 849 / 底层 421）、139 个过孔（12/24mil），底层整板 GND 覆铜，最终 DRC `passed`（0 违规、0 未连通）；原理图/PCB 网表 56 网络 / 231 引脚逐引脚一致；天线禁布区无铜进入；丝印与焊盘/过孔/位号/文字/出板重叠 0。制造文件已重新导出到 `hardware/fabrication/`，证据在 `hardware/evidence_v3/`，工程为 `hardware/light-control-v3.eprj3/`（v2 保留在 `hardware/light-control-v2.eprj3/`）。
- **与 v2 的偏差/取舍**：C1 由 470µF 降到 220µF（贴片 6.3mm 体积限制）；测试点 6→3；安装孔 4×M3→2×M2.5；外部灯电源端子/跳线取消（LED 改吃电调 BEC）；单路 1~2A 下 AO3400A 用 SOT-23（漏极铺铜散热），如需 2~3A 连续可换 SO-8。选料时 AO4407A/C3019374、RYHV16V470UF6*7、CC1210X5R10V107MN 会触发 `ATTRMATCHCODE` 警告，已换为 AO4407A_C3011194、RVT220UF16V67RV0015、C1210X5R107M100NT。
- **经验**：删除并重建原理图页后需同步 PCB 的 `Channel ID`（否则 DRC 报 `Import Changes | Netlist Error`）；导出 PDF 卡死时重启客户端单独导出。详见 `.agents/EXPERIENCE.md`。

## 2026-12-30 U5 电源模块改为 LM2596T 降压模块

- **背景**：电调 BEC 默认 >7.4V；U5 原为外置 TPS63070 升降压模块接口（4P 2.54 排针，不集成在 PCB 上）。
- **改动**：POWER 页 U5 的 `Value` 由 `TPS63070_5V_1A_MODULE` 改为 `LM2596T_5V_BUCK_MODULE`，POWER 页说明文字改为 LM2596T 引脚与 5.0V 调压要求；PCB 仅同步 U5 的 `Value` 属性，封装、布局、走线、网络均不变。
- **接线/参数**：`U5-1=IN+(V_BEC_LOGIC)`、`U5-2=IN-(GND)`、`U5-3=OUT+(5V_U5)`、`U5-4=OUT-(GND)`，经 4 根杜邦线接外置模块；LM2596T 输出 5V 需输入 ≥6.5V，BEC >7.4V 满足；输入上限受 D10 9.1V TVS 限制（建议 ≤9V）；可调款模块接入前必须先调到 5.0V 并复测。
- **复验**：4 页 ERC 0 错误/0 警告；PCB DRC `passed`（0 违规）；网表 56 网络 / 231 引脚逐引脚差异 0；重新导出 BOM、网表、原理图 PDF（2026-12-30）与 PCB 制造文件/PDF。

## 2026-12-30 U5 改为板载 LM2596T-5.0 电路（去掉排针，目标全部器件在同一块板）

- **用户确认**：板上集成 LM2596T 电路（不用成品模块）、允许板框适当加大、选固定 5V 版本 LM2596T-5.0。
- **原理图**：删除 POWER 页旧 U5 SIP4 排针及 4 条 wire/net label；新增 U5=LM2596T-5.0/NOPB（TI，C9714，TO-220-5，1=VIN→V_BEC_LOGIC、2=OUTPUT→U5_SW、3=GND、4=FB→5V_U5、5=ON/OFF→GND）、L1=AGA1040330MTB 33µH/5.5A（U5_SW→5V_U5）、D13=SS56（K=U5_SW、A=GND）、C15=100nF 输入去耦、C16=220µF/16V 输入、C17=220µF/16V 输出；原 C9/C2/C3/C4 保持不变。迁移脚本 `14_onboard_lm2596_sch.js`，生成器 `gen_schematic_js.py` 同步更新。
- **PCB**：`importChanges` 同步后清除旧走线/过孔/铺铜/板框/孔/禁布区，板框由 1968×1732 加高到 **1968×2205mil（50×56mm）**；原 84 器件位置不变，顶部新增电源区 C16(204,2000)、C15(204,1775)、U5(513.2,1963)、D13(869.5,1963,270°)、L1(1230.5,1963)、C17(1687.5,1860)；安装孔改 (108,93)/(1860,2112)；自动布线后 1458 段走线（顶层 976/底层 482）、147 过孔；新增 U5_SW 归入 POWER_30；GND 铺铜区域更新到 y 20～2185；脚本 `15_pcb_onboard_layout.js`、更新 `06a_start_route.js`/`07_pour_drc.js`/`08b_geometry_check.js`/`11_silkscreen.js`/`11b_silkscreen_check.js`。
- **天线禁布区**：V_BEC 60mil 主干经禁布区右下角外侧，原外扩矩形近似检查会误报；`08b_geometry_check.js` 改为线段到矩形精确距离校验（铜边距 8.39mil > 0，实际无铜进入）。
- **复验**：4 页 ERC 0/0；PCB DRC `passed` 0 违规 0 未连通；网表 **57 网络 / 242 引脚 / 89 器件** 逐引脚差异 0；**89 器件 / 250 焊盘 / 1458 走线 / 147 过孔**；丝印 55 条，重叠 0；制造文件全部重导（Gerber、BOM、坐标、STEP、网表、原理图/PCB PDF），PDF 导出卡死时重启客户端重导成功。

## 2026-12-31 U5 改为直排 5 脚 TO-220-5L（LM2596T-5.0 / HTC C126046）

- **用户要求**：LM2596 引脚不要错开，直接一排即可。
- **换型**：U5 由 TI C9714（`TO-220-5_L10.5-W15.5-P1.70-TL`，5 个焊盘左右错位两列）换为 **HTC C126046 LM2596T-5.0**（`TO-220-5L_L10.2-W4.5-P1.71-L`，5 个焊盘在 y=1963 一字排开，1=VIN 2=OUTPUT 3=GND 4=FB 5=ON/OFF）；符号引脚坐标与旧版一致，原理图原位替换 U5（`16_u5_inline_sch.js`），ERC 0。
- **PCB 重排**：`importChanges` 更新封装后清空旧走线/过孔/铺铜/板框并重排顶部电源区：`U5`(616.7,1963)、`D13`(933.5,1963,270°)、`L1`(1294,1963)、`C17`(1751,1860)，`C16/C15` 不动；重布线 **1426 段（顶层 963 / 底层 463）、150 过孔**；自动布线把 `S_STEER_FROM_RX` 过孔放在禁布区角点，沿连接线微调 6mil 后禁布区 0 命中、最小铜边距 8.57mil。
- **丝印**：`U5`(550,1800)、`C17`(1510,1690)、`C17 +`(1640,2002) 跟随新位置；板名 x+16、`J_RX2 2电源` x+12、`C1 +` y+14 避让新过孔；55 条字符串重叠 0。
- **复验**：4 页 ERC 0/0；PCB DRC `passed` 0 违规 0 未连通；网表 57 网络 / 242 引脚 / 89 器件差异 0；89 器件 / 250 焊盘 / 1426 走线 / 150 过孔；制造文件与原理图 PDF（2026-12-31）重导；`bom.html`、`purchase-list.html`、`bom.md`、`pinout.md`、`drc-report.md` 同步更新。

## 2026-12-31 L1/D13 改直插（47µH 工字电感 + SB560 DO-201AD）

- **用户要求**：L1 用 47µH 直插；D13 用 SB560 直插。
- **选型**：L1 = **SL1010T-470K-N**（Chilisin 奇力新，47µH ±10%，额定 2.3A，φ11.5mm 直插工字电感，`IND-TH_BD11.5-P5.00-D0.8`，C280652）；D13 = **SB560**（SMC 桑德斯，5A/60V，Vf 590mV@5A，直插 DO-201AD，`DO-201AD_BD5.3-L8.4-P12.50-D1.4-RD`，C139684，1=K 2=A）。候选 XR3726T470MVL5 触发 `ATTRMATCHCODE`，已换 SL1010T-470K-N（ERC 0）。
- **原理图**：原位替换 L1/D13 符号（引脚坐标一致，保留 wire/net label）；POWER 页 y=125 说明文字更新为“L1=47uH 直插，D13=SB560 直插”。脚本 `17_l1_d13_tht_sch.js`；生成器 `gen_schematic_js.py` 同步。
- **PCB 重排**：板框加高到 **50×60mm（1968×2362mil）**；顶部电源区重排为 `C16`(204,2022)、`C15`(204,1775)、`U5`(613.8,2022)、`D13`(966.7,2022,270°，直插竖放)、`L1`(1336.3,2022)、`C17`(1762.7,2022)；安装孔 (108,93)/(1860,2269)；重布线 **1415 段（顶层 916 / 底层 499）、146 过孔**；DRC passed；禁布区 0 命中，最小铜边距 8.46mil。
- **丝印**：`U5`(535,1865)、`D13`(858,1720)、`C17`(1595,1848)、`C16`(270,2170)、`C16 +`(88,2168)、`C17 +`(1650,2168)；`J_SERVO 1转向/3地线` x 1700、`J_RX_SIG 3双闪` y 164.75 避让新过孔；55 条重叠 0。
- **复验**：4 页 ERC 0/0；PCB DRC `passed` 0 违规 0 未连通；网表 57/242/89 差异 0；89 器件 / 250 焊盘 / 1415 走线 / 146 过孔；制造文件、原理图/PCB PDF、BOM HTML、采购清单等全部重导并同步。
