# 经验库

### EXP-20261222-01 嘉立创 EDA CLI 需要非沙箱环境与已连接的桌面客户端
- 模块/场景：`lceda-pro` CLI（`/Applications/嘉立创EDA(专业版).app/Contents/MacOS/LCEDA-Pro`）
- 现象：在受限沙箱里执行 `--help`/`doctor` 会挂起无输出；解除沙箱后返回 JSON，`doctor.connected=true`（客户端 4.1.128，`HALF_OFFLINE`）。
- 结论/做法：所有 CLI 调用放到可访问本地桥接的终端环境执行；先 `doctor` 确认 `connected=true`；headless CLI 会话空闲后可能失效，重开用 `open --headless true` + `dmt_Project.openProject(<uuid>)` + `waitForReady`。
- 验证：`hardware/evidence/00_doctor.json`、`hardware/evidence/26_reopen_project.json`。

### EXP-20261222-02 原理图 Source API 用“每引脚短导线 + 网络标签 + No-Connect”可做到 ERC 零告警
- 模块/场景：`SCH_SourcePrimitiveComponent.add` / `SCH_SourcePrimitiveWire.add` / `SCH_SourcePrimitiveAttribute.addNetLabel` / `SCH_SourcePin.setNoConnect`
- 结论/做法：先 `add` 器件，再用 `SCH_SourcePin.getGeometry` 读绝对引脚坐标，按 `side` 向外画 20 单位短线并在端点放网络标签；未用引脚必须 `setNoConnect`，否则 ERC 报 `CHECKFLOATPIN`；单引脚网络会报 `SHOWDANDLING`；`properties: {"Convert to PCB":"no"}` 的器件保留在原理图 BOM，但不进网表与 PCB。
- 验证：`hardware/evidence/24_verify_schematic.json`（4 页 ERC 均为空数组）、`hardware/evidence/25_sch_bom.json`。

### EXP-20261222-03 按宽度规则布线需用嘉立创 EDA 极速引擎作业模型
- 模块/场景：`PCB_Document.autoRouting` vs `startAutoRouting`
- 现象：普通 `autoRouting` 把信号布成 5mil、GND 10mil、仅 3V3/5V 20mil，不满足 10mil 最小线宽与电源加宽要求；`optimization=ULTRA_FAST` 直接调用会报“仅支持作业模型”。
- 结论/做法：用 `startAutoRouting({optimization:2, existingPrimitiveMode:'remove', layers:[1,2], engineConfig:{rules:{clearance:8,padClearance:8,edge:10,holeToHole:10,width:10,via:{d:24,h:12}}, classes:[...]}})`，轮询 `getAutoJobStatus(jobId)` 到 `completed` 后 `save()`；先清旧走线与旧覆铜，布完再铺 GND 覆铜并重建，最终 DRC 0 违规。
- 验证：`hardware/evidence/43_pcb_reroute_wide.json`、`hardware/evidence/46_route_result.json`、`hardware/evidence/47_pcb_final_pour_drc.json`。

### EXP-20261227-01 系统库部分器件符号自带 Name 属性会触发 ERC ATTRMATCHCODE 警告
- 模块/场景：`sch_SourcePrimitiveComponent.add` 放置系统库贴片器件后跑 `sch_Drc.check`
- 现象：AO4407A/C3019374、RYHV16V470UF6*7、CC1210X5R10V107MN 报 `ATTRMATCHCODE`（器件属性与供应商料不一致）；清实例属性无效。
- 根因：这些器件的符号源文件里多了一条 `"key":"Name"` 属性，被复制到实例；ERC 用它和供应商料比对。
- 结论/做法：换用符号里没有该 `Name` 属性的等效料（本次换 AO4407A_C3011194、RVT220UF16V67RV0015、C1210X5R107M100NT）；新料先在临时页放一颗跑 ERC 验证。
- 验证：`hardware/evidence_v3/03_verify_schematic.json`（4 页 ERC 均为空）。

### EXP-20261227-02 删除重建原理图页后要同步 PCB 的 Channel ID，否则 DRC 报 Import Changes | Netlist Error
- 模块/场景：删除并重建 POWER 页后，PCB 与原理图逐引脚网表一致，但 `pcb_Drc.check` 报 1 条 `Import Changes | Netlist Error`。
- 现象：原理图与 PCB 的 `Channel ID` 不同（如 `$4I6` vs `$7I6`），v2 正常工程两边一致；重开客户端后出现。
- 结论/做法：停客户端，用 `sch_Netlist.getNetlist()` 取 JSON 网表按位号建 Channel ID 映射，改 `.epcb2` 中 `COMPONENT.attrs["Channel ID"]` 为原理图值，重开后 DRC 恢复 `passed`。
- 验证：`hardware/evidence_v3/10_workspace_verify.json`（DRC passed 0/0）。

