// v2 PCB 布局：92mm x 66mm (3622 x 2598 mil)，2 层板，四角 M3，天线禁布区
const out = { errors: [] };
const pcbUuid = '9f7935d76087a109';
await eda.dmt_EditorControl.openDocument(pcbUuid);
await eda.dmt_EditorControl.waitForDocumentReady(pcbUuid, 30000);
const place = {"C1": {"x": 2387.8, "y": 2151.6, "r": 0}, "C2": {"x": 590.6, "y": 807.1, "r": 0}, "C3": {"x": 425.2, "y": 807.1, "r": 0}, "C4": {"x": 259.8, "y": 807.1, "r": 0}, "C5": {"x": 2675.2, "y": 2151.6, "r": 0}, "C6": {"x": 2187.0, "y": 1805.1, "r": 0}, "C7": {"x": 2494.1, "y": 1805.1, "r": 0}, "C8": {"x": 1096.5, "y": 1076.8, "r": 0}, "C9": {"x": 799.2, "y": 793.3, "r": 0}, "C10": {"x": 984.3, "y": 2244.1, "r": 0}, "C11": {"x": 984.3, "y": 2078.7, "r": 0}, "C12": {"x": 984.3, "y": 1913.4, "r": 0}, "C13": {"x": 984.3, "y": 1748.0, "r": 0}, "C14": {"x": 984.3, "y": 1582.7, "r": 0}, "D1": {"x": 1098.4, "y": 813.0, "r": 0}, "D10": {"x": 1409.4, "y": 1940.9, "r": 0}, "D11": {"x": 1952.8, "y": 2133.9, "r": 0}, "D12": {"x": 370.1, "y": 960.6, "r": 0}, "F1": {"x": 1393.7, "y": 2129.9, "r": 0}, "F2": {"x": 1614.2, "y": 2421.3, "r": 0}, "JP_LED_SEL": {"x": 2696.9, "y": 2352.4, "r": 0}, "J_ESC": {"x": 86.6, "y": 2173.2, "r": 270}, "J_LED_PWR": {"x": 3098.4, "y": 2431.1, "r": 0}, "J_OUT1": {"x": 3488.2, "y": 472.4, "r": 270}, "J_OUT2": {"x": 3488.2, "y": 708.7, "r": 270}, "J_OUT3": {"x": 3488.2, "y": 944.9, "r": 270}, "J_OUT4": {"x": 3488.2, "y": 1181.1, "r": 270}, "J_OUT5": {"x": 3488.2, "y": 1417.3, "r": 270}, "J_OUT6": {"x": 3488.2, "y": 1653.5, "r": 270}, "J_OUT7": {"x": 3488.2, "y": 1889.8, "r": 270}, "J_OUT8": {"x": 3488.2, "y": 2126.0, "r": 270}, "J_RX2": {"x": 86.6, "y": 1858.3, "r": 270}, "J_RX_SIG": {"x": 86.6, "y": 1070.9, "r": 270}, "J_SERVO": {"x": 86.6, "y": 1543.3, "r": 270}, "Q1": {"x": 3110.2, "y": 468.4, "r": 90}, "Q2": {"x": 3110.2, "y": 704.7, "r": 90}, "Q3": {"x": 3110.2, "y": 940.9, "r": 90}, "Q4": {"x": 3110.2, "y": 1177.1, "r": 90}, "Q5": {"x": 3110.2, "y": 1413.3, "r": 90}, "Q6": {"x": 3110.2, "y": 1649.5, "r": 90}, "Q7": {"x": 3110.2, "y": 1885.8, "r": 90}, "Q8": {"x": 3110.2, "y": 2122.0, "r": 90}, "Q9": {"x": 2315.0, "y": 2398.3, "r": 0}, "R1": {"x": 500.0, "y": 86.6, "r": 0}, "R2": {"x": 996.1, "y": 86.6, "r": 0}, "R3": {"x": 1492.1, "y": 86.6, "r": 0}, "R4": {"x": 1988.2, "y": 86.6, "r": 0}, "R5": {"x": 2484.3, "y": 86.6, "r": 0}, "R6": {"x": 500.0, "y": 204.7, "r": 0}, "R7": {"x": 996.1, "y": 204.7, "r": 0}, "R8": {"x": 1492.1, "y": 204.7, "r": 0}, "R9": {"x": 1988.2, "y": 204.7, "r": 0}, "R10": {"x": 2484.3, "y": 204.7, "r": 0}, "R11": {"x": 500.0, "y": 322.8, "r": 0}, "R12": {"x": 996.1, "y": 322.8, "r": 0}, "R13": {"x": 1492.1, "y": 322.8, "r": 0}, "R14": {"x": 1988.2, "y": 322.8, "r": 0}, "R15": {"x": 2484.3, "y": 322.8, "r": 0}, "R16": {"x": 500.0, "y": 440.9, "r": 0}, "R17": {"x": 996.1, "y": 440.9, "r": 0}, "R18": {"x": 1492.1, "y": 440.9, "r": 0}, "R19": {"x": 1988.2, "y": 440.9, "r": 0}, "R20": {"x": 2484.3, "y": 440.9, "r": 0}, "R21": {"x": 500.0, "y": 559.1, "r": 0}, "R22": {"x": 996.1, "y": 559.1, "r": 0}, "R23": {"x": 1492.1, "y": 559.1, "r": 0}, "R24": {"x": 1988.2, "y": 559.1, "r": 0}, "R25": {"x": 322.8, "y": 2263.8, "r": 90}, "R26": {"x": 440.9, "y": 2263.8, "r": 90}, "R27": {"x": 559.1, "y": 2263.8, "r": 90}, "R28": {"x": 677.2, "y": 2263.8, "r": 90}, "R29": {"x": 795.3, "y": 2263.8, "r": 90}, "R30": {"x": 228.3, "y": 1732.3, "r": 90}, "R31": {"x": 354.3, "y": 1732.3, "r": 90}, "R32": {"x": 480.3, "y": 1732.3, "r": 90}, "R33": {"x": 606.3, "y": 1732.3, "r": 90}, "R34": {"x": 732.3, "y": 1732.3, "r": 90}, "R35": {"x": 2401.6, "y": 1940.9, "r": 0}, "TP1": {"x": 2353.3, "y": 559.1, "r": 0}, "TP2": {"x": 2479.3, "y": 559.1, "r": 0}, "TP3": {"x": 2605.3, "y": 559.1, "r": 0}, "TP4": {"x": 2786.4, "y": 118.1, "r": 0}, "TP5": {"x": 2786.4, "y": 255.9, "r": 0}, "TP6": {"x": 2786.4, "y": 393.7, "r": 0}, "U1": {"x": 1606.3, "y": 1392.1, "r": 0}, "U2": {"x": 2421.3, "y": 1110.2, "r": 0}, "U3": {"x": 2421.3, "y": 1535.4, "r": 0}, "U4": {"x": 561.0, "y": 1214.6, "r": 0}, "U5": {"x": 1925.2, "y": 1946.9, "r": 0}};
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
// 板框 92mm x 66mm = 3622 x 2598 mil
try {
  const outlinePoly = eda.pcb_MathPolygon.createPolygon(['R', 0, 2598, 3622, 2598, 0, 0]);
  const outline = await eda.pcb_PrimitivePolyline.create('', 11, outlinePoly, 10, false);
  out.outlineId = outline.getState_PrimitiveId();
} catch (e) { out.errors.push('outline: ' + String(e && e.message || e)); }
// 四角 M3 安装孔（NPTH，孔径 3.2mm=126mil，焊盘 5.6mm=220mil）
const holes = [[150, 150], [3472, 150], [150, 2448], [3472, 2448]];
out.holes = [];
for (const [hx, hy] of holes) {
  try {
    const pad = await eda.pcb_PrimitivePad.create(12, '', hx, hy, 0, ['ELLIPSE', 220, 220], '', ['ROUND', 126],
      0, 0, 0, false, 0, undefined, null, null, false);
    out.holes.push(pad.getState_PrimitiveId());
  } catch (e) { out.errors.push('hole: ' + String(e && e.message || e)); }
}
// 天线端禁布区：U1 下方
try {
  const keepPoly = eda.pcb_MathPolygon.createComplexPolygon([['R', 1356, 902, 500, 210, 0, 0]]);
  const region = await eda.pcb_PrimitiveRegion.create(12, keepPoly, [5, 6, 7], 'ANT_KEEPOUT', 8, false);
  out.keepoutId = region.getState_PrimitiveId();
} catch (e) { out.errors.push('keepout: ' + String(e && e.message || e)); }
out.saved = await eda.pcb_Document.save();
// 回读校验
const comps2 = await eda.pcb_PrimitiveComponent.getAll();
out.moved = comps2.map(c => ({ d: c.getState_Designator(), x: c.getState_X(), y: c.getState_Y(), r: c.getState_Rotation() }));
out.ok = out.errors.length === 0;
return out;
