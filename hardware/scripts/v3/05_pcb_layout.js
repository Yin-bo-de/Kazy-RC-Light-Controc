// v3 PCB 紧凑布局：50mm x 44mm (1968 x 1732 mil)，2 层板，2×M2.5 对角安装孔，天线禁布区
// 2026-12-28 重排：取消外接灯电源后去掉底部空白，高度由 1968mil 压到 1732mil，全部 84 器件重排
const out = { errors: [], cleanup: {} };
const pcbUuid = '3bbd9d6805364a0a';
await eda.dmt_EditorControl.openDocument(pcbUuid);
await eda.dmt_EditorControl.waitForDocumentReady(pcbUuid, 30000);

// 0) 清理旧走线/过孔/铺铜/板框/安装孔/禁布区，保证脚本可重复执行
async function clean(name, getAllFn, deleteFn, filter) {
  try {
    const all = await getAllFn();
    const ids = (all || []).filter(filter || (() => true)).map(o => o.primitiveId || (o.getState_PrimitiveId && o.getState_PrimitiveId()));
    if (ids.length) await deleteFn(ids);
    out.cleanup[name] = ids.length;
  } catch (e) { out.errors.push('cleanup ' + name + ': ' + String(e && e.message || e)); }
}
await clean('lines', eda.pcb_PrimitiveLine.getAll, eda.pcb_PrimitiveLine.delete);
await clean('vias', eda.pcb_PrimitiveVia.getAll, eda.pcb_PrimitiveVia.delete);
await clean('pours', eda.pcb_PrimitivePour.getAll, eda.pcb_PrimitivePour.delete);
await clean('regions', eda.pcb_PrimitiveRegion.getAll, eda.pcb_PrimitiveRegion.delete);
await clean('outlines', eda.pcb_PrimitivePolyline.getAll, eda.pcb_PrimitivePolyline.delete, o => o.layer === 11);
// 只删独立安装孔焊盘：先收集所有器件焊盘 ID，避免误删插件器件（U1/排针）的通孔焊盘
const compPadIds = new Set();
try {
  const allComps0 = await eda.pcb_PrimitiveComponent.getAll();
  for (const c of allComps0) {
    const pins = await eda.pcb_PrimitiveComponent.getAllPinsByPrimitiveId(c.getState_PrimitiveId());
    for (const p of (pins || [])) compPadIds.add(p.primitiveId);
  }
} catch (e) { out.errors.push('collect pad ids: ' + String(e && e.message || e)); }
await clean('holes', eda.pcb_PrimitivePad.getAll, eda.pcb_PrimitivePad.delete, p => p.layer === 12 && !compPadIds.has(p.primitiveId));

