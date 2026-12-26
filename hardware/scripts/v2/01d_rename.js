const out = {};
const projectUuid = 'd76d79312043cc64aa64174f6fac068da85db71cccb8e4a05d1454541cba83ce';
out.opened = await eda.dmt_Project.openProject(projectUuid);
out.ready = await eda.dmt_Project.waitForReady(projectUuid, 15000);
await new Promise(r => eda.sys_Timer.setTimeoutTimer('rename-delay-1', 800, r));
out.boardRenamed = await eda.dmt_Board.modifyBoardName('Board1', 'light-control');
out.schRenamed = await eda.dmt_Schematic.modifySchematicName('0badf0be59477d28', 'light-control-sch');
out.pcbRenamed = await eda.dmt_Pcb.modifyPcbName('9f7935d76087a109', 'light-control-pcb');
const want = [['56f90350801ebd74','POWER'],['a22a98a243fc8099','MCU'],['c705b5d82750b93a','INPUT'],['512c74a6f94bcbb0','OUTPUT']];
out.pageRenames = [];
for (const [uuid, name] of want) out.pageRenames.push({ uuid, name, ok: await eda.dmt_Schematic.modifySchematicPageName(uuid, name) });
await eda.dmt_Project.waitForReady(projectUuid, 10000);
const boards = await eda.dmt_Board.getAllBoardsInfo();
const schs = await eda.dmt_Schematic.getAllSchematicsInfo();
const pcbs = await eda.dmt_Pcb.getAllPcbsInfo();
out.final = {
  boards: (boards||[]).map(b=>({name:b.name, sch:b.schematic&&{uuid:b.schematic.uuid,name:b.schematic.name}, pcb:b.pcb&&{uuid:b.pcb.uuid,name:b.pcb.name}})),
  schs: (schs||[]).map(s=>({uuid:s.uuid,name:s.name,parent:s.parentBoardName,pages:(s.page||[]).map(p=>({uuid:p.uuid,name:p.name}))})),
  pcbs: (pcbs||[]).map(p=>({uuid:p.uuid,name:p.name,parent:p.parentBoardName})),
};
return out;
