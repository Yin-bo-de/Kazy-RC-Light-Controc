// 校验四页原理图 ERC、导出网表文本
const out = { pages: [], drc: {}, exports: {} };
const pages = [
  { name: 'P1', uuid: '56f90350801ebd74' },
  { name: 'P2', uuid: 'a22a98a243fc8099' },
  { name: 'P3', uuid: 'c705b5d82750b93a' },
  { name: 'P4', uuid: '512c74a6f94bcbb0' },
];
const evDir = '/Users/yinbo/AI_Project/light-control/hardware/evidence_v2/';
for (const p of pages) {
  const rec = { name: p.name, uuid: p.uuid };
  try {
    rec.tab = await eda.dmt_EditorControl.openDocument(p.uuid);
    rec.ready = await eda.dmt_EditorControl.waitForDocumentReady(p.uuid, 20000);
  } catch (e) { rec.openErr = String(e && e.message || e); }
  try { rec.consistent = await eda.sch_Document.waitForAllDocsConsistent({ timeoutMs: 20000 }); }
  catch (e) { rec.consErr = String(e && e.message || e); }
  try {
    const drc = await eda.sch_Drc.check(true, false, true);
    const arr = Array.isArray(drc) ? drc : [];
    rec.drc = arr.map(g => ({ type: g.type, rule: g.rule, count: (g.primitives || []).length,
      sample: (g.primitives || []).slice(0, 5) }));
  } catch (e) { rec.drcErr = String(e && e.message || e); }
  out.pages.push(rec);
}
try {
  const txt = await eda.sch_Netlist.getNetlist('Protel2');
  out.exports.netlistTextLen = txt ? txt.length : 0;
  if (txt) {
    const blob = new Blob([txt], { type: 'text/plain' });
    out.exports.netlistTextSaved = await eda.sys_FileSystem.saveFileToFileSystem(evDir + 'sch_netlist_protel2.txt', blob);
  }
} catch (e) { out.exports.netlistTextErr = String(e && e.message || e); }
return out;
