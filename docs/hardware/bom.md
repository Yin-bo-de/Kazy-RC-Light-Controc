# 元器件清单（BOM）

数据来源：`hardware/fabrication/light-control-bom.csv`（原理图完整 BOM，UTF-16LE）与 `hardware/fabrication/light-control-pcb-bom.csv`（PCB 贴装 BOM）。  
J1/J2 在原理图中标记 `Convert to PCB: no`，只进入原理图 BOM；实际焊接时 J1/J2 焊在 U1 的 2×8 通孔焊盘上，U1 为插拔模块。

| 位号 | 数量 | 型号/参数 | 立创编号 | 封装 | 说明/替代 |
| --- | --- | --- | --- | --- | --- |
| U1 | 1 | ESP32-C3 SuperMini_TH | C9900278769 | COMM-TH_ESP32-C3-SUPERMINI_TH | 主控模块，2×8 通孔焊盘 |
| J1, J2 | 2 | 排母HDR1X8-2.54 | C9900015386 | HDR-TH_8P-P2.54-V-F | 1×8 排母，仅原理图/BOM，焊在 U1 焊盘位 |
| U2, U3 | 2 | 74HC14N | C5243 | DIP-14_L19.4-W6.4-P2.54-LS7.6-BL | NXP，8 路反相预驱（12 反相器用 8 个） |
| U4 | 1 | CD74HC4050E | C354050 | PDIP-16_L19.3-W6.4-P2.54-LS7.94-BL | TI，5 路 PWM 电平转换 |
| U5 | 1 | SIP4（4P 2.54 排针） | C9900010184 | HDR-TH_4P-P2.54-V-M-3 | 代 TPS63070 5V 升降压模块接口：1=VIN 2=GND 3=VOUT 4=GND |
| Q1～Q8 | 8 | IRLZ44NPBF | C38774 | TO-220-3_L10.0-W4.5-P2.54-T | 逻辑电平 N-MOS 低边开关 |
| Q9 | 1 | IRF9540NPBF | C2575 | TO-220-3_L10.0-W4.5-P2.54-L | P-MOS BEC 防反接 |
| D1 | 1 | SS34 | C9900023345 | SMA_L4.3-W2.6-LS5.0-RD | 5V 防倒灌，唯一贴片器件 |
| D10 | 1 | P6KE9.1A R0G | C2446584 | DO-15_BD3.1-L6.7-P10.70-D0.9-RD | BEC 输入 TVS |
| D11 | 1 | P6KE15A | C133732 | DO-15_BD3.1-L6.7-P10.70-D0.9-RD | V_LED 输入 TVS |
| D12 | 1 | BZX55C12 | C2521 | DO-35_BD2.0-L4.0-P8.00-D0.5-FD | Q9 栅源 12V 钳位 |
| F1 | 1 | RXEF110 | C3760872 | FUSE-TH_L12.8-W3.0-P5.80-D1.2-S2.20 | 1.1A PPTC，逻辑支路 |
| F2 | 1 | RXEF300 | C14397 | FUSE-TH_L24.0-W3.0-P10.40-D1.2-S3.0 | 3A PPTC，灯光支路 |
| R1～R8, R35 | 9 | RD1/4W10KJT/BA1（10kΩ） | C433778 | RES-TH_BD2.4-L6.3-P10.30-D0.6 | 输出 GPIO 上拉 + Q9 栅极电阻 |
| R9～R16 | 8 | RD 1/4W 100R J T/B A1（100Ω） | C433780 | RES-TH_BD2.4-L6.3-P10.30-D0.6 | MOSFET 栅极电阻 |
| R17～R24, R30～R34 | 13 | CR1/4W-100K±5%-RT52（100kΩ） | C2894520 | RES-TH_BD2.7-L6.2-P10.20-D0.4 | 栅源下拉 + PWM 输入下拉 |
| R25～R29 | 5 | RD1/4W1KJT/BA1（1kΩ） | C433779 | RES-TH_BD2.4-L6.3-P10.30-D0.6 | PWM 输入串联电阻 |
| C1 | 1 | 470UF16VE130GF（470µF/16V） | C46867064 | CAP-TH_BD6.3-P2.50-D0.5-FD | BEC 入口储能 |
| C2～C4 | 3 | KNE2100UF10V149EC0013（100µF/10V） | C2944313 | CAP-TH_BD5.0-P2.00-D0.6-FD | 5V_U5 / 5V / 3V3 储能 |
| C5 | 1 | 100UF25VE110GF（100µF/25V） | C46867074 | CAP-TH_BD6.3-P2.50-D0.6-FD-1 | V_LED 储能 |
| C6～C9 | 4 | CL0805X7R50V104KS（100nF 50V 直插） | C53084581 | CAP-TH_L4.9-W3.7-P5.08-D0.5 | U2/U3/U4/U5 去耦 |
| C10～C14 | 5 | CL0805X7R50V103KS（10nF 50V 直插） | C53084628 | CAP-TH_L4.9-W3.7-P5.08-D0.5 | PWM 输入滤波 |
| J_ESC, J_SERVO, J_RX2 | 3 | 黄色排针A_HEADER3（1×3 2.54mm） | C9900019266 | HDR-TH_3P-P2.54-V-M-1 | 电调、舵机、接收机供电+油门 3pin |
| J_RX_SIG | 1 | SIP4（1×4 2.54 排针） | C9900010184 | HDR-TH_4P-P2.54-V-M-3 | 接收机信号输入：CH1 / AUX1 / AUX2 / AUX3（仅信号） |
| J_OUT1～J_OUT8 | 8 | HEAD2（1×2 2.54mm 排针） | C9900010030 | HDR-TH_2P-P2.54-V-M | 2 线 LED 输出：1=V_LED(+)，2=OUT_x(-) |
| JP_LED_SEL | 1 | 黄色排针A_HEADER3（1×3 2.54mm） | C9900019266 | HDR-TH_3P-P2.54-V-M-1 | V_LED 电源选择跳线（另配跳帽） |
| J_LED_PWR | 1 | KF2EDGK-5.08-2P | C9900089420 | CONN-TH_2P-P5.08_DB2EVC-5.08-2P-BK | 外部 V_LED 螺钉端子 |
| TP1～TP6 | 6 | 5010_C2906765（测试点） | C2906765 | TESTPOINT-TH_BD3.2 | 5V/3V3/GND/V_BEC/BOOT/EN |
| H1～H4 | 4 | M3 安装孔（NPTH） | — | 板内 4 个 3.2mm 非金属化孔（焊盘 5.6mm） | 仅 PCB 机械孔，不进 BOM |

