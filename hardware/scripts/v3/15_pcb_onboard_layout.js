// 2026-12-31 板上 LM2596T 版布局：L1 47uH 直插 + D13 SB560 直插，板框 1968 x 2362 mil（50 x 60mm）
// 原 84 器件位置不变；去掉旧 U5 排针后，在新增顶部电源区放置 U5/L1/D13/C15/C16/C17
const out = { errors: [], cleanup: {} };
const W = 1968, H = 2362; // mil = 50 x 60mm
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
const place = {"C1":{"r":0,"x":1044,"y":166},"C10":{"r":0,"x":1063,"y":680},"C11":{"r":0,"x":1253,"y":680},"C12":{"r":0,"x":1443,"y":680},"C13":{"r":0,"x":1063,"y":980},"C14":{"r":0,"x":1253,"y":980},"C15":{"x":204,"y":1775,"r":0},"C16":{"x":204,"y":2022,"r":0},"C17":{"x":1762.7,"y":2022,"r":0},"C2":{"r":0,"x":1710,"y":1144},"C3":{"r":0,"x":1710,"y":1002},"C4":{"r":0,"x":1710,"y":860},"C5":{"r":0,"x":1404,"y":166},"C6":{"r":0,"x":750,"y":1006},"C7":{"r":0,"x":750,"y":1126},"C8":{"r":0,"x":1260,"y":1165},"C9":{"r":0,"x":1685,"y":1580.6},"D1":{"r":90,"x":1648,"y":638},"D10":{"r":0,"x":154,"y":1625},"D11":{"r":0,"x":722,"y":102.5},"D12":{"r":0,"x":362,"y":1623},"D13":{"x":966.7,"y":2022,"r":270},"F1":{"r":0,"x":1033,"y":1628},"F2":{"r":0,"x":388,"y":144},"J_ESC":{"r":270,"x":1900,"y":1377.9},"J_OUT1":{"r":0,"x":168,"y":350},"J_OUT2":{"r":0,"x":168,"y":510},"J_OUT3":{"r":0,"x":168,"y":670},"J_OUT4":{"r":0,"x":168,"y":830},"J_OUT5":{"r":0,"x":168,"y":990},"J_OUT6":{"r":0,"x":168,"y":1150},"J_OUT7":{"r":0,"x":168,"y":1310},"J_OUT8":{"r":0,"x":168,"y":1470},"J_RX2":{"r":270,"x":1900,"y":1019.1},"J_RX_SIG":{"r":270,"x":1900,"y":238.25},"J_SERVO":{"r":270,"x":1900,"y":660.3},"L1":{"x":1336.3,"y":2022,"r":0},"Q1":{"r":0,"x":360,"y":350},"Q2":{"r":0,"x":360,"y":510},"Q3":{"r":0,"x":360,"y":670},"Q4":{"r":0,"x":360,"y":830},"Q5":{"r":0,"x":360,"y":990},"Q6":{"r":0,"x":360,"y":1150},"Q7":{"r":0,"x":360,"y":1310},"Q8":{"r":0,"x":360,"y":1470},"Q9":{"r":0,"x":1710,"y":1378},"R1":{"r":0,"x":1443,"y":890},"R10":{"r":180,"x":520,"y":470},"R11":{"r":180,"x":520,"y":630},"R12":{"r":180,"x":520,"y":790},"R13":{"r":180,"x":520,"y":950},"R14":{"r":180,"x":520,"y":1110},"R15":{"r":180,"x":520,"y":1270},"R16":{"r":180,"x":520,"y":1430},"R17":{"r":0,"x":520,"y":390},"R18":{"r":0,"x":520,"y":550},"R19":{"r":0,"x":520,"y":710},"R2":{"r":0,"x":1443,"y":980},"R20":{"r":0,"x":520,"y":870},"R21":{"r":0,"x":520,"y":1030},"R22":{"r":0,"x":520,"y":1190},"R23":{"r":0,"x":520,"y":1350},"R24":{"r":0,"x":520,"y":1510},"R25":{"r":0,"x":1063,"y":590},"R26":{"r":0,"x":1253,"y":590},"R27":{"r":0,"x":1443,"y":590},"R28":{"r":0,"x":1063,"y":890},"R29":{"r":0,"x":1253,"y":890},"R3":{"r":0,"x":1443,"y":1070},"R30":{"r":0,"x":1063,"y":770},"R31":{"r":0,"x":1253,"y":770},"R32":{"r":0,"x":1443,"y":770},"R33":{"r":0,"x":1063,"y":1070},"R34":{"r":0,"x":1253,"y":1070},"R35":{"r":0,"x":1685,"y":1668},"R4":{"r":0,"x":1063,"y":1165},"R5":{"r":0,"x":1443,"y":1165},"R6":{"r":0,"x":518,"y":1668},"R7":{"r":0,"x":518,"y":1580},"R8":{"r":0,"x":722,"y":222},"R9":{"r":180,"x":520,"y":310},"TP1":{"r":0,"x":1668,"y":390},"TP2":{"r":0,"x":1668,"y":250},"TP3":{"r":0,"x":1668,"y":110},"U1":{"r":0,"x":1259,"y":1030},"U2":{"r":270,"x":750,"y":750},"U3":{"r":270,"x":750,"y":1426},"U4":{"r":0,"x":1260,"y":1380},"U5":{"x":613.8,"y":2022,"r":0}};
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
// 2) 板框 50mm x 56mm = 1968 x 2205 mil
try {
  const outlinePoly = eda.pcb_MathPolygon.createPolygon(['R', 0, H, W, H, 0, 0]);
  const outline = await eda.pcb_PrimitivePolyline.create('', 11, outlinePoly, 10, false);
  out.outlineId = outline.getState_PrimitiveId();
} catch (e) { out.errors.push('outline: ' + String(e && e.message || e)); }
// 3) 2×M2.5 安装孔（NPTH，孔径 2.7mm=106mil，焊盘 4.0mm=157mil），左下 + 右上对角
const holes = [[108, 93], [1860, H - 93]];
out.holes = [];
for (const [hx, hy] of holes) {
  try {
    const pad = await eda.pcb_PrimitivePad.create(12, '', hx, hy, 0, ['ELLIPSE', 157, 157], '', ['ROUND', 106],
      0, 0, 0, false, 0, undefined, null, null, false);
    out.holes.push(pad.getState_PrimitiveId());
  } catch (e) { out.errors.push('hole: ' + String(e && e.message || e)); }
}
// 4) 天线端禁布区：U1 中心 (1259,1030)，相对 -250..+250, -700..-490 → x 1009~1509, y 330~540（U1 位置未变）
try {
  const keepPoly = eda.pcb_MathPolygon.createComplexPolygon([['R', 1009, 540, 500, 210, 0, 0]]);
  const region = await eda.pcb_PrimitiveRegion.create(12, keepPoly, [5, 6, 7], 'ANT_KEEPOUT', 8, false);
  out.keepoutId = region.getState_PrimitiveId();
} catch (e) { out.errors.push('keepout: ' + String(e && e.message || e)); }
out.saved = await eda.pcb_Document.save();
const comps2 = await eda.pcb_PrimitiveComponent.getAll();
out.moved = comps2.filter(c => ['U5','L1','D13','C15','C16','C17'].includes(c.getState_Designator())).map(c => ({ d: c.getState_Designator(), x: c.getState_X(), y: c.getState_Y(), r: c.getState_Rotation(), fp: (c.getState_Footprint()||{}).name }));
out.compCount = comps2.length;
out.ok = out.errors.length === 0;
return out;