// 1) 器件坐标（单位 mil；旋转角 0/90/180/270）
const place = {"J_OUT1":{"x":168,"y":350,"r":0},"J_OUT2":{"x":168,"y":510,"r":0},"J_OUT3":{"x":168,"y":670,"r":0},"J_OUT4":{"x":168,"y":830,"r":0},"J_OUT5":{"x":168,"y":990,"r":0},"J_OUT6":{"x":168,"y":1150,"r":0},"J_OUT7":{"x":168,"y":1310,"r":0},"J_OUT8":{"x":168,"y":1470,"r":0},"Q1":{"x":360,"y":350,"r":0},"Q2":{"x":360,"y":510,"r":0},"Q3":{"x":360,"y":670,"r":0},"Q4":{"x":360,"y":830,"r":0},"Q5":{"x":360,"y":990,"r":0},"Q6":{"x":360,"y":1150,"r":0},"Q7":{"x":360,"y":1310,"r":0},"Q8":{"x":360,"y":1470,"r":0},"R9":{"x":520,"y":310,"r":180},"R10":{"x":520,"y":470,"r":180},"R11":{"x":520,"y":630,"r":180},"R12":{"x":520,"y":790,"r":180},"R13":{"x":520,"y":950,"r":180},"R14":{"x":520,"y":1110,"r":180},"R15":{"x":520,"y":1270,"r":180},"R16":{"x":520,"y":1430,"r":180},"R17":{"x":520,"y":390,"r":0},"R18":{"x":520,"y":550,"r":0},"R19":{"x":520,"y":710,"r":0},"R20":{"x":520,"y":870,"r":0},"R21":{"x":520,"y":1030,"r":0},"R22":{"x":520,"y":1190,"r":0},"R23":{"x":520,"y":1350,"r":0},"R24":{"x":520,"y":1510,"r":0},"C1":{"x":1044,"y":166,"r":0},"C10":{"x":1063,"y":680,"r":0},"C11":{"x":1253,"y":680,"r":0},"C12":{"x":1443,"y":680,"r":0},"C13":{"x":1063,"y":980,"r":0},"C14":{"x":1253,"y":980,"r":0},"C2":{"x":1710,"y":1144,"r":0},"C3":{"x":1710,"y":1002,"r":0},"C4":{"x":1710,"y":860,"r":0},"C5":{"x":1404,"y":166,"r":0},"C6":{"x":750,"y":1006,"r":0},"C7":{"x":750,"y":1126,"r":0},"C8":{"x":1260,"y":1165,"r":0},"C9":{"x":1685,"y":1580.6,"r":0},"D1":{"x":1648,"y":638,"r":90},"D10":{"x":154,"y":1625,"r":0},"D11":{"x":722,"y":102.5,"r":0},"D12":{"x":362,"y":1623,"r":0},"F1":{"x":1033,"y":1628,"r":0},"F2":{"x":388,"y":144,"r":0},"J_ESC":{"x":1900,"y":1377.9,"r":270},"J_RX2":{"x":1900,"y":1019.1,"r":270},"J_RX_SIG":{"x":1900,"y":238.25,"r":270},"J_SERVO":{"x":1900,"y":660.3,"r":270},"Q9":{"x":1710,"y":1378,"r":0},"R1":{"x":1443,"y":890,"r":0},"R2":{"x":1443,"y":980,"r":0},"R25":{"x":1063,"y":590,"r":0},"R26":{"x":1253,"y":590,"r":0},"R27":{"x":1443,"y":590,"r":0},"R28":{"x":1063,"y":890,"r":0},"R29":{"x":1253,"y":890,"r":0},"R3":{"x":1443,"y":1070,"r":0},"R30":{"x":1063,"y":770,"r":0},"R31":{"x":1253,"y":770,"r":0},"R32":{"x":1443,"y":770,"r":0},"R33":{"x":1063,"y":1070,"r":0},"R34":{"x":1253,"y":1070,"r":0},"R35":{"x":1685,"y":1668,"r":0},"R4":{"x":1063,"y":1165,"r":0},"R5":{"x":1443,"y":1165,"r":0},"R6":{"x":518,"y":1668,"r":0},"R7":{"x":518,"y":1580,"r":0},"R8":{"x":722,"y":222,"r":0},"TP1":{"x":1668,"y":390,"r":0},"TP2":{"x":1668,"y":250,"r":0},"TP3":{"x":1668,"y":110,"r":0},"U1":{"x":1259,"y":1030,"r":0},"U2":{"x":750,"y":750,"r":270},"U3":{"x":750,"y":1426,"r":270},"U4":{"x":1260,"y":1380,"r":0},"U5":{"x":1373,"y":1615,"r":0}};
const comps = await eda.pcb_PrimitiveComponent.getAll();
const byDes = {};
for (const c of comps) byDes[c.getState_Designator()] = c;
for (const des of Object.keys(place)) {
  const c = byDes[des];
  if (!c) { out.errors.push('缺少器件 ' + des); continue; }
  const pp = place[des]; const x = pp.x, y = pp.y, r = pp.r;
  try {
    await eda.pcb_PrimitiveComponent.modify(c.getState_PrimitiveId(), { x, y, rotation: r });
  } catch (e) { out.errors.push(des + ': ' + String(e && e.message || e)); }
}
// 2) 板框 50mm x 44mm = 1968 x 1732 mil
try {
  const outlinePoly = eda.pcb_MathPolygon.createPolygon(['R', 0, 1732, 1968, 1732, 0, 0]);
  const outline = await eda.pcb_PrimitivePolyline.create('', 11, outlinePoly, 10, false);
  out.outlineId = outline.getState_PrimitiveId();
} catch (e) { out.errors.push('outline: ' + String(e && e.message || e)); }
// 3) 2×M2.5 安装孔（NPTH，孔径 2.7mm=106mil，焊盘 4.0mm=157mil），左下 + 右上对角
const holes = [[108, 93], [1860, 1732 - 93]];
out.holes = [];
for (const [hx, hy] of holes) {
  try {
    const pad = await eda.pcb_PrimitivePad.create(12, '', hx, hy, 0, ['ELLIPSE', 157, 157], '', ['ROUND', 106],
      0, 0, 0, false, 0, undefined, null, null, false);
    out.holes.push(pad.getState_PrimitiveId());
  } catch (e) { out.errors.push('hole: ' + String(e && e.message || e)); }
}
// 4) 天线端禁布区：U1 中心 (1259,1030)，相对 -250..+250, -700..-490 → x 1009~1509, y 330~540
try {
  const keepPoly = eda.pcb_MathPolygon.createComplexPolygon([['R', 1009, 540, 500, 210, 0, 0]]);
  const region = await eda.pcb_PrimitiveRegion.create(12, keepPoly, [5, 6, 7], 'ANT_KEEPOUT', 8, false);
  out.keepoutId = region.getState_PrimitiveId();
} catch (e) { out.errors.push('keepout: ' + String(e && e.message || e)); }
out.saved = await eda.pcb_Document.save();
// 5) 回读校验
const comps2 = await eda.pcb_PrimitiveComponent.getAll();
out.moved = comps2.map(c => ({ d: c.getState_Designator(), x: c.getState_X(), y: c.getState_Y(), r: c.getState_Rotation() }));
out.ok = out.errors.length === 0;
return out;
