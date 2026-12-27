// MCU 页补 TP1~TP3（5017 贴片测试点；5015 无原理图符号，不能用于原理图）
const P = {
  page: 'MCU',
  projectId: 'df668d1871c2547f251a81b5c4e1382b17a29b9cf12c29a4b8a133f152262f33',
  schematicName: 'light-control-sch',
  libraryUuid: '0819f05c4eef4c71ace90d822a990e87',
  components: [
    { des: 'TP1', part: '5017', x: 850, y: 700, nets: { '1': '5V' }, props: { Value: '5V' } },
    { des: 'TP2', part: '5017', x: 850, y: 610, nets: { '1': '3V3' }, props: { Value: '3V3' } },
    { des: 'TP3', part: '5017', x: 850, y: 520, nets: { '1': 'GND' }, props: { Value: 'GND' } },
  ],
};
const out = { page: P.page, components: [], errors: [] };
const base = { projectId: P.projectId, schematicName: P.schematicName, pageName: P.page };
for (const spec of P.components) {
  const r = await eda.sch_SourcePrimitiveComponent.add({
    ...base, libraryUuid: P.libraryUuid, name: spec.part, x: spec.x, y: spec.y,
    designator: spec.des, rotation: 0, properties: spec.props || {},
  });
  if (!r || !r.ok) { out.errors.push({ des: spec.des, step: 'add', r }); continue; }
  const pid = r.value.primitiveId;
  const pg = await eda.sch_SourcePin.getGeometry({ ...base, primitiveId: pid });
  if (!pg || !pg.ok) { out.errors.push({ des: spec.des, step: 'geom', pg }); continue; }
  const rec = { des: spec.des, pid, pins: [] };
  for (const pin of pg.value) {
    const pn = String(pin.pinNumber);
    const net = (spec.nets || {})[pn];
    let dx = 0, dy = 0;
    if (pin.side === 'left') dx = -20; else if (pin.side === 'right') dx = 20;
    else if (pin.side === 'top') dy = 20; else if (pin.side === 'bottom') dy = -20;
    const ex = pin.x + dx, ey = pin.y + dy;
    const wr = await eda.sch_SourcePrimitiveWire.add({ ...base, line: [pin.x, pin.y, ex, ey], net });
    const lr = await eda.sch_SourcePrimitiveAttribute.addNetLabel({ ...base, net, x: ex, y: ey, rotation: 0 });
    rec.pins.push({ n: pn, nm: pin.pinName, net, wire: !!(wr && wr.ok), label: !!(lr && lr.ok) });
    if (!wr || !wr.ok || !lr || !lr.ok) out.errors.push({ des: spec.des, step: 'wire_label', pin: pn, net, wr, lr });
  }
  out.components.push(rec);
}
out.persist = await eda.sch_SourceDocument.waitForPersistReady({ projectId: P.projectId, timeoutMs: 60000 });
out.ok = out.errors.length === 0;
return out;