合计：原理图元件 91 个（含 J1/J2），PCB 焊接器件 89 个 + 4 个 M3 安装孔。

## 与 v1 的差异

| 项 | v1 | v2 | 原因 |
| --- | --- | --- | --- |
| 输出接口 | 8× 3pin（OUT / V_LED / GND） | 8× 2pin（V_LED / OUT_x） | 只接 2 线 LED 灯组，省掉每路 GND 针；连接器从 7.62mm 缩短到 5.08mm |
| 输入接口 | 5× 3pin 接收机 + J_SERVO + J_ESC | J_RX2 3pin（接收机供电+油门）+ J_RX_SIG 1×4（CH1/AUX1~3 信号）+ J_SERVO 3pin + J_ESC 3pin | 只有电调、舵机和接收机供电需要 3pin，其余 PWM 输入每路只留 1 个信号针 |
| 续流二极管 | D2～D9（8× SB540，DO-201AD） | 取消 | 纯 2 线 LED 负载不需要；如接感性负载需外加或改版加回 |
| 板尺寸 | 100mm × 75mm | 92mm × 66mm | 取消 D 列和缩短连接器后重排 |
| 器件数 | 100（PCB） | 89（PCB） | 连接器与二极管变化 |
| 主控、电源、驱动逻辑 | 不变 | 不变 | GPIO 分配和固件无需改动 |
