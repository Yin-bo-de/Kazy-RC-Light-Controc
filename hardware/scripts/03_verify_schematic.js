// 打开四页原理图，等待画布一致，执行 ERC，导出网表与原理图 PDF
const out = { pages: [], drc: {}, exports: {} };
const pages = [
  { name: 'POWER', uuid: '9382cf1c74c1d01b' },
  { name: 'MCU', uuid: '33412d4deac22b44' },
  { name: 'INPUT', uuid: 'f84893ee0ed3ac38' },
  { name: 'OUTPUT', uuid: '81733b516b0f4f01' },
];
const fabDir = '/Users/yinbo/AI_Project/light-control/hardware/fabrication/';
const evDir = '/Users/yinbo/AI_Project/light-control/hardware/evidence/';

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

// 汇总所有页 DRC
try {
  const all = await eda.sch_Drc.check(true, false, true);
  out.drc.all = Array.isArray(all) ? all.map(g => ({ type: g.type, rule: g.rule, count: (g.primitives || []).length,
    sample: (g.primitives || []).slice(0, 8) })) : all;
} catch (e) { out.drcErr = String(e && e.message || e); }

// 网表导出（Protel2 便于核对连接，JLCEDA 供 PCB 导入核对）
try {
  const f = await eda.sch_ManufactureData.getNetlistFile('light-control-netlist', 'Protel2');
  out.exports.netlistFile = f ? { name: f.name, size: f.size } : null;
  if (f) out.exports.netlistSaved = await eda.sys_FileSystem.saveFileToFileSystem(fabDir + 'light-control-netlist.net', f);
} catch (e) { out.exports.netlistErr = String(e && e.message || e); }
try {
  const txt = await eda.sch_Netlist.getNetlist('Protel2');
  out.exports.netlistTextLen = txt ? txt.length : 0;
  if (txt) {
    const blob = new Blob([txt], { type: 'text/plain' });
    out.exports.netlistTextSaved = await eda.sys_FileSystem.saveFileToFileSystem(evDir + 'sch_netlist_protel2.txt', blob);
  }
} catch (e) { out.exports.netlistTextErr = String(e && e.message || e); }
try {
  const pdf = await eda.sch_ManufactureData.getExportDocumentFile('light-control-schematic', 'PDF', undefined, 'All Schematic', undefined);
  out.exports.pdf = pdf ? { name: pdf.name, size: pdf.size } : null;
  if (pdf) out.exports.pdfSaved = await eda.sys_FileSystem.saveFileToFileSystem(fabDir + 'light-control-schematic.pdf', pdf);
} catch (e) { out.exports.pdfErr = String(e && e.message || e); }

return out;
