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

### EXP-20261230-01 用 CLI API 改 PCB 器件 Value 必须显式带供应商字段，否则 DRC 报 Import Changes | Netlist Error
- 模块/场景：LCEDA Pro 4.1.128，仅改 U5 模块型号：`sch_SourcePrimitiveComponent.update` 改 schematic Value，`pcb_PrimitiveComponent.modify(pid,{otherProperty:{Value}})` 同步 PCB 属性。
- 现象：PCB `Supplier Part` 被清空（supplierId 变 `""`），逐引脚网表其实一致但 `pcb_Drc.check` 报 1 条 `Import Changes | Netlist Error`；另外 `sch_...update` 的 `properties` 是整表覆盖，会把 get() 解析出的继承属性全部落成显式 ATTR（功能不变）。
- 结论/做法：`pcb_PrimitiveComponent.modify` 同时传入 `supplier/supplierId/manufacturer/manufacturerId/name/uniqueId`（本次 `supplierId='C9900010184'`），改完重跑 `08_verify_pcb.js` 验证 DRC passed 且网表 U5 的 Supplier Part 非空；脚本见 `hardware/scripts/v3/13_u5_lm2596.js`。
- 验证：`hardware/evidence_v3/08_verify_pcb.json`、`10_workspace_verify.json`（DRC passed 0/0）、`netlist_compare.json`（56 网络/231 引脚差异 0）。

### EXP-20261230-02 多次 close/open 后 PCB 文档 `waitForDocumentReady=false` 时重启客户端；禁布区用精确几何校验
- 模块/场景：v3 板上化改版，`dmt_EditorControl.openDocument(pcbUuid)` 在旧 session 反复 open/close 后一直返回 false（`pcb_PrimitiveComponent.getAll()` 拿不到器件，`importChanges` 也因此失败）；另自动布线 V_BEC 60mil 贴天线禁布区右下角外侧时，把矩形按半线宽外扩再做 Liang-Barsky 的近似检查会误报。
- 现象/结论：`LCEDA-Pro stop` → `open -na "/Applications/嘉立创EDA(专业版).app"` → 重新 `open --path` 后 PCB 正常打开（工程已保存，无数据丢失）；禁布区校验改为线段中心线到矩形精确距离（含角点）减半线宽，本次最小铜边距 8.39mil，0 命中；`importChanges` 后旧走线/过孔/铺铜必须清空重布。
- 附带：`pcb_PrimitiveComponent.modify` 改坐标/旋转后新增器件要同时核对焊盘网络（脚本 `15_pcb_onboard_layout.js`、`14_onboard_lm2596_sch.js`）；`09_pcb_export` 与 `09b_pcb_pdf` 分开 invoke，PDF 卡住重启客户端后重导。
- 验证：`hardware/evidence_v3/07_pour_drc.json`、`08_verify_pcb.json`、`08b_geometry_check.json`（keepoutHits 0 / minClearance 8.39）、`10_workspace_verify.json`、`netlist_compare.json`（57 网络/242 引脚/89 器件）。

### EXP-20261231-01 同设计号换封装：importChanges 会把器件放回默认坐标；改封装后需重布、重查丝印与禁布区
- 模块/场景：U5 由 TI C9714 错位引脚 TO-220-5 换为 HTC C126046 直排 5 脚 TO-220-5L（`16_u5_inline_sch.js` 原位替换符号 + `pcb_Document.importChanges` 更新封装）。
- 现象/结论：`importChanges` 会更新 U5 器件/封装/焊盘网络，但位置回到默认坐标 (208.74,-316.38)，必须重新执行布局脚本并清空重布线；自动布线新过孔可能带来新的丝印压字和禁布区角点压边（本次 S_STEER via 仅距禁布区角点 1.4mil，用 `pcb_PrimitiveVia.modify` + `pcb_PrimitiveLine.modify` 微调 6mil 后通过）；改回/换型时既有 U5 导线和网络标签因引脚坐标一致可保留。
- 验证：`hardware/evidence_v3/07_pour_drc.json`、`08_verify_pcb.json`（1426 段/150 过孔 DRC passed）、`08b_geometry_check.json`（keepoutHits 0 / minClearance 8.57）、`11b_silkscreen_check.json`（重叠 0）、`netlist_compare.json`（57 网络/242 引脚/89 器件差异 0）。

### EXP-20261231-02 换直插 47µH 电感先查 ATTRMATCHCODE；大封装直插件要同步改板框/布局脚本
- 模块/场景：L1 换 47µH 直插、D13 换 SB560 直插；试了 XR3726T470MVL5（C22447245，2.5A/Isat5A）会触发 `ATTRMATCHCODE`（清属性无效），换 SL1010T-470K-N（C280652，2.3A，`IND-TH_BD11.5-P5.00-D0.8`）后四页 ERC 0。
- 结论/做法：直插 DO-201AD 竖放占用 234×636mil、直插工字电感占 461×461mil，顶部单排宽度超 50mm 后必须把板框从 50×56 加高到 50×60mm（1968×2362mil），并同步改 `15_pcb_onboard_layout.js`、`07_pour_drc.js`、`11b_silkscreen_check.js` 的板框/铺铜/边界值；换封装后 `importChanges` 会重置 L1/D13 坐标，需重跑布局+重布+重查丝印。
- 验证：`07_pour_drc.json`、`08_verify_pcb.json`（1415 段/146 过孔 DRC passed 0）、`08b_geometry_check.json`（keepoutHits 0 / minClearance 8.46）、`11b_silkscreen_check.json`（55 条重叠 0）、`netlist_compare.json`（57 网络/242 引脚/89 器件差异 0）。
