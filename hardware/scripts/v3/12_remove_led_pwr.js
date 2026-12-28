// 取消外接灯电源：删除 J_LED_PWR 与 JP_LED_SEL，F2 输入改接 V_BEC（LED 直接由电调 BEC 供电）
const info = await eda.dmt_Project.getCurrentProjectInfo();
const base = { projectId: info.uuid, schematicName: 'light-control-sch', pageName: 'POWER' };
const out = { steps: [], errors: [] };

async function step(name, fn) {
  try {
    const r = await fn();
    out.steps.push({ name, ok: !!(r && r.ok), r });
    if (!r || !r.ok) out.errors.push({ name, r });
    return r;
  } catch (e) {
    out.steps.push({ name, ok: false, err: String(e && e.message || e) });
    out.errors.push({ name, err: String(e && e.message || e) });
    return null;
  }
}

// 1) 确认待删除器件仍在（按位号查）
for (const des of ['J_LED_PWR', 'JP_LED_SEL', 'F2']) {
  const g = await step('get:' + des, () => eda.sch_SourcePrimitiveComponent.get({ ...base, designator: des }));
  if (g && g.ok) out.steps[out.steps.length - 1].pid = g.value.primitiveId;
}

// 2) F2 pin1 网络标签 V_LED_RAW -> V_BEC（F2 焊盘 1 在左侧，标签图元 8384d4abcfbc39b1）
await step('updateLabel:F2-1:V_BEC', () => eda.sch_SourcePrimitiveAttribute.updateNetLabel({
  ...base, primitiveId: '8384d4abcfbc39b1', net: 'V_BEC'
}));

// 3) 删除 J_LED_PWR / JP_LED_SEL 的网络标签、导线、器件
const labels = [
  '6fc4d8a77bd6586d', // JP_LED_SEL-1 V_BEC
  'dbb77e02ee02f76c', // JP_LED_SEL-2 V_LED_RAW
  '235ee9a1e4c526da', // JP_LED_SEL-3 V_LED_EXT
  '318ff984ca6fee9a', // J_LED_PWR-1 V_LED_EXT
  'b18122414d9a39e4'  // J_LED_PWR-2 GND
];
for (const id of labels) {
  await step('removeNetLabel:' + id, () => eda.sch_SourcePrimitiveAttribute.removeNetLabel({ ...base, primitiveId: id }));
}
const wires = [
  '09c6c1594fde53ca', 'e1c3c53762c93d82', 'aaf2650db95aeb84', // JP_LED_SEL
  'd34240a27bf8ddd6', '360a71ec3fd9cf7a'                       // J_LED_PWR
];
for (const id of wires) {
  await step('removeWire:' + id, () => eda.sch_SourcePrimitiveWire.remove({ ...base, primitiveId: id }));
}
await step('removeComp:JP_LED_SEL', () => eda.sch_SourcePrimitiveComponent.remove({ ...base, primitiveId: '77dde862e31a5b27' }));
await step('removeComp:J_LED_PWR', () => eda.sch_SourcePrimitiveComponent.remove({ ...base, primitiveId: '408656ac3ed8f2ab' }));

// 4) 更新 POWER 页说明文字（去掉外部 5~12V 与跳线说明）
await step('removeText:old', () => eda.sch_SourcePrimitiveText.remove({ ...base, primitiveId: 'ae1b3fae01d0eb93' }));
await step('addText:new', () => eda.sch_SourcePrimitiveText.add({
  ...base,
  text: 'BEC 5~9V 输入：先确认接收机/舵机耐压；LED 电源直接取电调 BEC（V_BEC 经 F2→V_LED）',
  x: 80, y: 150, rotation: 0
}));

// 5) 等待落盘并回读 F2 / 删除结果
out.persist = await eda.sch_SourceDocument.waitForPersistReady({ projectId: info.uuid, timeoutMs: 60000 });
out.f2After = await eda.sch_SourcePrimitiveComponent.get({ ...base, designator: 'F2' });
out.removedCheck = {};
for (const des of ['J_LED_PWR', 'JP_LED_SEL']) {
  const g = await eda.sch_SourcePrimitiveComponent.get({ ...base, designator: des });
  out.removedCheck[des] = g;
}
out.ok = out.errors.length === 0;
return out;
