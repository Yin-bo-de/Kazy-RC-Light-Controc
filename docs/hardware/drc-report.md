# 原理图 ERC 与 PCB DRC 报告（v3，50×60 板上 LM2596T 直插版）

工具：嘉立创 EDA 专业版 4.1.128（半离线 `.eprj3` 文件夹工程，`lceda-pro` CLI + `invoke` 扩展 API）。  
工程：`hardware/light-control-v3.eprj3/light-control-v3.eprj3`（权威副本）。  
原始证据：`hardware/evidence_v3/`（`03_verify_schematic.json`、`07_pour_drc.json`、`08_verify_pcb.json`、`08b_geometry_check.json`、`10_workspace_verify.json`、`netlist_compare.json`、`09_pcb_export.json`、`09b_pcb_pdf.json`、`11_silkscreen_*.json`、`11b_silkscreen_check.json`、`11_silkscreen_preview.png`）。

## 原理图 ERC

| 页 | 图页名 | ERC 结果 |
| --- | --- | --- |
| 1 | `POWER` | 0 错误 / 0 警告 |
| 2 | `MCU` | 0 错误 / 0 警告 |
| 3 | `INPUT` | 0 错误 / 0 警告 |
| 4 | `OUTPUT` | 0 错误 / 0 警告 |

- 全部网络均至少连接 2 个引脚；未使用引脚（D12 pin2、U3 未用输出、U4 未用通道与 NC）均设置 No-Connect。
- 网表核对：Protel2 网表 **57 个网络、242 个引脚、89 个器件**（2026-12-30 去掉 U5 外置排针，新增 U5/L1/D13/C15/C16/C17 与 `U5_SW` 网络；2026-12-31 U5 换直排 5 脚、L1 换 47µH 直插工字电感、D13 换 SB560 直插 DO-201AD，网络与引脚数不变）；原理图网表与 PCB 网表逐网络逐引脚比对，差异 0（`evidence_v3/netlist_compare.json`）。
- 原 2026-12-28 版为 56 网络 / 231 引脚 / 84 器件；2026-12-30 板载 LM2596T 改版后网络与引脚数增加，原 `V_LED_RAW`/`V_LED_EXT` 仍保持取消状态。
- 原理图 PDF：`hardware/fabrication/schematic_pdf/SCH_light-control-sch_2026-12-31.pdf`（原始打包 `hardware/fabrication/light-control-schematic.zip`）。POWER 页为板载 LM2596T-5.0 固定 5V 降压电路：U5（HTC C126046，TO-220-5L **直排 5 脚**，1=VIN 2=OUTPUT 3=GND 4=FB 5=ON/OFF→GND）、L1（SL1010T-470K-N，47µH 直插工字电感）、D13（SB560 直插 DO-201AD 续流）、C15（100nF 输入去耦）、C16（220µF/16V 输入）、C17（220µF/16V 输出）。
- 选料备注：Q9（AO4407A_C3011194）、C1/C16/C17（RVT220UF16V67RV0015）、C2～C4（C1210X5R107M100NT）等曾替换会触发 `ATTRMATCHCODE` 警告的原选料；本次 47µH 候选 XR3726T470MVL5（C22447245）同样触发 `ATTRMATCHCODE`，已换为无警告的 SL1010T-470K-N（C280652）；换型后四页 ERC 均为空。

## PCB 设计规则与结果

