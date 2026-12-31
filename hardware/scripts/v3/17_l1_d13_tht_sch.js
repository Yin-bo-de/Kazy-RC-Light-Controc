// 2026-12-31：L1 改 47uH 直插环形电感（XR3726T470MVL5，C22447245）；D13 改 SB560 直插（DO-201AD，C139684）
// 原位替换器件实例；新符号引脚坐标与旧版相同，保留已有 wire/net label
const info = await eda.dmt_Project.getCurrentProjectInfo();
const base = { projectId: info.uuid, schematicName: 'light-control-sch', pageName: 'POWER' };
const libraryUuid = '0819f05c4eef4c71ace90d822a990e87';
const out = { steps: [], errors: [], parts: {} };
async function step(name, fn) {
  try {
    const r = await fn();
    out.steps.push({ name, ok: !!(r && r.ok), r });
    if (!r || !r.ok) out.errors.push({ name, r });
    return r;
  } catch (e) { const err = String(e && e.message || e); out.steps.push({ name, ok: false, err }); out.errors.push({ name, err }); return null; }
}
const specs = [
  { des: 'L1', part: 'XR3726T470MVL5', x: 390, y: 430 },
  { des: 'D13', part: 'SB560', x: 390, y: 310 },
];
for (const spec of specs) {
  const rec = out.parts[spec.des] = {};
  const old = await eda.sch_SourcePrimitiveComponent.get({ ...base, designator: spec.des });
  if (!old || !old.ok) { out.errors.push({ des: spec.des, step: 'getOld', r: old }); continue; }
  rec.old = { pid: old.value.primitiveId, mpn: old.value.properties['Manufacturer Part'], pins: old.value.pins.map(p => ({ n: p.pinNumber, nm: p.pinName })) };
  const pgOld = await eda.sch_SourcePin.getGeometry({ ...base, primitiveId: old.value.primitiveId });
  rec.oldGeom = pgOld && pgOld.ok ? pgOld.value.map(p => ({ n: p.pinNumber, x: p.x, y: p.y, side: p.side })) : pgOld;
  await step('remove:' + spec.des, () => eda.sch_SourcePrimitiveComponent.remove({ ...base, primitiveId: old.value.primitiveId }));
  const add = await step('add:' + spec.des, () => eda.sch_SourcePrimitiveComponent.add({
    ...base, libraryUuid, name: spec.part, x: spec.x, y: spec.y,
    designator: spec.des, rotation: 0, properties: {},
  }));
  if (add && add.ok) {
    const pg = await eda.sch_SourcePin.getGeometry({ ...base, primitiveId: add.value.primitiveId });
    rec.newPid = add.value.primitiveId;
    rec.newGeom = pg && pg.ok ? pg.value.map(p => ({ n: p.pinNumber, x: p.x, y: p.y, side: p.side })) : pg;
  }
}
// 更新 POWER 页 y=125 说明文字
await step('removeText125', () => eda.sch_SourcePrimitiveText.remove({ ...base, primitiveId: '17b6c61e79f1c524' }));
await step('addText125', () => eda.sch_SourcePrimitiveText.add({
  ...base,
  text: 'U5=LM2596T-5.0 直排 5 脚板上降压：1=VIN 2=OUTPUT 3=GND 4=FB 5=ON/OFF→GND；L1=47uH 直插，D13=SB560 直插',
  x: 80, y: 125, rotation: 0,
}));
out.persist = await eda.sch_SourceDocument.waitForPersistReady({ projectId: info.uuid, timeoutMs: 60000 });
out.verify = {};
for (const d of ['L1', 'D13']) {
  const g = await eda.sch_SourcePrimitiveComponent.get({ ...base, designator: d });
  out.verify[d] = g && g.ok ? { pid: g.value.primitiveId, props: { 'Manufacturer Part': g.value.properties['Manufacturer Part'], 'Supplier Part': g.value.properties['Supplier Part'], Value: g.value.properties.Value }, pins: g.value.pins.map(p => ({ n: p.pinNumber, nm: p.pinName })) } : g;
}
out.ok = out.errors.length === 0;
return out;
