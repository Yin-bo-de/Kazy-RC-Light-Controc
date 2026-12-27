// 导出 v3 原理图 BOM、网表、PDF 打包
const fabDir = '/Users/yinbo/AI_Project/light-control/hardware/fabrication/';
const evDir = '/Users/yinbo/AI_Project/light-control/hardware/evidence_v3/';
const out = {};
try {
  const f = await eda.sch_ManufactureData.getBomFile('light-control-bom', 'csv');
  out.bom = f ? { name: f.name, size: f.size } : null;
  if (f) out.bomSaved = await eda.sys_FileSystem.saveFileToFileSystem(fabDir + 'light-control-bom.csv', f);
} catch (e) { out.bomErr = String(e && e.message || e); }
try {
  const f = await eda.sch_ManufactureData.getNetlistFile('light-control-netlist', 'Protel2');
  out.netlist = f ? { name: f.name, size: f.size } : null;
  if (f) out.netlistSaved = await eda.sys_FileSystem.saveFileToFileSystem(fabDir + 'light-control-netlist.net', f);
} catch (e) { out.netlistErr = String(e && e.message || e); }
try {
  const txt = await eda.sch_Netlist.getNetlist('Protel2');
  out.netlistTextLen = txt ? txt.length : 0;
  if (txt) {
    const blob = new Blob([txt], { type: 'text/plain' });
    out.netlistTextSaved = await eda.sys_FileSystem.saveFileToFileSystem(evDir + 'sch_netlist_protel2.txt', blob);
  }
} catch (e) { out.netlistTextErr = String(e && e.message || e); }
try {
  const pdf = await eda.sch_ManufactureData.getExportDocumentFile('light-control-schematic', 'PDF', undefined, 'All Schematic', undefined);
  out.pdf = pdf ? { name: pdf.name, size: pdf.size } : null;
  if (pdf) out.pdfSaved = await eda.sys_FileSystem.saveFileToFileSystem(fabDir + 'light-control-schematic.zip', pdf);
} catch (e) { out.pdfErr = String(e && e.message || e); }
return out;
