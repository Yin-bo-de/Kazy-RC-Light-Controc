// 2026-12-31：U5 换为直排 5 脚 TO-220-5L 的 LM2596T-5.0（HTC C126046，5 个焊盘排成一行）
// 仅替换 U5 器件实例，原位保留已有 5 条 wire/net label（新符号引脚坐标与旧版一致）
const info = await eda.dmt_Project.getCurrentProjectInfo();
const base = { projectId: info.uuid, schematicName: 'light-control-sch', pageName: 'POWER' };
const libraryUuid = '0819f05c4eef4c71ace90d822a990e87';
const out = { steps: [], errors: [] };
async function step(name, fn) {
  try {
    const r = await fn();
    out.steps.push({ name, ok: !!(r && r.ok), r });
    if (!r || !r.ok) out.errors.push({ name, r });
    return r;
  } catch (e) { const err = String(e && e.message || e); out.steps.push({ name, ok: false, err }); out.errors.push({ name, err }); return null; }
}
const old = await eda.sch_SourcePrimitiveComponent.get({ ...base, designator: 'U5' });
out.old = old && old.ok ? { pid: old.value.primitiveId, props: { Name: old.value.properties.Name, 'Manufacturer Part': old.value.properties['Manufacturer Part'], 'Supplier Part': old.value.properties['Supplier Part'] } } : old;
if (old && old.ok) {
  await step('removeOldU5', () => eda.sch_SourcePrimitiveComponent.remove({ ...base, primitiveId: old.value.primitiveId }));
  const add = await step('addNewU5', () => eda.sch_SourcePrimitiveComponent.add({
    ...base, libraryUuid, name: 'LM2596T-5.0_C126046', x: 390, y: 680,
    designator: 'U5', rotation: 0, properties: {},
  }));
  if (add && add.ok) {
    const pg = await eda.sch_SourcePin.getGeometry({ ...base, primitiveId: add.value.primitiveId });
    out.pins = pg && pg.ok ? pg.value.map(p => ({ n: p.pinNumber, nm: p.pinName, x: p.x, y: p.y, side: p.side })) : pg;
  }
}
out.persist = await eda.sch_SourceDocument.waitForPersistReady({ projectId: info.uuid, timeoutMs: 60000 });
const after = await eda.sch_SourcePrimitiveComponent.get({ ...base, designator: 'U5' });
out.after = after && after.ok ? {
  pid: after.value.primitiveId,
  props: { Name: after.value.properties.Name, 'Manufacturer Part': after.value.properties['Manufacturer Part'], 'Supplier Part': after.value.properties['Supplier Part'], Value: after.value.properties.Value },
  pins: after.value.pins.map(p => ({ n: p.pinNumber, nm: p.pinName })),
} : after;
out.ok = out.errors.length === 0;
return out;
