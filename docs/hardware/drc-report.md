# 原理图 ERC 与 PCB DRC 报告（v3，50×50 贴片版）

工具：嘉立创 EDA 专业版 4.1.128（半离线 `.eprj3` 文件夹工程，`lceda-pro` CLI + `invoke` 扩展 API）。  
工程：`hardware/light-control-v3.eprj3/light-control-v3.eprj3`（权威副本）。  
原始证据：`hardware/evidence_v3/`（`03_verify_schematic.json`、`07_pour_drc.json`、`08_verify_pcb.json`、`08b_geometry_check.json`、`10_workspace_verify.json`、`netlist_compare.json`、`09_pcb_export.json`、`09b_pcb_pdf.json`、`11_silkscreen_*.json`、`11b_silkscreen_check.json`、`12_remove_led_pwr.json`、`11_silkscreen_preview.png`）。

## 原理图 ERC

| 页 | 图页名 | ERC 结果 |
| --- | --- | --- |
| 1 | `POWER` | 0 错误 / 0 警告 |
| 2 | `MCU` | 0 错误 / 0 警告 |
| 3 | `INPUT` | 0 错误 / 0 警告 |
| 4 | `OUTPUT` | 0 错误 / 0 警告 |

- 全部网络均至少连接 2 个引脚；未使用引脚（D12 pin2、U3 未用输出、U4 未用通道与 NC）均设置 No-Connect。
- 网表核对：Protel2 网表 56 个网络、231 个引脚（取消外接灯电源后删除 `V_LED_RAW`、`V_LED_EXT` 两个网络与 5 个引脚）；原理图网表与 PCB 网表逐网络逐引脚比对，差异 0（`evidence_v3/netlist_compare.json`）。
- 原理图 PDF：`hardware/fabrication/schematic_pdf/SCH_light-control-sch_2026-12-28.pdf`（原始打包 `hardware/fabrication/light-control-schematic.zip`）。
- 选料备注：Q9（AO4407A_C3011194）、C1（RVT220UF16V67RV0015）、C2～C4（C1210X5R107M100NT）替换掉了会触发 `ATTRMATCHCODE` 警告的原选料；替换后四页 ERC 均为空。

## PCB 设计规则与结果

- 板框：**50mm × 50mm（1968 × 1968 mil）**，2 层，1.6mm，1oz。
- 安装孔：2×M2.5 NPTH（孔 2.7mm / 焊盘 4.0mm），对角位于 (108,93)mil 与 (1860,1875)mil；不进 BOM。
- 器件：84 个（U1～U5、Q1～Q9、D1/D10/D11/D12、F1/F2、R1～R35、C1～C14、J_OUT1～8、J_ESC/J_RX2/J_SERVO、J_RX_SIG、TP1～TP3；原 `JP_LED_SEL`、`J_LED_PWR` 已于 2026-12-28 取消），焊盘 239 个。
- 天线端禁布区：`ANT_KEEPOUT`（U1 下方 x 1009～1509mil、y 380～590mil，500×210mil = 12.7×5.3mm），禁止走线/填充/覆铜；几何检查无铜进入（`08b_geometry_check.json`）。
- 底层 GND 覆铜：`GND_PLANE`（板内缩进 20mil，实心填充，已重建）；另有 296 段 10mil GND 走线。
- 布线：自动布线作业模型，规则 `clearance/padClearance=8mil`、`edge=20mil`、`holeToHole=10mil`、`width=10mil`、`via d=24mil/h=12mil`；因 LED 改由 BEC 供电，`V_BEC`、`V_BEC_RAW` 与 `V_LED` 同为 60mil 主干。
- 走线宽度（`08_verify_pcb.json`）：
  - `V_LED`：60mil（24 段）；30mil（8 段，F2/C5 与排针入口）；10mil（2 段，共约 23mil，仅 F2/C5 附近极短颈缩）
  - `V_BEC`：60mil（38 段）；30mil（12 段）；10mil（15 段，焊盘/分支颈缩）
  - `V_BEC_RAW`：60mil（17 段）；30mil（4 段）；10mil（12 段，焊盘/分支颈缩）
  - 输出 `OUT_BRAKE`～`OUT_DIY3`：40mil（每路 2 段，共 16 段）；20mil（每路 2 段，共 16 段，焊盘入口颈缩）
  - 电源 30mil：`3V3` 83 段、`5V_U5` 15 段、`5V` 11 段、`V_BEC_LOGIC` 8 段；局部 15mil 颈缩（`3V3` 24、`5V` 3）；10mil 颈缩（`3V3` 2、`5V` 5）
  - 普通信号：10mil；GND 走线 10mil（296 段）+ 底层整板覆铜
