# 原理图 ERC 与 PCB DRC 报告（v2）

工具：嘉立创 EDA 专业版 4.1.128（半离线 `.eprj3` 文件夹工程，`lceda-pro` CLI + `invoke` 扩展 API）。  
原始证据：`hardware/evidence_v2/03_verify_schematic.json`、`hardware/evidence_v2/07_pour_drc.json`、`hardware/evidence_v2/08_verify_pcb.json`、`hardware/evidence_v2/09_pcb_export.json`、`hardware/evidence_v2/10_workspace_verify.json`。

## 原理图 ERC

| 页 | 图页名 | ERC 结果 |
| --- | --- | --- |
| 1 | `POWER` | 0 错误 / 0 警告 |
| 2 | `MCU` | 0 错误 / 0 警告 |
| 3 | `INPUT` | 0 错误 / 0 警告 |
| 4 | `OUTPUT` | 0 错误 / 0 警告 |

- 全部网络均至少连接 2 个引脚；未使用引脚（U3 未用输出、U4 未用通道与 NC、TP6）均设置 No-Connect。
- 网表核对：Protel2 网表 58 个网络、233 个引脚；原理图网表与 PCB 网表逐网络比对，差异 0。
- 原理图 PDF：`hardware/fabrication/schematic_pdf/SCH_light-control-sch_2026-12-23.pdf`（原始打包 `hardware/fabrication/light-control-schematic.zip`）。

## PCB 设计规则与结果

- 板框：92mm × 66mm（3622 × 2598 mil），2 层，1.6mm，1oz，四角 M3 NPTH 安装孔（孔 3.2mm / 焊盘 5.6mm）。
- 器件：89 个（U1～U5、Q1～Q9、D1/D10/D11/D12、F1/F2、R1～R35、C1～C14、3 个 3pin 接口、1 个 4pin 接口、8 个 2pin 输出接口、JP_LED_SEL、J_LED_PWR、TP1～TP6）。
- 天线端禁布区：`ANT_KEEPOUT`（U1 下方 x 1356～1856mil、y 692～902mil），禁止走线/填充/覆铜。
- 底层 GND 覆铜：`GND_PLANE`（板内缩进 20mil，实心填充，已重建）。
- 布线：极速自动布线引擎，规则配置 `clearance/padClearance=8mil`、`edge=20mil`、`holeToHole=10mil`、`width=10mil`、`via d=24mil/h=12mil`。
- 走线宽度：
  - `V_LED`：60mil（48 段）
  - `V_BEC`、`V_BEC_LOGIC`、`V_BEC_RAW`、`V_LED_RAW`、`V_LED_EXT`、`5V`、`5V_U5`、`3V3`：30mil（局部焊盘颈缩 15mil，2 段）
  - `OUT_BRAKE`～`OUT_DIY3`：40mil（48 段）
  - 普通信号：10mil（911 段）；GND 走线 10mil + 底层整板覆铜
- 过孔：190 个，全部 12/24mil（0.3mm/0.6mm）。
- 布线段数：1152 段。
- **最终 DRC：`state=passed`，`totalCount=0`，`failedItems=0`，未连通网络 0。**

## 制造文件

| 文件 | 说明 | 大小 |
| --- | --- | --- |
| `hardware/fabrication/light-control-gerber.zip` | Gerber（顶层/底层铜、丝印、阻焊、钢网、板框、文档层、钻孔图）+ PTH/NPTH/Via 钻孔 + 飞针测试文件 | 174 KB |
| `hardware/fabrication/light-control-bom.csv` | 原理图完整 BOM（含 J1/J2），UTF-16LE | 6.4 KB |
| `hardware/fabrication/light-control-pcb-bom.csv` | PCB BOM | 6.2 KB |
| `hardware/fabrication/light-control-pick-and-place.csv` | 坐标文件（mm，UTF-16LE） | 39.7 KB |
| `hardware/fabrication/light-control-pcb.pdf` | PCB 多页 PDF | 1.7 MB |
| `hardware/fabrication/light-control-pcb.step` | 3D STEP | 22.8 MB |
| `hardware/fabrication/light-control-pcb-netlist.net` | PCB Protel2 网表 | 98 KB |
| `hardware/fabrication/light-control-netlist.net` | 原理图 Protel2 网表 | 96 KB |
| `hardware/fabrication/light-control-schematic.zip` | 原理图 PDF 打包 | 273 KB |
