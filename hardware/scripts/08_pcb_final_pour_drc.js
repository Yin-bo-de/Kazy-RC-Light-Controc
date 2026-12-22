// 添加底层 GND 覆铜并重建，保存并执行最终 DRC
const pcbUuid = 'fcd7eca6b4cabf6a';
await eda.dmt_EditorControl.openDocument(pcbUuid);
await eda.dmt_EditorControl.waitForDocumentReady(pcbUuid, 30000);
const out = {};
try {
  const existing = await eda.pcb_PrimitivePour.getAll();
  for (const p of existing) await eda.pcb_PrimitivePour.delete(p.getState_PrimitiveId());
  const poly = eda.pcb_MathPolygon.createComplexPolygon([['R', 20, 2933, 3897, 2913, 0, 0]]);
  const pour = await eda.pcb_PrimitivePour.create('GND', 2, poly, 'solid', false, 'GND_PLANE', 0, 10, false);
  out.pourId = pour.getState_PrimitiveId();
  const poured = await eda.pcb_PrimitivePour.rebuildAllCopperRegions();
  out.pouredCount = (poured || []).length;
} catch (e) { out.pourErr = String(e && e.message || e); }
out.save = await eda.pcb_Document.save();
const res = await eda.pcb_Drc.check(true, false, true).then(() => eda.pcb_Drc.getDrcResult());
out.state = res.state;
out.total = res.totalCount;
out.failedItems = res.failedItems;
const byRule = {};
for (const v of (res.violations || [])) { const k = v.ruleName + ' | ' + v.errorType; byRule[k] = (byRule[k] || 0) + 1; }
out.byRule = byRule;
out.sample = (res.violations || []).slice(0, 10);
return out;