### EXP-20261227-03 50×50 贴片板把低矮器件放在 SuperMini 排母下方可省约 15% 面积
- 模块/场景：v3 50×50 布局，U1 用 2×8 排母架高约 8mm。
- 结论/做法：U4（SOIC-16）、5 组输入 RC、C8、R1~R5 放在 U1 模块投影内，避开 U1 焊盘和 `ANT_KEEPOUT`；高度 <3mm，先焊贴片再插模块；配合 0805/SOT-23/SOIC 贴片化与 8 路输出沿 50mm 边横排（160mil 行距），自动布线 + 底层 GND 铺铜后 DRC 0 违规（1298 段/153 过孔）。
- 验证：`hardware/evidence_v3/07_pour_drc.json`、`08b_geometry_check.json`。

### EXP-20261227-04 丝印中文要显式用黑体，排文字前要同时避开焊盘、位号笔画和过孔孔洞
- 模块/场景：`pcb_PrimitiveString.create` 顶层丝印中文；PDF/Gerber 预览。
- 现象：`default` 字体写中文会被自动替换成 `黑体`；PDF 预览里过孔孔洞会白圈打断丝印文字；`getPdfFile` 首次调用偶发返回 `null`。
- 结论/做法：中文丝印直接传 `fontFamily='黑体'`、字号 ≥20mil；排布前把焊盘、位号笔画（不是位号 bbox）和过孔（孔半径+2mil）一起做占位检查；PDF 与 Gerber 分开 invoke，PDF 返回 `null` 时重试一次。
- 验证：`hardware/evidence_v3/11_silkscreen_apply.json`、`11_silkscreen_checks.json`、`11_silkscreen_preview.png`。

### EXP-20261228-02 取消外接电源后的空白用“重分区 + 板高压缩”消除；清理旧安装孔不能按 layer 12 全删
- 模块/场景：v3 取消 `J_LED_PWR`/`JP_LED_SEL` 后底部留空，要求重排紧凑布局；`05_pcb_layout.js` 重跑前要清旧板框/孔/走线/覆铜。
- 现象：50×50mm 初版底部约 350mil 空白；板高压到 1732mil（50×44mm）后，84 器件仍可全放下（C1/C5 底部中间、F2/D11 左下、F1/U5 顶部中间、D10/D12/R6/R7 左上、Q9/C9/C2~C4/D1/TP1~3 右侧列），DRC 0 违规（1270 段/139 过孔）。
- 根因/坑：`pcb_PrimitivePad.getAll()` 中 layer 12 焊盘同时包含独立安装孔和 U1/排针通孔焊盘；直接 `filter(p => p.layer === 12)` 删除会误删 49 个器件通孔焊盘（padAll 241→192，U1 引脚不再属于独立焊盘）。
- 结论/做法：先遍历所有器件 `getAllPinsByPrimitiveId` 收集焊盘 primitiveId 集合，清理时只删 `layer === 12 && !compPadIds.has(id)` 的独立安装孔；布局用 `lib_Footprint.getGeometry` 的 `fullBBox` 做包络（C1/C5 含本体高度，U1 天线方向不对称），压高度时同步改板框/铺铜/禁布区/丝印出板检查的常量（1732、禁布区 y 330~540、孔 y 1639）。
- 验证：`hardware/evidence_v3/05_pcb_layout.json`（holes 清理计数=2）、`05b_verify_layout.json`（padAll=241）、`07_pour_drc.json`（passed/1270/139）、`11b_silkscreen_check.json`（53 条重叠 0）。

### EXP-20261228-01 取消原理图器件后 PCB 需清空重布，且重布后要重查丝印避让
- 模块/场景：v3 取消 `J_LED_PWR`/`JP_LED_SEL`（`sch_SourcePrimitiveComponent.remove` + `pcb_Document.importChanges`）。
- 现象：`importChanges` 能删除器件并更新焊盘网络，但 PCB 上旧网络的走线/过孔和旧网络对象仍保留（仍显示 58 网络/旧走线），直接 DRC 会残留；重新自动布线后过孔位置变化，原丝印 `3V3`/`3地线`/`2大灯`/`2电源 3地线` 被新过孔压住。
- 结论/做法：改网表后清空全部 lines/vias/pours 再跑 `startAutoRouting` + `07_pour_drc`；布线后用 `11b_silkscreen_check.js` 重新检查文字与焊盘/过孔/位号/其他文字重叠，按新过孔位置微调丝印（必要时缩小字号到 20mil）。
- 验证：`hardware/evidence_v3/12_remove_led_pwr.json`、`07_pour_drc.json`、`11b_silkscreen_check.json`（重叠 0）、`netlist_compare.json`（56 网络/231 引脚）。
