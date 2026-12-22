// 创建正式工程 light-control（半离线 .eprj3 文件夹工程），重命名默认文档并创建 4 页原理图
const out = {};

const projectUuid = await eda.dmt_Project.createProject(
  'light-control', 'light-control', undefined, undefined, 'RC 攀爬车灯控板（ESP32-C3 SuperMini）', undefined, 'eprj3');
if (!projectUuid) return { ok: false, error: 'createProject 返回 undefined' };
out.projectUuid = projectUuid;

const opened = await eda.dmt_Project.openProject(projectUuid);
out.opened = opened;
out.ready = await eda.dmt_Project.waitForReady(projectUuid, 30000);

// 打开后默认会生成 Board1/Schematic1/PCB1，直接复用并重命名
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
out.boardNameOld = board.name;
out.boardRenamed = await eda.dmt_Board.modifyBoardName(board.name, 'light-control');
out.schRenamed = await eda.dmt_Schematic.modifySchematicName(schUuid, 'light-control');
out.pcbRenamed = await eda.dmt_Pcb.modifyPcbName(pcbUuid, 'light-control-pcb');
await eda.dmt_Project.waitForReady(projectUuid, 10000);

// 重命名第一页，并补足 4 页
let pages = await eda.dmt_Schematic.getAllSchematicPagesInfo();
out.pages0 = (pages || []).map(p => ({ uuid: p.uuid, name: p.name, parent: p.parentSchematicUuid }));
let ownPages = (pages || []).filter(p => p.parentSchematicUuid === schUuid);
if (ownPages.length >= 1) {
  await eda.dmt_Schematic.modifySchematicPageName(ownPages[0].uuid, 'POWER');
}
for (let i = 1; i < 4; i++) {
  const pageUuid = await eda.dmt_Schematic.createSchematicPage(schUuid);
  out['pageUuid' + i] = pageUuid;
  await eda.dmt_Project.waitForReady(projectUuid, 10000);
}
pages = await eda.dmt_Schematic.getAllSchematicPagesInfo();
ownPages = (pages || []).filter(p => p.parentSchematicUuid === schUuid);
// 按创建顺序（P1..P4）重命名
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
out.schName = 'light-control';
out.pcbUuid = pcbUuid;
out.pcbName = 'light-control-pcb';
out.pages = ownPages.map(p => ({ uuid: p.uuid, name: p.name }));
out.ok = true;
return out;
