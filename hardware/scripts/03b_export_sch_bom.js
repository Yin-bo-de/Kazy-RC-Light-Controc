const out = {};
try {
  const f = await eda.sch_ManufactureData.getBomFile('light-control-bom', 'csv');
  out.file = f ? { name: f.name, size: f.size } : null;
  if (f) out.saved = await eda.sys_FileSystem.saveFileToFileSystem('/Users/yinbo/AI_Project/light-control/hardware/fabrication/light-control-bom.csv', f);
} catch (e) { out.err = String(e && e.message || e); }
return out;
