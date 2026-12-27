// 工作区复验：4 页原理图 ERC + PCB DRC/器件/走线/过孔
const out = { pages: [], drc: {} };
const pages = await eda.dmt_Schematic.getAllSchematicPagesInfo();
out.pagesInfo = (pages || []).map(p => ({ uuid: p.uuid, name: p.name, parent: p.parentSchematicUuid }));
for (const p of pages) {
  const rec = { name: p.name, uuid: p.uuid };
  try {
    rec.tab = await eda.dmt_EditorControl.openDocument(p.uuid);
    rec.ready = await eda.dmt_EditorControl.waitForDocumentReady(p.uuid, 20000);
    const drc = await eda.sch_Drc.check(true, false, true);
    rec.drc = Array.isArray(drc) ? drc.map(g => ({ type: g.type, rule: g.rule, count: (g.primitives || []).length })) : drc;
  } catch (e) { rec.err = String(e && e.message || e); }
  out.pages.push(rec);
}
const pcbs = await eda.dmt_Pcb.getAllPcbsInfo();
out.pcbs = (pcbs || []).map(p => ({ uuid: p.uuid, name: p.name }));
if (pcbs && pcbs.length) {
  const pcbUuid = pcbs[0].uuid;
  try {
    await eda.dmt_EditorControl.openDocument(pcbUuid);
    await eda.dmt_EditorControl.waitForDocumentReady(pcbUuid, 30000);
    const res = await eda.pcb_Drc.check(true, false, true).then(() => eda.pcb_Drc.getDrcResult());
    const comps = await eda.pcb_PrimitiveComponent.getAll();
    const lines = await eda.pcb_PrimitiveLine.getAll();
    const vias = await eda.pcb_PrimitiveVia.getAll();
    out.drc = { state: res.state, total: res.totalCount, failedItems: res.failedItems, compCount: comps.length, lineCount: lines.length, viaCount: vias.length };
  } catch (e) { out.drc.err = String(e && e.message || e); }
}
return out;