- 过孔：147 个，全部 12/24mil（0.3mm/0.6mm）。
- 布线段数：1412 段（顶层 954 / 底层 458）。
- 铜箔边界：所有走线/过孔位于板内（走线包围盒 x 29.5～1900mil、y 60.9～1935mil）。
- **最终 DRC：`state=passed`，`totalCount=0`，`failedItems=0`，未连通网络 0。**（`07_pour_drc.json`、`08_verify_pcb.json`、`10_workspace_verify.json` 一致）
- 说明：重建 POWER 页后 PCB 的 `Channel ID` 与原理图不一致，曾导致 PCB DRC 报 1 条 `Import Changes | Netlist Error`（网表逐引脚实际一致）；已把 `.epcb2` 中器件 `Channel ID` 按位号同步为原理图值。本次取消 `J_LED_PWR`/`JP_LED_SEL` 通过 `importChanges` 删除器件并重布线，未再触发 Channel ID 问题。

## 丝印与复验（2026-12-27 初版，2026-12-28 取消外接灯电源后更新）

- 顶层丝印共 53 条中文/符号字符串（黑体，字号 20～30mil、线宽 4～5mil），内容见 `docs/hardware/pinout.md` 与 `hardware/evidence_v3/11_silkscreen_preview.png`；脚本 `hardware/scripts/v3/11_silkscreen.js`。
- 2026-12-28 取消外接灯电源：删除 `J_LED_PWR` 的 `+ 5-12V -` 与 `JP_LED_SEL` 的 `BEC / 灯电源 / 外接`、`短接1-2=BEC 2-3=外接` 共 7 条；底部左侧新增 `灯电源取电调BEC`。因重布线后过孔位置变化，`TP2 3V3`、`J_ESC 3地线`、`J_RX_SIG 2大灯`、`J_RX2 2电源 3地线` 已微调（`J_RX2` 标注缩至 20mil 以避开过孔）。
- 修正 `C5` 正极 `+` 压 TP3 焊盘问题（移到 C5 左侧焊盘外，5mil 间隙）；`C5` 位号移到 C5 右侧竖排（字号 30）。
- 丝印改动后复验：4 页 ERC 仍为空（0 错误 / 0 警告）；PCB DRC `state=passed, total=0, failedItems=0`，84 器件 / 239 焊盘 / 1412 走线 / 147 过孔；网表与原理图一致（56 网络 / 231 引脚）；丝印文本与焊盘/过孔/位号/其他文字重叠 0、出板 0（`11b_silkscreen_check.json`、`11_silkscreen_checks.json`）。
- 制造文件已同步重导：`light-control-gerber.zip`（GTO 含中文轮廓，约 192 KB）、`light-control-pcb.pdf`（约 1.47 MB）、BOM、坐标、STEP、网表、原理图 PDF 全部更新为取消外接电源版本。

## 制造文件（`hardware/fabrication/`）

| 文件 | 说明 | 大小 |
| --- | --- | --- |
| `light-control-gerber.zip` | Gerber（顶层/底层铜、丝印、阻焊、钢网、板框、文档层、钻孔图）+ PTH/NPTH/Via 钻孔 + 飞针测试文件（含中文丝印轮廓） | 192 KB |
| `light-control-bom.csv` | 原理图完整 BOM（含 J1/J2，86 个器件），UTF-16LE | 5.0 KB |
| `light-control-pcb-bom.csv` | PCB BOM（84 器件），UTF-16LE | 4.9 KB |
| `light-control-pick-and-place.csv` | 坐标文件（84 行，mm，UTF-16LE） | 34 KB |
| `light-control-pcb.pdf` | PCB 多页 PDF（7 页） | 1.47 MB |
| `light-control-pcb.step` | 3D STEP | 23.6 MB |
| `light-control-pcb-netlist.net` | PCB Protel2 网表 | 90 KB |
| `light-control-netlist.net` | 原理图 Protel2 网表 | 90 KB |
| `light-control-schematic.zip` | 原理图 PDF 打包 | 272 KB |
| `schematic_pdf/SCH_light-control-sch_2026-12-28.pdf` | 解包后的原理图 PDF | 271 KB |

> 导出备注：PCB 的 Gerber/BOM/坐标/STEP/网表与 PDF 在同一次 invoke 里导出时，PDF 步骤超时卡死；按经验重启客户端后单独导出 PDF 成功（本次第一次单独导出 PDF 也超时，重启客户端后重试成功）。后续导出建议每类文件分开 invoke。
