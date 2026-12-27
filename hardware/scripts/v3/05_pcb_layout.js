// v3 PCB 布局：50mm x 50mm (1968 x 1968 mil)，2 层板，2×M2.5 对角安装孔，天线禁布区
const out = { errors: [] };
const pcbUuid = '3bbd9d6805364a0a';
await eda.dmt_EditorControl.openDocument(pcbUuid);
await eda.dmt_EditorControl.waitForDocumentReady(pcbUuid, 30000);
const place = {"U1": {"x": 1259, "y": 1080, "r": 0}, "J_OUT1": {"x": 168, "y": 424, "r": 0}, "Q1": {"x": 360, "y": 424, "r": 0}, "R9": {"x": 520, "y": 384, "r": 180}, "R17": {"x": 520, "y": 464, "r": 0}, "J_OUT2": {"x": 168, "y": 584, "r": 0}, "Q2": {"x": 360, "y": 584, "r": 0}, "R10": {"x": 520, "y": 544, "r": 180}, "R18": {"x": 520, "y": 624, "r": 0}, "J_OUT3": {"x": 168, "y": 744, "r": 0}, "Q3": {"x": 360, "y": 744, "r": 0}, "R11": {"x": 520, "y": 704, "r": 180}, "R19": {"x": 520, "y": 784, "r": 0}, "J_OUT4": {"x": 168, "y": 904, "r": 0}, "Q4": {"x": 360, "y": 904, "r": 0}, "R12": {"x": 520, "y": 864, "r": 180}, "R20": {"x": 520, "y": 944, "r": 0}, "J_OUT5": {"x": 168, "y": 1064, "r": 0}, "Q5": {"x": 360, "y": 1064, "r": 0}, "R13": {"x": 520, "y": 1024, "r": 180}, "R21": {"x": 520, "y": 1104, "r": 0}, "J_OUT6": {"x": 168, "y": 1224, "r": 0}, "Q6": {"x": 360, "y": 1224, "r": 0}, "R14": {"x": 520, "y": 1184, "r": 180}, "R22": {"x": 520, "y": 1264, "r": 0}, "J_OUT7": {"x": 168, "y": 1384, "r": 0}, "Q7": {"x": 360, "y": 1384, "r": 0}, "R15": {"x": 520, "y": 1344, "r": 180}, "R23": {"x": 520, "y": 1424, "r": 0}, "J_OUT8": {"x": 168, "y": 1544, "r": 0}, "Q8": {"x": 360, "y": 1544, "r": 0}, "R16": {"x": 520, "y": 1504, "r": 180}, "R24": {"x": 520, "y": 1584, "r": 0}, "U2": {"x": 750, "y": 824, "r": 270}, "U3": {"x": 750, "y": 1500, "r": 270}, "U4": {"x": 1260, "y": 1430, "r": 0}, "C6": {"x": 750, "y": 1080, "r": 0}, "C7": {"x": 750, "y": 1200, "r": 0}, "C8": {"x": 1260, "y": 1215, "r": 0}, "R25": {"x": 1063, "y": 640, "r": 0}, "C10": {"x": 1063, "y": 730, "r": 0}, "R30": {"x": 1063, "y": 820, "r": 0}, "R26": {"x": 1253, "y": 640, "r": 0}, "C11": {"x": 1253, "y": 730, "r": 0}, "R31": {"x": 1253, "y": 820, "r": 0}, "R27": {"x": 1443, "y": 640, "r": 0}, "C12": {"x": 1443, "y": 730, "r": 0}, "R32": {"x": 1443, "y": 820, "r": 0}, "R28": {"x": 1063, "y": 940, "r": 0}, "C13": {"x": 1063, "y": 1030, "r": 0}, "R33": {"x": 1063, "y": 1120, "r": 0}, "R29": {"x": 1253, "y": 940, "r": 0}, "C14": {"x": 1253, "y": 1030, "r": 0}, "R34": {"x": 1253, "y": 1120, "r": 0}, "R1": {"x": 1443, "y": 940, "r": 0}, "R2": {"x": 1443, "y": 1030, "r": 0}, "R3": {"x": 1443, "y": 1120, "r": 0}, "R4": {"x": 1063, "y": 1215, "r": 0}, "R5": {"x": 1443, "y": 1215, "r": 0}, "R6": {"x": 60, "y": 260, "r": 90}, "R7": {"x": 150, "y": 260, "r": 90}, "R8": {"x": 1795, "y": 400, "r": 90}, "C1": {"x": 200, "y": 1795, "r": 0}, "F1": {"x": 480, "y": 1795, "r": 90}, "Q9": {"x": 1020, "y": 1798, "r": 0}, "R35": {"x": 1210, "y": 1650, "r": 0}, "D12": {"x": 1360, "y": 1710, "r": 0}, "D10": {"x": 1280, "y": 1870, "r": 0}, "U5": {"x": 1690, "y": 1740, "r": 90}, "C2": {"x": 1725, "y": 1450, "r": 0}, "C3": {"x": 1725, "y": 1290, "r": 0}, "C4": {"x": 1725, "y": 1130, "r": 0}, "D1": {"x": 1680, "y": 900, "r": 90}, "C9": {"x": 1732, "y": 700, "r": 0}, "TP1": {"x": 1665, "y": 580, "r": 0}, "TP2": {"x": 1665, "y": 460, "r": 0}, "TP3": {"x": 1665, "y": 340, "r": 0}, "J_ESC": {"x": 1900, "y": 1610, "r": 270}, "J_RX2": {"x": 1900, "y": 1270, "r": 270}, "J_SERVO": {"x": 1900, "y": 930, "r": 270}, "J_RX_SIG": {"x": 1900, "y": 510, "r": 270}, "J_LED_PWR": {"x": 400, "y": 170, "r": 0}, "JP_LED_SEL": {"x": 740, "y": 90, "r": 0}, "F2": {"x": 1100, "y": 180, "r": 0}, "D11": {"x": 1430, "y": 190, "r": 0}, "C5": {"x": 1760, "y": 150, "r": 0}};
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
// 板框 50mm x 50mm = 1968 x 1968 mil
try {
  const outlinePoly = eda.pcb_MathPolygon.createPolygon(['R', 0, 1968, 1968, 1968, 0, 0]);
  const outline = await eda.pcb_PrimitivePolyline.create('', 11, outlinePoly, 10, false);
  out.outlineId = outline.getState_PrimitiveId();
} catch (e) { out.errors.push('outline: ' + String(e && e.message || e)); }
// 2×M2.5 安装孔（NPTH，孔径 2.7mm=106mil，焊盘 4.0mm=157mil），对角放置
const holes = [[108, 93], [1860, 1875]];
out.holes = [];
for (const [hx, hy] of holes) {
  try {
    const pad = await eda.pcb_PrimitivePad.create(12, '', hx, hy, 0, ['ELLIPSE', 157, 157], '', ['ROUND', 106],
      0, 0, 0, false, 0, undefined, null, null, false);
    out.holes.push(pad.getState_PrimitiveId());
  } catch (e) { out.errors.push('hole: ' + String(e && e.message || e)); }
}
// 天线端禁布区：U1 下方（U1 中心 1259,1080；相对 -250..+250, -700..-490）
try {
  const keepPoly = eda.pcb_MathPolygon.createComplexPolygon([['R', 1009, 590, 500, 210, 0, 0]]);
  const region = await eda.pcb_PrimitiveRegion.create(12, keepPoly, [5, 6, 7], 'ANT_KEEPOUT', 8, false);
  out.keepoutId = region.getState_PrimitiveId();
} catch (e) { out.errors.push('keepout: ' + String(e && e.message || e)); }
// 电解电容正极（pin1）丝印 +
try {
  const plus1 = await eda.pcb_PrimitiveString.create(3, 120, 1608, '+', 'default', 30, 5, 3, 0, false, 0, false, false);
  const plus2 = await eda.pcb_PrimitiveString.create(3, 1600, 300, '+', 'default', 30, 5, 3, 0, false, 0, false, false);
  out.silkPlus = [plus1 && plus1.getState_PrimitiveId ? plus1.getState_PrimitiveId() : null, plus2 && plus2.getState_PrimitiveId ? plus2.getState_PrimitiveId() : null];
} catch (e) { out.errors.push('silk: ' + String(e && e.message || e)); }
out.saved = await eda.pcb_Document.save();
// 回读校验
const comps2 = await eda.pcb_PrimitiveComponent.getAll();
out.moved = comps2.map(c => ({ d: c.getState_Designator(), x: c.getState_X(), y: c.getState_Y(), r: c.getState_Rotation() }));
out.ok = out.errors.length === 0;
return out;
