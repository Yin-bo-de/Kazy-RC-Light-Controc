// v3 PCB 几何复验：板框/禁布区/铺铜/线宽统计（50×44mm 紧凑布局版）
const pcbUuid = '3bbd9d6805364a0a';
await eda.dmt_EditorControl.openDocument(pcbUuid);
await eda.dmt_EditorControl.waitForDocumentReady(pcbUuid, 30000);
const out = {};

const regions = await eda.pcb_PrimitiveRegion.getAll();
out.keepouts = regions.map(r => ({
  layer: r.layer,
  poly: r.complexPolygon,
  ruleType: r.ruleType
}));
const pours = await eda.pcb_PrimitivePour.getAll();
out.pours = pours.map(p => ({ net: p.net, layer: p.layer }));

const lines = await eda.pcb_PrimitiveLine.getAll();
const vias = await eda.pcb_PrimitiveVia.getAll();
const comps = await eda.pcb_PrimitiveComponent.getAll();

// 禁布区矩形：x 1009~1509, y 330~540（U1 中心 1259,1030）
const KEEP = { x1: 1009, y1: 330, x2: 1509, y2: 540 };
function rectOverlap(a, b) { return !(a.x2 <= b.x1 || b.x2 <= a.x1 || a.y2 <= b.y1 || b.y2 <= a.y1); }
// 线段与矩形精确相交（Liang-Barsky）；矩形已按线宽半宽外扩
function segRect(x1, y1, x2, y2, r) {
  let t0 = 0, t1 = 1;
  const dx = x2 - x1, dy = y2 - y1;
  const p = [-dx, dx, -dy, dy];
  const q = [x1 - r.x1, r.x2 - x1, y1 - r.y1, r.y2 - y1];
  for (let i = 0; i < 4; i++) {
    if (p[i] === 0) { if (q[i] < 0) return false; }
    else {
      const t = q[i] / p[i];
      if (p[i] < 0) { if (t > t1) return false; if (t > t0) t0 = t; }
      else { if (t < t0) return false; if (t < t1) t1 = t; }
    }
  }
  return true;
}
const keepoutHits = [];
for (const l of lines) {
  const hw = (l.lineWidth || 0) / 2;
  const r = { x1: KEEP.x1 - hw, y1: KEEP.y1 - hw, x2: KEEP.x2 + hw, y2: KEEP.y2 + hw };
  if (segRect(l.startX, l.startY, l.endX, l.endY, r)) keepoutHits.push({ type: 'line', net: l.net, layer: l.layer, w: l.lineWidth, x1: l.startX, y1: l.startY, x2: l.endX, y2: l.endY });
}
for (const v of vias) {
  const r = (v.diameter || 24) / 2;
  const box = { x1: v.x - r, y1: v.y - r, x2: v.x + r, y2: v.y + r };
  if (rectOverlap(box, KEEP)) keepoutHits.push({ type: 'via', net: v.net, box });
}
for (const c of comps) {
  const des = c.getState_Designator();
  const pads = await eda.pcb_PrimitiveComponent.getAllPinsByPrimitiveId(c.getState_PrimitiveId());
  for (const p of pads) {
    let w = 0, h = 0;
    if (Array.isArray(p.pad) && p.pad.length >= 3) { w = Number(p.pad[1]) || 0; h = Number(p.pad[2]) || 0; }
    const rot = Math.round((((p.rotation || 0) % 180) + 180) % 180);
    if (rot === 90) { const t = w; w = h; h = t; }
    const box = { x1: p.x - w / 2, y1: p.y - h / 2, x2: p.x + w / 2, y2: p.y + h / 2 };
    if (rectOverlap(box, KEEP)) keepoutHits.push({ type: 'pad', des, n: p.padNumber, box });
  }
}
out.keepoutHits = keepoutHits;

let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
const byLayer = {};
const widthByNet = {};
for (const l of lines) {
  minX = Math.min(minX, l.startX, l.endX); minY = Math.min(minY, l.startY, l.endY);
  maxX = Math.max(maxX, l.startX, l.endX); maxY = Math.max(maxY, l.startY, l.endY);
  byLayer[l.layer] = (byLayer[l.layer] || 0) + 1;
  const k = l.net + '@' + l.lineWidth;
  widthByNet[k] = (widthByNet[k] || 0) + 1;
}
out.lineBBox = [minX, minY, maxX, maxY];
out.byLayer = byLayer;

function netStats(net, trunkWidth) {
  let segs = 0, len = 0, x1 = Infinity, y1 = Infinity, x2 = -Infinity, y2 = -Infinity;
  const thin = [];
  for (const l of lines) {
    if (l.net !== net) continue;
    const d = Math.hypot(l.endX - l.startX, l.endY - l.startY);
    if (l.lineWidth >= trunkWidth) {
      segs++; len += d;
      x1 = Math.min(x1, l.startX, l.endX); y1 = Math.min(y1, l.startY, l.endY);
      x2 = Math.max(x2, l.startX, l.endX); y2 = Math.max(y2, l.startY, l.endY);
    } else if (l.lineWidth < trunkWidth) {
      thin.push({ w: l.lineWidth, layer: l.layer, x1: l.startX, y1: l.startY, x2: l.endX, y2: l.endY, len: Math.round(d * 10) / 10 });
    }
  }
  return { segs, len: Math.round(len), bbox: segs ? [x1, y1, x2, y2] : [], thin };
}
const vled = netStats('V_LED', 60);
out.vledTrunk = { segs: vled.segs, len: vled.len, bbox: vled.bbox };
out.vledThin = vled.thin;
const vbec = netStats('V_BEC', 60);
out.vbecTrunk = { segs: vbec.segs, len: vbec.len, bbox: vbec.bbox };
out.vbecThin = vbec.thin;
const vbecRaw = netStats('V_BEC_RAW', 60);
out.vbecRawTrunk = { segs: vbecRaw.segs, len: vbecRaw.len, bbox: vbecRaw.bbox };
out.vbecRawThin = vbecRaw.thin;

out.via = {
  count: vias.length,
  minDia: Math.min(...vias.map(v => v.diameter)),
  minHole: Math.min(...vias.map(v => v.holeDiameter))
};
out.widthByNet = widthByNet;
return out;
