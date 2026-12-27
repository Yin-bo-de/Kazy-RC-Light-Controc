// 布线后检查：DRC、走线/过孔数量与线宽分布
const pcbUuid = '3bbd9d6805364a0a';
await eda.dmt_EditorControl.openDocument(pcbUuid);
await eda.dmt_EditorControl.waitForDocumentReady(pcbUuid, 30000);
const out = {};
try {
  const res = await eda.pcb_Drc.check(true, false, true).then(() => eda.pcb_Drc.getDrcResult());
  out.state = res.state; out.total = res.totalCount; out.failedItems = res.failedItems;
  const byRule = {};
  for (const v of (res.violations || [])) { const k = v.ruleName + ' | ' + v.errorType; byRule[k] = (byRule[k] || 0) + 1; }
  out.byRule = byRule;
  out.sample = (res.violations || []).slice(0, 15);
} catch (e) { out.drcErr = String(e && e.message || e); }
const lines = await eda.pcb_PrimitiveLine.getAll();
const vias = await eda.pcb_PrimitiveVia.getAll();
out.lineCount = (lines || []).length;
out.viaCount = (vias || []).length;
const widths = {};
for (const l of (lines || [])) { const k = (l.net || '') + '@' + l.lineWidth; widths[k] = (widths[k] || 0) + 1; }
out.widths = widths;
return out;
