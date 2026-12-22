// 自动布线（顶层/底层），GND 留给底层铺铜
const pcbUuid = 'fcd7eca6b4cabf6a';
await eda.dmt_EditorControl.openDocument(pcbUuid);
await eda.dmt_EditorControl.waitForDocumentReady(pcbUuid, 30000);
const out = {};
try {
  const res = await eda.pcb_Document.autoRouting({ layers: [1, 2], ignoreNets: ['GND'] });
  out.route = res ? { success: res.success, totalNetsCount: res.totalNetsCount, successNetsCount: res.successNetsCount,
    failedNets: res.failedNets, duration: res.duration } : res;
} catch (e) { out.routeErr = String(e && e.message || e); }
try { out.save = await eda.pcb_Document.save(); } catch (e) { out.saveErr = String(e && e.message || e); }
const lines = await eda.pcb_PrimitiveLine.getAll();
const vias = await eda.pcb_PrimitiveVia.getAll();
out.lineCount = (lines || []).length;
out.viaCount = (vias || []).length;
return out;
