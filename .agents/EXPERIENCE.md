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
