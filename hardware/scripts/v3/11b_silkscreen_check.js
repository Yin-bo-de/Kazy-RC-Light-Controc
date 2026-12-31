// v3 丝印几何校验：文字 bbox 不压焊盘、不压过孔孔洞、不压位号、不互相重叠、不出板
const pcbUuid = '3bbd9d6805364a0a';
await eda.dmt_EditorControl.openDocument(pcbUuid);
await eda.dmt_EditorControl.waitForDocumentReady(pcbUuid, 30000);

const out = { strings: [], pads: 0, vias: 0, designators: 0, overlaps: { pad: [], via: [], designator: [], text: [], edge: [] } };
const strings = await eda.pcb_PrimitiveString.getAll();
const comps = await eda.pcb_PrimitiveComponent.getAll();
const vias = await eda.pcb_PrimitiveVia.getAll();
const attrs = await eda.pcb_PrimitiveAttribute.getAll();
out.counts = { strings: strings.length, comps: comps.length, vias: vias.length };

function textWidth(text, size) {
  let w = 0;
  for (const ch of String(text)) w += (ch.charCodeAt(0) > 255 ? 0.95 : 0.58) * size;
  return w;
}
function textBBox(s) {
  const x = s.x, y = s.y, size = s.size, lw = s.lw || 0;
  const w = textWidth(s.text, size);
  const h = 0.82 * size;
  const m = lw / 2;
  const rot = Math.round((((s.rot || 0) % 360) + 360) % 360);
  let x1, y1, x2, y2;
  if (rot === 0) { x1 = x; y1 = y; x2 = x + w; y2 = y + h; }
  else if (rot === 90) { x1 = x - h; y1 = y; x2 = x; y2 = y + w; }
  else if (rot === 180) { x1 = x - w; y1 = y - h; x2 = x; y2 = y; }
  else { x1 = x; y1 = y - w; x2 = x + h; y2 = y; }
  return { x1: x1 - m, y1: y1 - m, x2: x2 + m, y2: y2 + m };
}
function intersect(a, b) {
  return !(a.x2 <= b.x1 || b.x2 <= a.x1 || a.y2 <= b.y1 || b.y2 <= a.y1);
}
const strItems = strings.map(s => ({
  id: s.getState_PrimitiveId(), text: s.getState_Text(),
  x: s.getState_X(), y: s.getState_Y(), size: s.getState_FontSize(),
  lw: s.getState_LineWidth(), rot: s.getState_Rotation(),
  font: s.getState_FontFamily(),
  bbox: textBBox({ text: s.getState_Text(), x: s.getState_X(), y: s.getState_Y(), size: s.getState_FontSize(), lw: s.getState_LineWidth(), rot: s.getState_Rotation() })
}));
out.strings = strItems.map(s => ({ id: s.id, text: s.text, x: s.x, y: s.y, size: s.size, lw: s.lw, rot: s.rot, font: s.font, bbox: s.bbox }));

// 焊盘 bbox
const padItems = [];
for (const c of comps) {
  const des = c.getState_Designator();
  const pads = await eda.pcb_PrimitiveComponent.getAllPinsByPrimitiveId(c.getState_PrimitiveId());
  for (const p of pads) {
    let w = 0, h = 0;
    if (Array.isArray(p.pad) && p.pad.length >= 3) { w = Number(p.pad[1]) || 0; h = Number(p.pad[2]) || 0; }
    const rot = Math.round((((p.rotation || 0) % 180) + 180) % 180);
    if (rot === 90) { const t = w; w = h; h = t; }
    padItems.push({ des, n: p.padNumber, x: p.x, y: p.y, w, h, bbox: { x1: p.x - w / 2, y1: p.y - h / 2, x2: p.x + w / 2, y2: p.y + h / 2 } });
  }
}
out.pads = padItems.length;
for (const s of strItems) {
  for (const p of padItems) if (intersect(s.bbox, p.bbox)) out.overlaps.pad.push({ text: s.text, id: s.id, pad: p.des + '-' + p.n, padBox: p.bbox, textBox: s.bbox });
}

// 过孔孔洞（孔半径 + 2mil 避让）
const viaItems = [];
for (const v of vias) {
  const x = v.getState_X ? v.getState_X() : v.x;
  const y = v.getState_Y ? v.getState_Y() : v.y;
  const dia = v.getState_Diameter ? v.getState_Diameter() : v.dia;
  const hole = v.getState_HoleDiameter ? v.getState_HoleDiameter() : v.hole;
  const r = (Number(hole) || 12) / 2 + 2;
  viaItems.push({ x, y, dia, hole, bbox: { x1: x - r, y1: y - r, x2: x + r, y2: y + r } });
}
out.vias = viaItems.length;
for (const s of strItems) {
  for (const v of viaItems) if (intersect(s.bbox, v.bbox)) out.overlaps.via.push({ text: s.text, id: s.id, via: { x: v.x, y: v.y }, viaBox: v.bbox, textBox: s.bbox });
}

// 位号 bbox（近似）
const desItems = [];
for (const a of attrs) {
  if (a.getState_Key() !== 'Designator') continue;
  const value = a.getState_Value();
  const size = a.getState_FontSize() || 30;
  const lw = a.getState_LineWidth() || 5;
  const rot = a.getState_Rotation() || 0;
  const b = textBBox({ text: value, x: a.getState_X(), y: a.getState_Y(), size, lw, rot });
  desItems.push({ value, x: a.getState_X(), y: a.getState_Y(), size, lw, rot, bbox: b });
}
out.designators = desItems.length;
for (const s of strItems) {
  for (const d of desItems) if (intersect(s.bbox, d.bbox)) out.overlaps.designator.push({ text: s.text, id: s.id, designator: d.value, desBox: d.bbox, textBox: s.bbox });
}

// 文字互相重叠
for (let i = 0; i < strItems.length; i++) {
  for (let j = i + 1; j < strItems.length; j++) {
    if (intersect(strItems[i].bbox, strItems[j].bbox)) out.overlaps.text.push({ a: strItems[i].text, b: strItems[j].text, boxA: strItems[i].bbox, boxB: strItems[j].bbox });
  }
}
// 出板检查（板框 1968x2362，50×60mm）
for (const s of strItems) {
  const b = s.bbox;
  if (b.x1 < 0 || b.y1 < 0 || b.x2 > 1968 || b.y2 > 2362) out.overlaps.edge.push({ text: s.text, id: s.id, bbox: b });
}
out.summary = {
  string_count: strItems.length,
  pad_overlaps: out.overlaps.pad.length,
  via_overlaps: out.overlaps.via.length,
  designator_overlaps: out.overlaps.designator.length,
  text_overlaps: out.overlaps.text.length,
  edge_overlaps: out.overlaps.edge.length
};
out.ok = out.summary.pad_overlaps + out.summary.via_overlaps + out.summary.designator_overlaps + out.summary.text_overlaps + out.summary.edge_overlaps === 0;
return out;
