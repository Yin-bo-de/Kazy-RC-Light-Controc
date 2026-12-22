# 原理图 ERC 与 PCB DRC 报告

工具：嘉立创 EDA 专业版 4.1.128（半离线 `.eprj3` 文件夹工程，`lceda-pro` CLI + `invoke` 扩展 API）。  
原始证据：`hardware/evidence/24_verify_schematic.json`、`hardware/evidence/46_route_result.json`、`hardware/evidence/47_pcb_final_pour_drc.json`、`hardware/evidence/48_pcb_export.json`。

## 原理图 ERC

| 页 | 图页名 | ERC 结果 |
| --- | --- | --- |
| 1 | `POWER` | 0 错误 / 0 警告 |
| 2 | `MCU` | 0 错误 / 0 警告 |
| 3 | `INPUT` | 0 错误 / 0 警告 |
| 4 | `OUTPUT` | 0 错误 / 0 警告 |

- 全部网络均至少连接 2 个引脚；未使用引脚（U3 未用输出、U4 未用通道与 NC、TP6）均设置 No-Connect。
- 网表核对：Protel2 网表 58 个网络、265 个引脚；原理图网表与 PCB 网表逐网络比对，差异 0。
- 原理图 PDF：`hardware/fabrication/schematic_pdf/SCH_light-control-sch_2026-12-22.pdf`（原始打包 `hardware/fabrication/light-control-schematic.zip`）。

## PCB 设计规则与结果

- 板框：100mm × 75mm（3937 × 2953 mil），2 层，1.6mm，1oz，四角 M3 NPTH 安装孔（孔 3.2mm / 焊盘 5.6mm）。
- 器件：100 个（U1～U5、Q1～Q9、D1～D12、F1/F2、R1～R35、C1～C14、15 个 3pin 接口、JP_LED_SEL、J_LED_PWR、TP1～TP6）。
- 天线端禁布区：`ANT_KEEPOUT`（U1 下方 x 1730～2230mil、y 650～860mil），禁止走线/填充/覆铜。
- 底层 GND 覆铜：`GND_PLANE`（板内缩进 20mil，实心填充，已重建）。
- 布线：极速自动布线引擎，规则配置 `clearance/padClearance=8mil`、`edge=10mil`、`holeToHole=10mil`、`width=10mil`、`via d=24mil/h=12mil`。
- 走线宽度：
  - `V_LED`：60mil（全部 78 段）
  - `V_BEC`、`V_BEC_LOGIC`、`V_LED_RAW`、`V_LED_EXT`、`5V`、`5V_U5`、`3V3`：30mil（局部焊盘颈缩 10～15mil）
  - `OUT_BRAKE`～`OUT_DIY3`：40mil（局部焊盘颈缩 20mil）
  - 普通信号：10mil；GND 走线 10mil + 底层整板覆铜
- 过孔：135 个，全部 12/24mil（0.3mm/0.6mm）。
- 布线段数：1181 段。
- **最终 DRC：`state=passed`，`totalCount=0`，`failedItems=0`，未连通网络 0。**

## 制造文件

| 文件 | 说明 | 大小 |
| --- | --- | --- |
| `hardware/fabrication/light-control-gerber.zip` | Gerber（顶层/底层铜、丝印、阻焊、钢网、板框、文档层、钻孔图）+ PTH/NPTH/Via 钻孔 + 飞针测试文件，共 15 个文件 | 181 KB |
| `hardware/fabrication/light-control-bom.csv` | 原理图完整 BOM（含 J1/J2），UTF-16LE | 6 KB |
| `hardware/fabrication/light-control-pcb-bom.csv` | PCB BOM | 6 KB |
| `hardware/fabrication/light-control-pick-and-place.csv` | 坐标文件（mm，UTF-16LE） | 44 KB |
| `hardware/fabrication/light-control-pcb.pdf` | PCB 多页 PDF | 1.8 MB |
| `hardware/fabrication/light-control-pcb.step` | 3D STEP | 22.6 MB |
| `hardware/fabrication/light-control-pcb-netlist.net` | PCB Protel2 网表 | 111 KB |
| `hardware/fabrication/light-control-netlist.net` | 原理图 Protel2 网表 | 109 KB |
