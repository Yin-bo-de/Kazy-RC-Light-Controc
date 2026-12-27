// 创建 v3 工程并回读初始文档树（异步文档可能产生重复 Board，后续清理）
const out = {};
const projectName = 'light-control-v3';
const projectUuid = await eda.dmt_Project.createProject(
  projectName, projectName, undefined, undefined,
  'RC 攀爬车灯控板 v3（ESP32-C3 SuperMini，50×50 贴片）', undefined, 'eprj3');
if (!projectUuid) return { ok: false, error: 'createProject 返回 undefined' };
out.projectUuid = projectUuid;
out.opened = await eda.dmt_Project.openProject(projectUuid);
out.ready = await eda.dmt_Project.waitForReady(projectUuid, 30000);
await new Promise(r => eda.sys_Timer.setTimeoutTimer('v3-wait-docs-' + Math.random(), 2500, r));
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
