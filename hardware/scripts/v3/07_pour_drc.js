// 底层 GND 铺铜、重建覆铜、保存并执行 DRC，统计走线与未连接
const pcbUuid = '3bbd9d6805364a0a';
await eda.dmt_EditorControl.openDocument(pcbUuid);
await eda.dmt_EditorControl.waitForDocumentReady(pcbUuid, 30000);
const out = {};
try {
  const existing = await eda.pcb_PrimitivePour.getAll();
  for (const p of existing) await eda.pcb_PrimitivePour.delete(p.getState_PrimitiveId());
  // 板框 1968x2205mil（50×56mm，板上 LM2596T 版），GND 铺铜内缩 20mil
  const poly = eda.pcb_MathPolygon.createComplexPolygon([['R', 20, 2185, 1928, 2165, 0, 0]]);
  const pour = await eda.pcb_PrimitivePour.create('GND', 2, poly, 'solid', false, 'GND_PLANE', 0, 10, false);
  out.pourId = pour.getState_PrimitiveId();
  const poured = await eda.pcb_PrimitivePour.rebuildAllCopperRegions();
  out.pouredCount = (poured || []).length;
} catch (e) { out.pourErr = String(e && e.message || e); }
try { out.save = await eda.pcb_Document.save(); } catch (e) { out.saveErr = String(e && e.message || e); }
try {
  const res = await eda.pcb_Drc.check(true, false, true).then(() => eda.pcb_Drc.getDrcResult());
  out.state = res.state; out.total = res.totalCount; out.failedItems = res.failedItems;
  const byRule = {};
  for (const v of (res.violations || [])) { const k = v.ruleName + ' | ' + v.errorType; byRule[k] = (byRule[k] || 0) + 1; }
  out.byRule = byRule;
  out.sample = (res.violations || []).slice(0, 12);
} catch (e) { out.drcErr = String(e && e.message || e); }
const lines = await eda.pcb_PrimitiveLine.getAll();
const vias = await eda.pcb_PrimitiveVia.getAll();
out.lineCount = (lines || []).length;
out.viaCount = (vias || []).length;
const widths = {};
for (const l of (lines || [])) { const k = (l.net || '') + '@' + l.lineWidth; widths[k] = (widths[k] || 0) + 1; }
out.widthSample = Object.entries(widths).slice(0, 20);
out.widths = widths;
return out;
