// U5 电源模块由 TPS63070 改为 LM2596T 降压模块（电调 BEC >7.4V 输入）
// 改动：POWER 页 U5.Value、POWER 页两行说明文字、PCB U5 的 Value 属性（封装/网络/布局不变）
const NEW_VALUE = 'LM2596T_5V_BUCK_MODULE';
const TXT_OLD_150 = '56c10c679aa20030'; // BEC 5~9V 输入：...
const TXT_OLD_125 = '151b894e0a1638c2'; // U5 引脚：... TPS63070 ...
const TEXT_150 = 'BEC >7.4V 输入（上限看 D10 9.1V TVS）：先确认接收机/舵机耐压；LED 直接取电调 BEC（F2→V_LED）';
const TEXT_125 = 'U5：LM2596T 降压模块 1=IN+ 2=IN- 3=OUT+(5V) 4=OUT-；接入前调到 5.0V（需 ≥6.5V）';
const STRUCT_KEYS = ['Symbol', 'SymbolName', 'Device', 'DeviceName', 'Devices', 'Footprint', 'FootprintName', 'Footprints', 'Unique ID'];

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
    const err = String(e && e.message || e);
    out.steps.push({ name, ok: false, err });
    out.errors.push({ name, err });
    return null;
  }
}

// 1) 原理图 U5：改 Value（保留其余业务属性，去掉结构保留键）
const u5 = await step('get:U5', () => eda.sch_SourcePrimitiveComponent.get({ ...base, designator: 'U5' }));
if (u5 && u5.ok) {
  const props = { ...u5.value.properties };
  for (const k of STRUCT_KEYS) delete props[k];
  props.Value = NEW_VALUE;
  await step('update:U5', () => eda.sch_SourcePrimitiveComponent.update({
    ...base, primitiveId: u5.value.primitiveId, properties: props,
  }));
}

// 2) POWER 页说明文字：删旧加新（位置不变）
await step('removeText:150', () => eda.sch_SourcePrimitiveText.remove({ ...base, primitiveId: TXT_OLD_150 }));
await step('removeText:125', () => eda.sch_SourcePrimitiveText.remove({ ...base, primitiveId: TXT_OLD_125 }));
await step('addText:150', () => eda.sch_SourcePrimitiveText.add({ ...base, text: TEXT_150, x: 80, y: 150, rotation: 0 }));
await step('addText:125', () => eda.sch_SourcePrimitiveText.add({ ...base, text: TEXT_125, x: 80, y: 125, rotation: 0 }));

out.persist = await eda.sch_SourceDocument.waitForPersistReady({ projectId: info.uuid, timeoutMs: 60000 });
out.u5After = await eda.sch_SourcePrimitiveComponent.get({ ...base, designator: 'U5' });

// 3) PCB U5：同步 Value 属性（不改封装、坐标、网络、走线）
const pcbUuid = '3bbd9d6805364a0a';
await eda.dmt_EditorControl.openDocument(pcbUuid);
await eda.dmt_EditorControl.waitForDocumentReady(pcbUuid, 30000);
const comps = await eda.pcb_PrimitiveComponent.getAll();
const pcbU5 = comps.find(c => c.getState_Designator() === 'U5');
if (!pcbU5) {
  out.errors.push({ name: 'pcb:U5', err: 'not found' });
} else {
  const pid = pcbU5.getState_PrimitiveId();
  // modify 必须显式带供应商/制造商字段，否则 supplierId 会被清空导致 DRC 报 Import Changes | Netlist Error
  const keep = {
    supplier: pcbU5.getState_Supplier(),
    supplierId: pcbU5.getState_SupplierId(),
    manufacturer: pcbU5.getState_Manufacturer(),
    manufacturerId: pcbU5.getState_ManufacturerId(),
    name: pcbU5.getState_Name(),
    uniqueId: pcbU5.getState_UniqueId(),
  };
  try {
    await eda.pcb_PrimitiveComponent.modify(pid, { ...keep, otherProperty: { Value: NEW_VALUE } });
    await eda.pcb_Document.save();
    out.pcbModify = { ok: true };
  } catch (e) {
    const err = String(e && e.message || e);
    out.steps.push({ name: 'pcbModify:U5', ok: false, err });
    out.errors.push({ name: 'pcbModify:U5', err });
  }
  const after = await eda.pcb_PrimitiveComponent.get(pid);
  out.pcbU5After = after ? {
    id: pid,
    value: after.getState_OtherProperty().Value,
    supplierId: after.getState_SupplierId(),
  } : null;
}

out.ok = out.errors.length === 0
  && !!(out.u5After && out.u5After.ok && out.u5After.value.properties.Value === NEW_VALUE)
  && !!(out.pcbU5After && out.pcbU5After.value === NEW_VALUE && out.pcbU5After.supplierId);
return out;
