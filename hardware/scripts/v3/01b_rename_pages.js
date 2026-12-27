// 重命名 Board/原理图/PCB，并补到 4 页原理图
const out = {};
const projectUuid = '8fbce3f5e4402cdddb8c0cb9278861199b511fa8553bf88c7fad845a14a980d4';
await eda.dmt_Project.openProject(projectUuid);
await eda.dmt_Project.waitForReady(projectUuid, 15000);
const schUuid = 'ae3eb0e1b075e674';
const pcbUuid = '3bbd9d6805364a0a';
out.boardRenamed = await eda.dmt_Board.modifyBoardName('Board1', 'light-control');
out.schRenamed = await eda.dmt_Schematic.modifySchematicName(schUuid, 'light-control-sch');
out.pcbRenamed = await eda.dmt_Pcb.modifyPcbName(pcbUuid, 'light-control-pcb');
out.newPages = [];
for (let i = 2; i <= 4; i++) {
  const pageUuid = await eda.dmt_Schematic.createSchematicPage(schUuid);
  out.newPages.push({ i, pageUuid });
  await eda.dmt_Project.waitForReady(projectUuid, 10000);
}
await new Promise(r => eda.sys_Timer.setTimeoutTimer('v3-wait-pages-' + Math.random(), 1500, r));
const boards = await eda.dmt_Board.getAllBoardsInfo();
const schs = await eda.dmt_Schematic.getAllSchematicsInfo();
const pcbs = await eda.dmt_Pcb.getAllPcbsInfo();
const pages = await eda.dmt_Schematic.getAllSchematicPagesInfo();
out.boards = (boards || []).map(b => ({ name: b.name, sch: b.schematic && { uuid: b.schematic.uuid, name: b.schematic.name }, pcb: b.pcb && { uuid: b.pcb.uuid, name: b.pcb.name } }));
out.schs = (schs || []).map(s => ({ uuid: s.uuid, name: s.name, parent: s.parentBoardName, pages: (s.page || []).map(p => ({ uuid: p.uuid, name: p.name })) }));
out.pcbs = (pcbs || []).map(p => ({ uuid: p.uuid, name: p.name, parent: p.parentBoardName }));
out.pages = (pages || []).map(p => ({ uuid: p.uuid, name: p.name, parent: p.parentSchematicUuid }));
out.ok = true;
return out;