- 板框：**50mm × 60mm（1968 × 2362 mil，3000 mm²）**，2 层，1.6mm，1oz；2026-12-30 为板载 LM2596T 加高到 56mm，2026-12-31 为 L1/D13 直插再加高 4mm 到 60mm，原 84 个器件位置不变。
- 安装孔：2×M2.5 NPTH（孔 2.7mm / 焊盘 4.0mm），对角位于 (108,93)mil 与 (1860,2269)mil；不进 BOM。
- 器件：**89 个**（原 84 个：U1～U5、Q1～Q9、D1/D10/D11/D12、F1/F2、R1～R35、C1～C14、J_OUT1～8、J_ESC/J_RX2/J_SERVO、J_RX_SIG、TP1～TP3；新增 L1、D13、C15、C16、C17；U5 由 SIP4 排针原位替换为 LM2596T-5.0 直排 5 脚 TO-220-5L，L1 为 47µH 直插工字电感，D13 为 SB560 直插），焊盘 250 个。
- 布局（详见 `docs/hardware/pinout.md`）：原紧凑布局保留；顶部电源区（y 1732～2362mil）一排器件：`C16`(204,2022，220µF 输入)、`C15`(204,1775，100nF 输入去耦)、`U5`(613.8,2022，直排 5 脚沿水平方向 x 479～748mil)、`D13`(966.7,2022,270°，SB560 直插竖放，K 上 A 下)、`L1`(1336.3,2022，47µH 直插工字电感)、`C17`(1762.7,2022，220µF 输出)；U1 仍在中心 (1259,1030)，U1 下方继续放置 U4、5 组输入 RC、C8、R1～R5；`F2`/`D11` 左下、`C1`/`C5` 底部中间、`D10`/`D12`/`R6`/`R7` 左上、`Q9`/`R35`/`C9`/`C2～C4`/`D1`/`TP1～TP3` 右侧列。
- 天线端禁布区：`ANT_KEEPOUT`（U1 下方 x 1009～1509mil、y 330～540mil，500×210mil = 12.7×5.3mm）不变；按线路/过孔/焊盘与矩形的精确几何距离校验无铜进入，最小铜边距 **8.46mil**（`08b_geometry_check.json`）。
- 底层 GND 覆铜：`GND_PLANE`（内缩 20mil，覆盖 y 20～2342mil，实心填充，已重建）；另有 314 段 10mil GND 走线。
- 布线：自动布线作业模型，规则 `clearance/padClearance=8mil`、`edge=20mil`、`holeToHole=10mil`、`width=10mil`、`via d=24mil/h=12mil`；`V_BEC`、`V_BEC_RAW` 与 `V_LED` 同为 60mil 主干，`U5_SW` 与 `V_BEC_LOGIC`/`5V_U5` 为 30mil。
- 走线宽度（`08_verify_pcb.json`）：
  - `V_LED`：60mil（27 段）；30mil（7 段）
  - `V_BEC`：60mil（53 段）；30mil（16 段）；10mil（19 段，焊盘/分支颈缩）
  - `V_BEC_RAW`：60mil（10 段）；10mil（10 段，Q9 焊盘颈缩）
  - `V_BEC_LOGIC`：30mil（18 段）；`U5_SW`：30mil（11 段）；`5V_U5`：30mil（26 段）；`5V`：30mil（18 段）+15mil（4 段）+10mil（1 段）
  - 输出 `OUT_BRAKE`～`OUT_DIY3`：40mil（每路 2 段，共 16 段）；20mil（每路 2 段，共 16 段，焊盘入口颈缩）
  - 电源 30mil：`3V3` 100 段，另有 15mil 31 段、10mil 9 段（去耦/焊盘分支颈缩）
  - 普通信号：10mil；GND 走线 10mil（314 段）+ 底层整板覆铜
- 过孔：146 个，全部 12/24mil（0.3mm/0.6mm）。
- 布线段数：1415 段（顶层 916 / 底层 499）。
- 铜箔边界：所有走线/过孔位于板内（走线包围盒 x 94.5～1900mil、y 48.1～2290.2mil）。
- **最终 DRC：`state=passed`，`totalCount=0`，`failedItems=0`，未连通网络 0。**（`07_pour_drc.json`、`08_verify_pcb.json`、`10_workspace_verify.json` 一致）
- 2026-12-31 直插版复验：4 页 ERC 仍为空；PCB DRC `state=passed, total=0, failedItems=0`；网表 57 网络 / 242 引脚逐引脚差异 0；89 器件 / 250 焊盘 / 1415 走线 / 146 过孔。
- 说明：重建 POWER 页后 PCB 的 `Channel ID` 与原理图不一致，曾导致 PCB DRC 报 1 条 `Import Changes | Netlist Error`（网表逐引脚实际一致）；现保持 `Channel ID` 一致。L1/D13 换型通过 `pcb_Document.importChanges` 同步封装，随后清空旧走线重布、重建铺铜，DRC 无违规；自动布线把 `S_STEER_FROM_RX` 等过孔放得离禁布区较近，按精确几何校验最小铜边距仍为 8.46mil。

