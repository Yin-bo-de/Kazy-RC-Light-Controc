// 2026-12-30：去掉 U5 外置模块排针，POWER 页改为板载 LM2596T-5.0 固定 5V 降压电路
// 删除旧 SIP4(U5) 及其 4 条 wire/net label；新增 U5(LM2596T-5.0) + L1(33uH) + D13(SS56) + C15/C16/C17
const out = { steps: [], errors: [] };
const info = await eda.dmt_Project.getCurrentProjectInfo();
const base = { projectId: info.uuid, schematicName: 'light-control-sch', pageName: 'POWER' };
const libraryUuid = '0819f05c4eef4c71ace90d822a990e87';

async function step(name, fn) {
  try {
    const r = await fn();
    const ok = r && (r.ok === undefined ? true : r.ok);
    out.steps.push({ name, ok });
    if (!ok) out.errors.push({ name, r });
    return r;
  } catch (e) {
    const err = String(e && e.message || e);
    out.steps.push({ name, ok: false, err });
    out.errors.push({ name, err });
    return null;
  }
}

// 1) 删除旧 U5 外置模块接口（SIP4）及其连线/网络标签
for (const [id, fn] of [
  ['d4fe03d9d858cca6', () => eda.sch_SourcePrimitiveAttribute.removeNetLabel({ ...base, primitiveId: 'd4fe03d9d858cca6' })],
  ['cb3828cbe55c62f5', () => eda.sch_SourcePrimitiveAttribute.removeNetLabel({ ...base, primitiveId: 'cb3828cbe55c62f5' })],
  ['e1b33b483960d866', () => eda.sch_SourcePrimitiveAttribute.removeNetLabel({ ...base, primitiveId: 'e1b33b483960d866' })],
  ['cb4cfb1d7332e4b9', () => eda.sch_SourcePrimitiveAttribute.removeNetLabel({ ...base, primitiveId: 'cb4cfb1d7332e4b9' })],
  ['wire821b', () => eda.sch_SourcePrimitiveWire.remove({ ...base, primitiveId: '821b2d1465458f67' })],
  ['wire3556', () => eda.sch_SourcePrimitiveWire.remove({ ...base, primitiveId: '3556414f2c180405' })],
  ['wire8714', () => eda.sch_SourcePrimitiveWire.remove({ ...base, primitiveId: '87144f78d337bd3c' })],
  ['wiredb1d', () => eda.sch_SourcePrimitiveWire.remove({ ...base, primitiveId: 'db1d80e68d565c3f' })],
  ['removeOldU5', () => eda.sch_SourcePrimitiveComponent.remove({ ...base, primitiveId: '2090e679ac1e80f7' })],
]) await step(id, fn);

// 2) 新增板载 LM2596T 电路器件
const parts = [
  { des: 'U5', part: 'LM2596T-5.0/NOPB', x: 390, y: 680,
    nets: { '1': 'V_BEC_LOGIC', '2': 'U5_SW', '3': 'GND', '4': '5V_U5', '5': 'GND' } },
  { des: 'L1', part: 'AGA1040330MTB', x: 390, y: 430,
    nets: { '1': 'U5_SW', '2': '5V_U5' } },
  { des: 'D13', part: 'SS56', x: 390, y: 310,
    nets: { '1': 'U5_SW', '2': 'GND' } },
  { des: 'C16', part: 'RVT220UF16V67RV0015', x: 1010, y: 680,
    nets: { '1': 'V_BEC_LOGIC', '2': 'GND' } },
  { des: 'C17', part: 'RVT220UF16V67RV0015', x: 1010, y: 560,
    nets: { '1': '5V_U5', '2': 'GND' } },
  { des: 'C15', part: 'CC0805X7R50V104KN', x: 1010, y: 440,
    nets: { '1': 'V_BEC_LOGIC', '2': 'GND' } },
];
out.added = [];
for (const spec of parts) {
  const r = await step('add:' + spec.des, () => eda.sch_SourcePrimitiveComponent.add({
    ...base, libraryUuid, name: spec.part, x: spec.x, y: spec.y,
    designator: spec.des, rotation: 0, properties: {},
  }));
  if (!r || !r.ok) continue;
  const pid = r.value.primitiveId;
  const pg = await step('geom:' + spec.des, () => eda.sch_SourcePin.getGeometry({ ...base, primitiveId: pid }));
  if (!pg || !pg.ok) continue;
  const rec = { des: spec.des, pid, pins: [] };
  for (const pin of pg.value) {
    const pn = String(pin.pinNumber);
    const net = spec.nets[pn];
    if (!net) { out.errors.push({ des: spec.des, step: 'missing_net', pin: pn }); continue; }
    let dx = 0, dy = 0;
    if (pin.side === 'left') dx = -20;
    else if (pin.side === 'right') dx = 20;
    else if (pin.side === 'top') dy = 20;
    else if (pin.side === 'bottom') dy = -20;
    const ex = pin.x + dx, ey = pin.y + dy;
    const wr = await step('wire:' + spec.des + '-' + pn, () => eda.sch_SourcePrimitiveWire.add({ ...base, line: [pin.x, pin.y, ex, ey], net }));
    const lr = await step('label:' + spec.des + '-' + pn, () => eda.sch_SourcePrimitiveAttribute.addNetLabel({ ...base, net, x: ex, y: ey, rotation: 0 }));
    rec.pins.push({ n: pn, nm: pin.pinName, net, wire: !!(wr && wr.ok), label: !!(lr && lr.ok) });
  }
  out.added.push(rec);
}

// 3) 更新 POWER 页说明文字
await step('removeTextTitle', () => eda.sch_SourcePrimitiveText.remove({ ...base, primitiveId: '8e7792a0c65e247d' }));
await step('removeText125', () => eda.sch_SourcePrimitiveText.remove({ ...base, primitiveId: 'ac753b24ab829a9c' }));
await step('addTextTitle', () => eda.sch_SourcePrimitiveText.add({
  ...base, text: '电源与保护（v3 板上 LM2596T-5.0 降压）', x: 80, y: 790, rotation: 0,
}));
await step('addText125', () => eda.sch_SourcePrimitiveText.add({
  ...base, text: 'U5=LM2596T-5.0 板上降压：1=VIN 2=OUTPUT 3=GND 4=FB 5=ON/OFF→GND；L1=33uH/5.5A，D13=SS56', x: 80, y: 125, rotation: 0,
}));
await step('addText50', () => eda.sch_SourcePrimitiveText.add({
  ...base, text: 'C15=100nF 输入去耦，C16=220uF/16V 输入，C17=220uF/16V 输出（5V 需输入 ≥6.5V）', x: 80, y: 50, rotation: 0,
}));

out.persist = await eda.sch_SourceDocument.waitForPersistReady({ projectId: info.uuid, timeoutMs: 60000 });
// 回读新器件属性
out.verify = {};
for (const d of ['U5', 'L1', 'D13', 'C15', 'C16', 'C17']) {
  const g = await eda.sch_SourcePrimitiveComponent.get({ ...base, designator: d });
  out.verify[d] = g && g.ok ? { pid: g.value.primitiveId, props: { Name: g.value.properties.Name, Value: g.value.properties.Value, 'Manufacturer Part': g.value.properties['Manufacturer Part'] }, pins: g.value.pins.map(p => ({ n: p.pinNumber, nm: p.pinName })) } : g;
}
out.ok = out.errors.length === 0;
return out;
