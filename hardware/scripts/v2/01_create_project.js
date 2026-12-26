// 创建 v2 工程：8 路 2pin 输出、输入 3pin(ESC/SERVO/RX2)+1x4P 信号
const out = {};
const projectName = 'light-control-v2';
const projectUuid = await eda.dmt_Project.createProject(
  projectName, projectName, undefined, undefined, 'RC 攀爬车灯控板 v2（ESP32-C3 SuperMini）', undefined, 'eprj3');
if (!projectUuid) return { ok: false, error: 'createProject 返回 undefined' };
out.projectUuid = projectUuid;
out.opened = await eda.dmt_Project.openProject(projectUuid);
out.ready = await eda.dmt_Project.waitForReady(projectUuid, 30000);

let boards = await eda.dmt_Board.getAllBoardsInfo();
out.boards0 = (boards || []).map(b => ({ name: b.name, sch: b.schematic && b.schematic.uuid, pcb: b.pcb && b.pcb.uuid }));
if (!boards || !boards.length) {
  const schUuid = await eda.dmt_Schematic.createSchematic();
  const pcbUuid = await eda.dmt_Pcb.createPcb();
  await eda.dmt_Project.waitForReady(projectUuid, 10000);
  const boardName = await eda.dmt_Board.createBoard(schUuid, pcbUuid);
  await eda.dmt_Project.waitForReady(projectUuid, 10000);
  boards = await eda.dmt_Board.getAllBoardsInfo();
  out.createdFallback = { schUuid, pcbUuid, boardName };
}
const board = boards[0];
const schUuid = board.schematic.uuid;
const pcbUuid = board.pcb.uuid;
out.boardRenamed = await eda.dmt_Board.modifyBoardName(board.name, 'light-control');
out.schRenamed = await eda.dmt_Schematic.modifySchematicName(schUuid, 'light-control-sch');
out.pcbRenamed = await eda.dmt_Pcb.modifyPcbName(pcbUuid, 'light-control-pcb');
await eda.dmt_Project.waitForReady(projectUuid, 10000);

let pages = await eda.dmt_Schematic.getAllSchematicPagesInfo();
let ownPages = (pages || []).filter(p => p.parentSchematicUuid === schUuid);
if (ownPages.length >= 1) await eda.dmt_Schematic.modifySchematicPageName(ownPages[0].uuid, 'POWER');
for (let i = 1; i < 4; i++) {
  const pageUuid = await eda.dmt_Schematic.createSchematicPage(schUuid);
  out['pageUuid' + i] = pageUuid;
  await eda.dmt_Project.waitForReady(projectUuid, 10000);
}
pages = await eda.dmt_Schematic.getAllSchematicPagesInfo();
ownPages = (pages || []).filter(p => p.parentSchematicUuid === schUuid);
const wantNames = ['POWER', 'MCU', 'INPUT', 'OUTPUT'];
for (let i = 0; i < ownPages.length && i < wantNames.length; i++) {
  await eda.dmt_Schematic.modifySchematicPageName(ownPages[i].uuid, wantNames[i]);
}
await eda.dmt_Project.waitForReady(projectUuid, 10000);
pages = await eda.dmt_Schematic.getAllSchematicPagesInfo();
ownPages = (pages || []).filter(p => p.parentSchematicUuid === schUuid);

out.projectUuid = projectUuid;
out.boardName = 'light-control';
out.schUuid = schUuid;
out.schName = 'light-control-sch';
out.pcbUuid = pcbUuid;
out.pcbName = 'light-control-pcb';
out.pages = ownPages.map(p => ({ uuid: p.uuid, name: p.name }));
out.ok = true;
return out;
