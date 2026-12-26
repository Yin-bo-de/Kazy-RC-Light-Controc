const out = {};
await eda.dmt_Project.waitForReady(undefined, 5000);
out.boardRenamed = await eda.dmt_Board.modifyBoardName('Board1', 'light-control');
out.schRenamed = await eda.dmt_Schematic.modifySchematicName('0badf0be59477d28', 'light-control-sch');
out.pcbRenamed = await eda.dmt_Pcb.modifyPcbName('9f7935d76087a109', 'light-control-pcb');
const want = [['56f90350801ebd74','POWER'],['a22a98a243fc8099','MCU'],['c705b5d82750b93a','INPUT'],['512c74a6f94bcbb0','OUTPUT']];
out.pageRenames = [];
for (const [uuid, name] of want) {
  out.pageRenames.push({ uuid, name, ok: await eda.dmt_Schematic.modifySchematicPageName(uuid, name) });
}
out.boardDel = await eda.dmt_Board.deleteBoard('Board1_1');
await eda.dmt_Project.waitForReady(undefined, 10000);
const schs0 = await eda.dmt_Schematic.getAllSchematicsInfo();
for (const s of schs0) if (s.uuid === '08b36c54f8529886') out.schDel = await eda.dmt_Schematic.deleteSchematic(s.uuid);
const pcbs0 = await eda.dmt_Pcb.getAllPcbsInfo();
for (const p of pcbs0) if (p.uuid === '43d9d9f76b1a082b') out.pcbDel = await eda.dmt_Pcb.deletePcb(p.uuid);
await eda.dmt_Project.waitForReady(undefined, 10000);
const boards = await eda.dmt_Board.getAllBoardsInfo();
const schs = await eda.dmt_Schematic.getAllSchematicsInfo();
const pcbs = await eda.dmt_Pcb.getAllPcbsInfo();
const pages = await eda.dmt_Schematic.getAllSchematicPagesInfo();
out.final = {
  boards: (boards||[]).map(b=>({name:b.name, sch:b.schematic&&{uuid:b.schematic.uuid,name:b.schematic.name}, pcb:b.pcb&&{uuid:b.pcb.uuid,name:b.pcb.name}})),
  schs: (schs||[]).map(s=>({uuid:s.uuid,name:s.name,parent:s.parentBoardName,pages:(s.page||[]).map(p=>({uuid:p.uuid,name:p.name}))})),
  pcbs: (pcbs||[]).map(p=>({uuid:p.uuid,name:p.name,parent:p.parentBoardName})),
  pages: (pages||[]).map(p=>({uuid:p.uuid,name:p.name,parent:p.parentSchematicUuid})),
};
return out;
