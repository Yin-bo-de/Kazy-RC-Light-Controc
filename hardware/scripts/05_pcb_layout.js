// PCB 布局：100mm x 75mm（3937 x 2953 mil）2 层板，四角 M3 安装孔，天线端禁布区
const out = { errors: [] };
const pcbUuid = 'fcd7eca6b4cabf6a';
await eda.dmt_EditorControl.openDocument(pcbUuid);
await eda.dmt_EditorControl.waitForDocumentReady(pcbUuid, 30000);

const place = {
  // ---- 电源与保护（顶部区域） ----
  Q9: [520, 2800, 0], D12: [900, 2800, 0], D10: [1400, 2800, 0],
  F1: [550, 2635, 0], R35: [950, 2635, 0], C1: [1300, 2635, 0], U5: [1600, 2635, 0],
  F2: [500, 2470, 0], D11: [1260, 2470, 0], C5: [1640, 2470, 0],
  JP_LED_SEL: [400, 2305, 0], J_LED_PWR: [800, 2305, 0], C2: [1130, 2305, 0], D1: [1350, 2305, 0],
  // ---- 主控与去耦 ----
  U1: [1980, 1350, 0],
  U2: [2200, 2670, 0], U3: [3000, 2670, 0], C6: [3550, 2530, 0], C7: [3550, 2690, 0],
  C4: [800, 1720, 0], C8: [1150, 1720, 0], C9: [1350, 1950, 0], C3: [1600, 2050, 0],
  // ---- 左侧输入排针（竖直） ----
  J_RX1: [200, 600, 270], J_RX2: [200, 875, 270], J_RX3: [200, 1150, 270],
  J_RX4: [200, 1425, 270], J_RX5: [200, 1700, 270], J_SERVO: [200, 1975, 270], J_ESC: [200, 2250, 270],
  // ---- 输入 RC 滤波 ----
  R25: [500, 670, 0], C10: [900, 670, 0], R30: [1280, 670, 0],
  R26: [500, 785, 0], C11: [900, 785, 0], R31: [1280, 785, 0],
  R27: [500, 900, 0], C12: [900, 900, 0], R32: [1280, 900, 0],
  R28: [500, 1015, 0], C13: [900, 1015, 0], R33: [1280, 1015, 0],
  R29: [500, 1130, 0], C14: [900, 1130, 0], R34: [1280, 1130, 0],
  U4: [1050, 1400, 0],
  // ---- 底部电阻阵列 R1..R24（4 行 x 6 列） ----
  R1: [520, 190, 0], R2: [1020, 190, 0], R3: [1520, 190, 0], R4: [2020, 190, 0], R5: [2520, 190, 0], R6: [3020, 190, 0],
  R7: [520, 305, 0], R8: [1020, 305, 0], R9: [1520, 305, 0], R10: [2020, 305, 0], R11: [2520, 305, 0], R12: [3020, 305, 0],
  R13: [520, 420, 0], R14: [1020, 420, 0], R15: [1520, 420, 0], R16: [2020, 420, 0], R17: [2520, 420, 0], R18: [3020, 420, 0],
  R19: [520, 535, 0], R20: [1020, 535, 0], R21: [1520, 535, 0], R22: [2020, 535, 0], R23: [2520, 535, 0], R24: [3020, 535, 0],
  // ---- 8 路 MOSFET + 续流二极管（右侧 8 行，D/Q 并排） ----
  D2: [2760, 720, 0], Q1: [3360, 720, 90],
  D3: [2760, 950, 0], Q2: [3360, 950, 90],
  D4: [2760, 1180, 0], Q3: [3360, 1180, 90],
  D5: [2760, 1410, 0], Q4: [3360, 1410, 90],
  D6: [2760, 1640, 0], Q5: [3360, 1640, 90],
  D7: [2760, 1870, 0], Q6: [3360, 1870, 90],
  D8: [2760, 2100, 0], Q7: [3360, 2100, 90],
  D9: [2760, 2330, 0], Q8: [3360, 2330, 90],
  // ---- 右侧输出排针（竖直） ----
  J_OUT1: [3800, 420, 270], J_OUT2: [3800, 695, 270], J_OUT3: [3800, 970, 270], J_OUT4: [3800, 1245, 270],
  J_OUT5: [3800, 1520, 270], J_OUT6: [3800, 1795, 270], J_OUT7: [3800, 2070, 270], J_OUT8: [3800, 2345, 270],
  // ---- 测试点 ----
  TP1: [3350, 300, 0], TP2: [3500, 300, 0], TP3: [3650, 300, 0],
  TP4: [3350, 450, 0], TP5: [3500, 450, 0], TP6: [3650, 450, 0],
};

const comps = await eda.pcb_PrimitiveComponent.getAll();
const byDes = {};
for (const c of comps) byDes[c.getState_Designator()] = c;

for (const des of Object.keys(place)) {
  const c = byDes[des];
  if (!c) { out.errors.push('缺少器件 ' + des); continue; }
  const [x, y, rot] = place[des];
  try {
    await eda.pcb_PrimitiveComponent.modify(c.getState_PrimitiveId(), { x, y, rotation: rot });
  } catch (e) { out.errors.push(des + ': ' + String(e && e.message || e)); }
}

// 板框：100mm x 75mm = 3937 x 2953 mil，板框层 11
try {
  const outlinePoly = eda.pcb_MathPolygon.createPolygon(['R', 0, 2953, 3937, 2953, 0, 0]);
  const outline = await eda.pcb_PrimitivePolyline.create('', 11, outlinePoly, 10, false);
  out.outlineId = outline.getState_PrimitiveId();
} catch (e) { out.errors.push('outline: ' + String(e && e.message || e)); }

// 四角 M3 安装孔（NPTH，孔径 3.2mm=126mil，焊盘 5.6mm=220mil）
const holes = [[150, 150], [3787, 150], [150, 2803], [3787, 2803]];
out.holes = [];
for (const [hx, hy] of holes) {
  try {
    const pad = await eda.pcb_PrimitivePad.create(12, '', hx, hy, 0, ['ELLIPSE', 220, 220], '', ['ROUND', 126],
      0, 0, 0, false, 0, undefined, null, null, false);
    out.holes.push(pad.getState_PrimitiveId());
  } catch (e) { out.errors.push('hole: ' + String(e && e.message || e)); }
}

// 天线端禁布区：U1 下方（x 1730..2230, y 650..860），禁止走线/填充/覆铜
try {
  const keepPoly = eda.pcb_MathPolygon.createComplexPolygon([['R', 1730, 860, 500, 210, 0, 0]]);
  const region = await eda.pcb_PrimitiveRegion.create(12, keepPoly, [5, 6, 7], 'ANT_KEEPOUT', 8, false);
  out.keepoutId = region.getState_PrimitiveId();
} catch (e) { out.errors.push('keepout: ' + String(e && e.message || e)); }

out.saved = await eda.pcb_Document.save();

// 回读校验：检查器件是否全部落位，并输出每路的实际焊盘坐标
const comps2 = await eda.pcb_PrimitiveComponent.getAll();
out.moved = comps2.map(c => ({ d: c.getState_Designator(), x: c.getState_X(), y: c.getState_Y(), r: c.getState_Rotation() }));
out.ok = out.errors.length === 0;
return out;
