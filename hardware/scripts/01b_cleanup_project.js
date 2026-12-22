const out = {};
out.schRenamed = await eda.dmt_Schematic.modifySchematicName('d09bbdc74786ffca', 'light-control');
out.boardDeleted = await eda.dmt_Board.deleteBoard('Board1_1');
await eda.dmt_Project.waitForReady(undefined, 10000);
const schs0 = await eda.dmt_Schematic.getAllSchematicsInfo();
out.schAfterBoardDel = schs0.map(s=>({uuid:s.uuid,name:s.name,parent:s.parentBoardName}));
for (const s of schs0) {
  if (s.uuid === '6200a689fa9a1082') {
    out.schDeleted = await eda.dmt_Schematic.deleteSchematic(s.uuid);
    await eda.dmt_Project.waitForReady(undefined, 10000);
  }
}
const pcbs0 = await eda.dmt_Pcb.getAllPcbsInfo();
out.pcbsAfter = pcbs0.map(p=>({uuid:p.uuid,name:p.name,parent:p.parentBoardName}));
for (const p of pcbs0) {
  if (p.uuid === '627517ecca5bef37') {
    out.pcbDeleted = await eda.dmt_Pcb.deletePcb(p.uuid);
    await eda.dmt_Project.waitForReady(undefined, 10000);
  }
}
const boards = await eda.dmt_Board.getAllBoardsInfo();
const schs = await eda.dmt_Schematic.getAllSchematicsInfo();
const pcbs = await eda.dmt_Pcb.getAllPcbsInfo();
const pages = await eda.dmt_Schematic.getAllSchematicPagesInfo();
out.final = {
  boards: boards.map(b=>({name:b.name, sch:{uuid:b.schematic.uuid,name:b.schematic.name}, pcb:{uuid:b.pcb.uuid,name:b.pcb.name}})),
  schs: schs.map(s=>({uuid:s.uuid,name:s.name,parent:s.parentBoardName,pages:s.page.map(p=>({uuid:p.uuid,name:p.name}))})),
  pcbs: pcbs.map(p=>({uuid:p.uuid,name:p.name,parent:p.parentBoardName})),
  pages: pages.map(p=>({uuid:p.uuid,name:p.name,parent:p.parentSchematicUuid})),
};
return out;
