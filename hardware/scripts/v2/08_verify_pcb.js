// 校验 PCB：网表导出、线宽统计、板框/安装孔/禁布区、焊盘数
const pcbUuid = '9f7935d76087a109';
await eda.dmt_EditorControl.openDocument(pcbUuid);
await eda.dmt_EditorControl.waitForDocumentReady(pcbUuid, 30000);
const evDir = '/Users/yinbo/AI_Project/light-control/hardware/evidence_v2/';
const out = {};
try {
  const f = await eda.pcb_ManufactureData.getNetlistFile('v2-pcb-netlist', 'Protel2');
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
// pads count
let padCount = 0;
for (const c of comps) { const pads = await eda.pcb_PrimitiveComponent.getAllPinsByPrimitiveId(c.getState_PrimitiveId()); padCount += pads.length; }
out.padCount = padCount;
return out;
