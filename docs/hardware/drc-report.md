# 原理图 ERC 与 PCB DRC 报告（v3，50×44 紧凑贴片版）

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
- 网表核对：Protel2 网表 56 个网络、231 个引脚（取消外接灯电源后删除 `V_LED_RAW`、`V_LED_EXT` 两个网络与 5 个引脚）；原理图网表与 PCB 网表逐网络逐引脚比对，差异 0（`evidence_v3/netlist_compare.json`）。
- 原理图 PDF：`hardware/fabrication/schematic_pdf/SCH_light-control-sch_2026-12-28.pdf`（原始打包 `hardware/fabrication/light-control-schematic.zip`）。本次紧凑布局只动 PCB，原理图未改。
- 选料备注：Q9（AO4407A_C3011194）、C1（RVT220UF16V67RV0015）、C2～C4（C1210X5R107M100NT）替换掉了会触发 `ATTRMATCHCODE` 警告的原选料；替换后四页 ERC 均为空。

## PCB 设计规则与结果

- 板框：**50mm × 44mm（1968 × 1732 mil）**，2 层，1.6mm，1oz（较初版 50×50 高度 -6mm，面积 -12%）。
- 安装孔：2×M2.5 NPTH（孔 2.7mm / 焊盘 4.0mm），对角位于 (108,93)mil 与 (1860,1639)mil；不进 BOM。
- 器件：84 个（U1～U5、Q1～Q9、D1/D10/D11/D12、F1/F2、R1～R35、C1～C14、J_OUT1～8、J_ESC/J_RX2/J_SERVO、J_RX_SIG、TP1～TP3；原 `JP_LED_SEL`、`J_LED_PWR` 已于 2026-12-28 取消），焊盘 239 个。
- 紧凑重排：取消外接灯电源后按功能重新分区（详见 `docs/hardware/pinout.md` 布局说明）；U1 仍在中心 (1259,1030)，U1 下方继续利用放置 U4、5 组输入 RC、C8、R1～R5；`F2`/`D11` 在左下、`C1`/`C5` 在底部中间、`F1`/`U5` 在顶部中间、`D10`/`D12`/`R6`/`R7` 在左上、`Q9`/`R35`/`C9`/`C2～C4`/`D1`/`TP1～TP3` 在右侧列。
- 天线端禁布区：`ANT_KEEPOUT`（U1 下方 x 1009～1509mil、y 330～540mil，500×210mil = 12.7×5.3mm），禁止走线/填充/覆铜；几何检查无铜进入（`08b_geometry_check.json`）。
- 底层 GND 覆铜：`GND_PLANE`（板内缩进 20mil，实心填充，已重建）；另有 259 段 10mil GND 走线。
- 布线：自动布线作业模型，规则 `clearance/padClearance=8mil`、`edge=20mil`、`holeToHole=10mil`、`width=10mil`、`via d=24mil/h=12mil`；`V_BEC`、`V_BEC_RAW` 与 `V_LED` 同为 60mil 主干。
- 走线宽度（`08_verify_pcb.json`）：
  - `V_LED`：60mil（27 段）；30mil（7 段，F2/C5 与排针入口）
  - `V_BEC`：60mil（38 段）；30mil（9 段）；10mil（18 段，焊盘/分支颈缩）
  - `V_BEC_RAW`：60mil（10 段）；10mil（11 段，Q9 焊盘颈缩）
  - `V_BEC_LOGIC`：30mil（6 段）；15mil（3 段）；`5V_U5` 30mil（16 段）；`5V` 30mil（12 段）+15mil（3 段）
  - 输出 `OUT_BRAKE`～`OUT_DIY3`：40mil（每路 2 段，共 16 段）；20mil（每路 2 段，共 16 段，焊盘入口颈缩）
  - 电源 30mil：`3V3` 91 段，另有 15mil 35 段、10mil 6 段（去耦/焊盘分支颈缩）
  - 普通信号：10mil；GND 走线 10mil（259 段）+ 底层整板覆铜