## 丝印与复验（2026-12-31 直插版）

- 顶层丝印共 **55 条**中文/符号字符串（黑体，字号 18～28mil、线宽 2～4mil），内容见 `docs/hardware/pinout.md` 与 `hardware/evidence_v3/11_silkscreen_preview.png`；脚本 `hardware/scripts/v3/11_silkscreen.js`。
- 2026-12-31 直插版调整：
  - 位号：`U5`(535,1865)、`D13`(858,1720)、`L1`(1195,1715)、`C15`(60,1765)、`C16`(270,2170)、`C17`(1595,1848)；正极 `+`：C16(88,2168)、C17(1650,2168)。
  - 新布线过孔避让：`J_SERVO 1转向` 与 `3地线` x 1712→1700、`J_RX_SIG 3双闪` y 175.75→164.75；2026-12-31 早前避让保留（板名 x 646、`J_RX2 2电源` x 1854、`C1 +` y 317）。
  - 原 55 条标注数量不变，其余内容不变。
- 丝印复验：文本与焊盘/过孔/位号/其他文字重叠 0、出板 0（`11b_silkscreen_check.json`、`11_silkscreen_checks.json`，55 条字符串）。
- 丝印改动后复验：4 页 ERC 仍为空（0 错误 / 0 警告）；PCB DRC `state=passed, total=0, failedItems=0`，89 器件 / 250 焊盘 / 1415 走线 / 146 过孔；网表与原理图一致（57 网络 / 242 引脚）。
- 制造文件已同步重导：`light-control-gerber.zip`、`light-control-pcb.pdf`、BOM、坐标、STEP、网表、原理图 PDF 全部更新为 50×60 板上 LM2596T 直插版。

## 制造文件（`hardware/fabrication/`）

| 文件 | 说明 | 大小 |
| --- | --- | --- |
| `light-control-gerber.zip` | Gerber（顶层/底层铜、丝印、阻焊、钢网、板框、文档层、钻孔图）+ PTH/NPTH/Via 钻孔 + 飞针测试文件（含中文丝印轮廓） | 196 KB |
| `light-control-bom.csv` | 原理图完整 BOM（含 J1/J2，91 个器件），UTF-16LE | 5.3 KB |
| `light-control-pcb-bom.csv` | PCB BOM（89 器件，U5=LM2596T-5.0/HTC，L1=SL1010T-470K-N，D13=SB560），UTF-16LE | 5.1 KB |
| `light-control-pick-and-place.csv` | 坐标文件（89 行，mm，UTF-16LE） | 36 KB |
| `light-control-pcb.pdf` | PCB 多页 PDF（7 页） | 1.53 MB |
| `light-control-pcb.step` | 3D STEP | 26.7 MB |
| `light-control-pcb-netlist.net` | PCB Protel2 网表 | 95 KB |
| `light-control-netlist.net` | 原理图 Protel2 网表 | 94 KB |
| `light-control-schematic.zip` | 原理图 PDF 打包 | 274 KB |
| `schematic_pdf/SCH_light-control-sch_2026-12-31.pdf` | 解包后的原理图 PDF | 274 KB |

> 导出备注：PCB 的 Gerber/BOM/坐标/STEP/网表与 PDF 需分开 invoke 导出；PDF 导出偶发卡住时重启客户端后单独重导即可。本次 09_pcb_export 与 09b_pcb_pdf 均一次成功。
