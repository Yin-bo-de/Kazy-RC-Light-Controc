// 校验 v3 PCB：网表导出、线宽统计、DRC、器件/焊盘数量
const pcbUuid = '3bbd9d6805364a0a';
await eda.dmt_EditorControl.openDocument(pcbUuid);
await eda.dmt_EditorControl.waitForDocumentReady(pcbUuid, 30000);
const evDir = '/Users/yinbo/AI_Project/light-control/hardware/evidence_v3/';
const out = {};
try {
  const f = await eda.pcb_ManufactureData.getNetlistFile('v3-pcb-netlist', 'Protel2');
  out.netlistFile = f ? { name: f.name, size: f.size } : null;
  if (f) out.netlistSaved = await eda.sys_FileSystem.saveFileToFileSystem(evDir + 'pcb_netlist_protel2.net', f);
} catch (e) { out.netlistErr = String(e && e.message || e); }
const lines = await eda.pcb_PrimitiveLine.getAll();
const vias = await eda.pcb_PrimitiveVia.getAll();
out.lineCount = lines.length; out.viaCount = vias.length;
const byNetWidth = {};
for (const l of lines) {
  const k = (l.net || '') + '@' + l.lineWidth;
  byNetWidth[k] = (byNetWidth[k] || 0) + 1;
}
out.widths = byNetWidth;
const comps = await eda.pcb_PrimitiveComponent.getAll();
out.compCount = comps.length;
out.des = comps.map(c => c.getState_Designator()).sort();
let padCount = 0;
for (const c of comps) { const pads = await eda.pcb_PrimitiveComponent.getAllPinsByPrimitiveId(c.getState_PrimitiveId()); padCount += pads.length; }
out.padCount = padCount;
try {
  const res = await eda.pcb_Drc.check(true, false, true).then(() => eda.pcb_Drc.getDrcResult());
  out.drc = { state: res.state, total: res.totalCount, failedItems: res.failedItems };
  const byRule = {};
  for (const v of (res.violations || [])) { const k = v.ruleName + ' | ' + v.errorType; byRule[k] = (byRule[k] || 0) + 1; }
  out.drc.byRule = byRule;
} catch (e) { out.drcErr = String(e && e.message || e); }
try {
  const pours = await eda.pcb_PrimitivePour.getAll();
  out.pours = (pours || []).map(p => ({ net: p.getState_Net ? p.getState_Net() : p.net, layer: p.getState_Layer ? p.getState_Layer() : p.layer }));
} catch (e) { out.pourErr = String(e && e.message || e); }
return out;
