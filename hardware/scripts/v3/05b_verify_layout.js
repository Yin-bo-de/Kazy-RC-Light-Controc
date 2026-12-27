// 回读 v3 布局后的器件/焊盘/网络，并跑一次布线前 DRC
const out = {};
const pcbUuid = '3bbd9d6805364a0a';
await eda.dmt_EditorControl.openDocument(pcbUuid);
await eda.dmt_EditorControl.waitForDocumentReady(pcbUuid, 30000);
const comps = await eda.pcb_PrimitiveComponent.getAll();
out.comps = [];
for (const c of comps) {
  const pid = c.getState_PrimitiveId();
  const pads = await eda.pcb_PrimitiveComponent.getAllPinsByPrimitiveId(pid);
  out.comps.push({
    des: c.getState_Designator(), x: c.getState_X(), y: c.getState_Y(), r: c.getState_Rotation(),
    pads: pads.map(p => ({ n: p.padNumber, x: p.x, y: p.y, w: p.pad && p.pad[1], h: p.pad && p.pad[2], net: p.net })),
  });
}
try {
  const res = await eda.pcb_Drc.check(true, false, true).then(() => eda.pcb_Drc.getDrcResult());
  out.drc = { state: res.state, total: res.totalCount, failedItems: res.failedItems, sample: (res.violations || []).slice(0, 10) };
} catch (e) { out.drcErr = String(e && e.message || e); }
return out;
