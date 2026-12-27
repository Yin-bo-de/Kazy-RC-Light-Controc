// 单独导出 v3 PCB PDF（避免与其它导出同 invoke 卡死）
const pcbUuid = '3bbd9d6805364a0a';
await eda.dmt_EditorControl.openDocument(pcbUuid);
await eda.dmt_EditorControl.waitForDocumentReady(pcbUuid, 30000);
const fabDir = '/Users/yinbo/AI_Project/light-control/hardware/fabrication/';
const out = {};
const pdf = await eda.pcb_ManufactureData.getPdfFile('light-control-pcb-pdf');
out.pdf = pdf ? { name: pdf.name, size: pdf.size } : null;
if (pdf) out.saved = await eda.sys_FileSystem.saveFileToFileSystem(fabDir + 'light-control-pcb.pdf', pdf);
return out;
