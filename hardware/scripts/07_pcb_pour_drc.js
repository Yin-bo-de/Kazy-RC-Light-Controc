// 底层 GND 铺铜、重建覆铜并执行 DRC
const pcbUuid = 'fcd7eca6b4cabf6a';
await eda.dmt_EditorControl.openDocument(pcbUuid);
await eda.dmt_EditorControl.waitForDocumentReady(pcbUuid, 30000);
const out = {};
// 板内缩进 20mil 铺 GND 实心铜
try {
  const poly = eda.pcb_MathPolygon.createComplexPolygon([['R', 20, 2933, 3897, 2913, 0, 0]]);
  const pour = await eda.pcb_PrimitivePour.create('GND', 2, poly, 'solid', false, 'GND_PLANE', 0, 10, false);
  out.pourId = pour.getState_PrimitiveId();
  out.pourNet = pour.getState_Net();
  out.pourLayer = pour.getState_Layer();
} catch (e) { out.pourErr = String(e && e.message || e); }
try {
  const poured = await eda.pcb_PrimitivePour.rebuildAllCopperRegions();
  out.pouredCount = (poured || []).length;
  out.poured = (poured || []).map(p => ({ id: p.getState_PrimitiveId ? p.getState_PrimitiveId() : null, keys: Object.keys(p).slice(0,10) }));
} catch (e) { out.rebuildErr = String(e && e.message || e); }
try { out.save = await eda.pcb_Document.save(); } catch (e) { out.saveErr = String(e && e.message || e); }
try {
  const drc = await eda.pcb_Drc.check(true, false, true);
  const res = await eda.pcb_Drc.getDrcResult();
  out.drc = Array.isArray(drc) ? drc.map(g => ({ type: g.type, rule: g.rule, count: (g.primitives || []).length })) : drc;
  out.state = res.state;
  out.total = res.totalCount;
  out.failed = res.failedItems;
  const byRule = {};
  for (const v of (res.violations || [])) {
    const k = v.ruleName + ' | ' + v.errorType;
    byRule[k] = (byRule[k] || 0) + 1;
  }
  out.byRule = byRule;
  out.sample = (res.violations || []).slice(0, 12);
} catch (e) { out.drcErr = String(e && e.message || e); }
return out;
