// 打开 v3 PCB，设置 2 层铜箔，从原理图导入器件并回读器件/焊盘信息
const out = {};
const pcbUuid = '3bbd9d6805364a0a';
const schUuid = 'ae3eb0e1b075e674';
out.tab = await eda.dmt_EditorControl.openDocument(pcbUuid);
out.ready = await eda.dmt_EditorControl.waitForDocumentReady(pcbUuid, 30000);
out.layers = await eda.pcb_Layer.setTheNumberOfCopperLayers(2);
out.imported = await eda.pcb_Document.importChanges(schUuid, true);
await eda.pcb_Document.save();

const comps = await eda.pcb_PrimitiveComponent.getAll();
out.compCount = comps.length;
out.comps = [];
for (const c of comps) {
  const pid = c.getState_PrimitiveId();
  const pads = await eda.pcb_PrimitiveComponent.getAllPinsByPrimitiveId(pid);
  out.comps.push({
    des: c.getState_Designator(),
    pid,
    x: c.getState_X(),
    y: c.getState_Y(),
    layer: c.getState_Layer(),
    rot: c.getState_Rotation(),
    fp: c.getState_Footprint ? c.getState_Footprint() : null,
    pads: pads.map(p => ({
      n: p.padNumber, x: p.x, y: p.y, rot: p.rotation, pad: p.pad, net: p.net,
      hole: p.hole, layer: p.layer, pid: p.primitiveId,
    })),
  });
}
out.boards = await eda.pcb_Net.getAllNets().then(ns => (ns || []).map(n => n.name || n.net || n)).catch(e => String(e && e.message || e));
return out;
