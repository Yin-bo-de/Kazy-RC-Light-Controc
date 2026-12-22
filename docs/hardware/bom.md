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
| D2～D9 | 8 | SB540 | C268686 | DO-201AD_BD5.3-L8.4-P12.50-D1.4-RD | 代 1N5822（5A/40V 轴向肖特基续流二极管） |
| D10 | 1 | P6KE9.1A R0G | C2446584 | DO-15_BD3.1-L6.7-P10.70-D0.9-RD | BEC 输入 TVS |
| D11 | 1 | P6KE15A | C133732 | DO-15_BD3.1-L6.7-P10.70-D0.9-RD | V_LED 输入 TVS |
| D12 | 1 | BZX55C12 | C2521 | DO-35_BD2.0-L4.0-P8.00-D0.5-FD | Q9 栅源 12V 钳位 |
| F1 | 1 | RXEF110 | C3760872 | FUSE-TH_L12.8-W3.0-P5.80-D1.2-S2.20 | 代 RXEF100（1.1A PPTC，逻辑支路） |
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
| J_ESC, J_SERVO, J_RX1～J_RX5, J_OUT1～J_OUT8 | 15 | 黄色排针A_HEADER3（1×3 2.54mm） | C9900019266 | HDR-TH_3P-P2.54-V-M-1 | 输入/输出/舵机/电调接口 |
| JP_LED_SEL | 1 | 黄色排针A_HEADER3（1×3 2.54mm） | C9900019266 | HDR-TH_3P-P2.54-V-M-1 | V_LED 电源选择跳线（另配跳帽） |
| J_LED_PWR | 1 | KF2EDGK-5.08-2P | C9900089420 | CONN-TH_2P-P5.08_DB2EVC-5.08-2P-BK | 外部 V_LED 螺钉端子 |
| TP1～TP6 | 6 | 5010_C2906765（测试点） | C2906765 | TESTPOINT-TH_BD3.2 | 5V/3V3/GND/V_BEC/BOOT/EN |
| H1～H4 | 4 | M3 安装孔（NPTH） | — | 板内 4 个 3.2mm 非金属化孔（焊盘 5.6mm） | 仅 PCB 机械孔，不进 BOM |

合计：原理图元件 102 个（含 J1/J2），PCB 贴装/焊接器件 100 个 + 4 个 M3 安装孔。

## 与方案器件清单的差异

| 方案 | 实际 | 原因 |
| --- | --- | --- |
| U5 TPS63070 模块封装 | SIP4 4P 2.54 排针，Value 标 `TPS63070_5V_1A_MODULE` | 系统库无 TPS63070 直插模块，用标准 4pin 排针接口代替 |
| D2～D9 1N5822 DO-201AD | SB540 DO-201AD（5A/40V） | 系统库无 1N5822 轴向封装，选同规格轴向肖特基 |
| F1 RXEF100 | RXEF110（1.1A） | 系统库无 RXEF100，选最接近的 1.1A 直插 PPTC |
| U1 + J1/J2 | U1 使用 TH 模块封装，J1/J2 仅原理图/BOM | 避免排母与模块焊盘重叠；实际 J1/J2 焊在 U1 的 2×8 焊盘位 |
| TP6 EN | No-Connect 标识预留 | SuperMini 2×8 排针未引出 EN，无法从底板连接 |
| 直通网络 `S_*_FROM_RX` / `S_*_TO_*` | 每路直通为同一网络，另加文本别名标注 TO 端 | 同一根铜线只能有一个网络名，避免网络名冲突 |
