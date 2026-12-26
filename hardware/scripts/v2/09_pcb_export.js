// 导出 v2 PCB 制造文件：Gerber/钻孔、BOM、坐标、PDF、STEP、网表
const pcbUuid = '9f7935d76087a109';
await eda.dmt_EditorControl.openDocument(pcbUuid);
await eda.dmt_EditorControl.waitForDocumentReady(pcbUuid, 30000);
const fabDir = '/Users/yinbo/AI_Project/light-control/hardware/fabrication/';
const out = {};
async function saveFile(tag, file, path) {
  if (!file) { out[tag] = { err: 'undefined file' }; return; }
  const ok = await eda.sys_FileSystem.saveFileToFileSystem(path, file);
  out[tag] = { name: file.name, size: file.size, path, ok };
}
try { await saveFile('gerber', await eda.pcb_ManufactureData.getGerberFile('light-control-gerber'), fabDir + 'light-control-gerber.zip'); }
catch (e) { out.gerberErr = String(e && e.message || e); }
try { await saveFile('bom', await eda.pcb_ManufactureData.getBomFile('light-control-pcb-bom', 'csv'), fabDir + 'light-control-pcb-bom.csv'); }
catch (e) { out.bomErr = String(e && e.message || e); }
try { await saveFile('pick', await eda.pcb_ManufactureData.getPickAndPlaceFile('light-control-pick-and-place', 'csv', 'mm'), fabDir + 'light-control-pick-and-place.csv'); }
catch (e) { out.pickErr = String(e && e.message || e); }
try { await saveFile('step', await eda.pcb_ManufactureData.get3DFile('light-control-pcb-3d', 'step'), fabDir + 'light-control-pcb.step'); }
catch (e) { out.stepErr = String(e && e.message || e); }
try { await saveFile('netlist', await eda.pcb_ManufactureData.getNetlistFile('light-control-pcb-netlist', 'Protel2'), fabDir + 'light-control-pcb-netlist.net'); }
catch (e) { out.netlistErr = String(e && e.message || e); }
try { await saveFile('pdf', await eda.pcb_ManufactureData.getPdfFile('light-control-pcb-pdf'), fabDir + 'light-control-pcb.pdf'); }
catch (e) { out.pdfErr = String(e && e.message || e); }
return out;