- 过孔：139 个，全部 12/24mil（0.3mm/0.6mm）。
- 布线段数：1270 段（顶层 849 / 底层 421）。
- 铜箔边界：所有走线/过孔位于板内（走线包围盒 x 94.5～1900mil、y 60.0～1705.7mil）。
- **最终 DRC：`state=passed`，`totalCount=0`，`failedItems=0`，未连通网络 0。**（`07_pour_drc.json`、`08_verify_pcb.json`、`10_workspace_verify.json` 一致）
- 说明：重建 POWER 页后 PCB 的 `Channel ID` 与原理图不一致，曾导致 PCB DRC 报 1 条 `Import Changes | Netlist Error`（网表逐引脚实际一致）；已把 `.epcb2` 中器件 `Channel ID` 按位号同步为原理图值。本次紧凑重排是纯布局/布线变更，未改原理图，未触发 Channel ID 问题。

## 丝印与复验（2026-12-28 紧凑布局版）

- 顶层丝印共 53 条中文/符号字符串（黑体，字号 18～28mil、线宽 2～4mil），内容见 `docs/hardware/pinout.md` 与 `hardware/evidence_v3/11_silkscreen_preview.png`；脚本 `hardware/scripts/v3/11_silkscreen.js`。
- 紧凑布局后重新排布全部 53 条标注：
  - `J_OUT1～8` 通道名/极性随连接器整体下移 74mil（J_OUT1 中心 y=350，J_OUT8 中心 y=1470）。
  - 板名 `攀爬车灯控板V3` 移到 U3 上方空白区；`灯电源取电调BEC` 放到 F2 上方、`J_OUT1` 下方空隙（18mil）。
  - `J_ESC`、`J_RX2` 标注改为 20mil 竖排，放在排针左侧与 Q9/C2～C4 之间窄缝；`J_SERVO`、`J_RX_SIG` 横排在排针左侧；`TP1 5V`、`TP2 3V3`、`TP3 地线` 移到测试点左侧；`C1/C5` 正极 `+` 移到电容本体上方靠近 pin1 处。
- 位号调整 19 个：`C2/C3/C4` 改为 20mil 竖排小字放电容右侧；`Q9`、`U4`、`F1` 竖排；`D10`、`R6`、`R35`、`D12`、`R7`、`R9`、`D11`、`C9`、`U3`、`U5`、`F2`、`C5`、`TP2` 移到附近空白并缩小，避免出板/压焊盘。
- 丝印复验：文本与焊盘/过孔/位号/其他文字重叠 0、出板 0（`11b_silkscreen_check.json`、`11_silkscreen_checks.json`）。
- 丝印改动后复验：4 页 ERC 仍为空（0 错误 / 0 警告）；PCB DRC `state=passed, total=0, failedItems=0`，84 器件 / 239 焊盘 / 1270 走线 / 139 过孔；网表与原理图一致（56 网络 / 231 引脚）。
- 制造文件已同步重导：`light-control-gerber.zip`（GTO 含中文轮廓，约 180 KB）、`light-control-pcb.pdf`（约 1.41 MB）、BOM、坐标、STEP、网表、原理图 PDF 全部更新为 50×44 紧凑布局版本。

## 制造文件（`hardware/fabrication/`）

| 文件 | 说明 | 大小 |
| --- | --- | --- |
| `light-control-gerber.zip` | Gerber（顶层/底层铜、丝印、阻焊、钢网、板框、文档层、钻孔图）+ PTH/NPTH/Via 钻孔 + 飞针测试文件（含中文丝印轮廓） | 184 KB |
| `light-control-bom.csv` | 原理图完整 BOM（含 J1/J2，86 个器件），UTF-16LE | 5.0 KB |
| `light-control-pcb-bom.csv` | PCB BOM（84 器件），UTF-16LE | 4.9 KB |
| `light-control-pick-and-place.csv` | 坐标文件（84 行，mm，UTF-16LE） | 34 KB |
| `light-control-pcb.pdf` | PCB 多页 PDF（7 页） | 1.41 MB |
| `light-control-pcb.step` | 3D STEP | 23.5 MB |
| `light-control-pcb-netlist.net` | PCB Protel2 网表 | 90 KB |
| `light-control-netlist.net` | 原理图 Protel2 网表 | 90 KB |
| `light-control-schematic.zip` | 原理图 PDF 打包 | 272 KB |
| `schematic_pdf/SCH_light-control-sch_2026-12-28.pdf` | 解包后的原理图 PDF | 271 KB |

> 导出备注：PCB 的 Gerber/BOM/坐标/STEP/网表与 PDF 在同一次 invoke 里导出时，PDF 步骤超时卡死；按经验分开 invoke 导出成功。本次 09_pcb_export 与 09b_pcb_pdf 分开调用均一次成功。
