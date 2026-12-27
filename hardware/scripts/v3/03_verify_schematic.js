// 校验 v3 四页原理图 ERC、导出网表文本
const out = { pages: [], drc: {}, exports: {} };
const pages = [
  { name: 'POWER', uuid: '1490812c5c46fa9f' },
  { name: 'MCU', uuid: '2c6b4ea65f226bf1' },
  { name: 'INPUT', uuid: '14b4321d920c974c' },
  { name: 'OUTPUT', uuid: 'c5eb94096ddfb026' },
];
const evDir = '/Users/yinbo/AI_Project/light-control/hardware/evidence_v3/';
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
