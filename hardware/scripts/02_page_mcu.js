
const P = {"page": "MCU", "projectId": "f9e2ea2b7e7a53f76015b082ad7d93f8330f747f8d519037e55e77f53c22b77c", "schematicName": "light-control-sch", "libraryUuid": "0819f05c4eef4c71ace90d822a990e87", "components": [{"des": "U1", "part": "ESP32-C3 SuperMini_TH", "x": 470, "y": 450, "rot": 0, "nets": {"1": "PWM_IN_AUX3", "2": "LED_BRAKE", "3": "LED_REVERSE", "4": "LED_DIY2", "5": "LED_DIY3", "6": "LED_TURN_L", "7": "LED_TURN_R", "8": "LED_HEADLIGHT", "9": "PWM_IN_THR", "10": "PWM_IN_STEER", "11": "LED_DIY1", "12": "PWM_IN_AUX1", "13": "PWM_IN_AUX2", "14": "3V3", "15": "GND", "16": "5V"}, "nc": [], "props": {}}, {"des": "J1", "part": "排母HDR1X8-2.54", "x": 140, "y": 590, "rot": 0, "nets": {"1": "PWM_IN_AUX3", "2": "LED_BRAKE", "3": "LED_REVERSE", "4": "LED_DIY2", "5": "LED_DIY3", "6": "LED_TURN_L", "7": "LED_TURN_R", "8": "LED_HEADLIGHT"}, "nc": [], "props": {"Convert to PCB": "no"}}, {"des": "J2", "part": "排母HDR1X8-2.54", "x": 140, "y": 340, "rot": 0, "nets": {"1": "PWM_IN_THR", "2": "PWM_IN_STEER", "3": "LED_DIY1", "4": "PWM_IN_AUX1", "5": "PWM_IN_AUX2", "6": "3V3", "7": "GND", "8": "5V"}, "nc": [], "props": {"Convert to PCB": "no"}}, {"des": "TP1", "part": "5010_C2906765", "x": 850, "y": 700, "rot": 0, "nets": {"1": "5V"}, "nc": [], "props": {"Value": "5V"}}, {"des": "TP2", "part": "5010_C2906765", "x": 850, "y": 610, "rot": 0, "nets": {"1": "3V3"}, "nc": [], "props": {"Value": "3V3"}}, {"des": "TP3", "part": "5010_C2906765", "x": 850, "y": 520, "rot": 0, "nets": {"1": "GND"}, "nc": [], "props": {"Value": "GND"}}, {"des": "TP4", "part": "5010_C2906765", "x": 850, "y": 430, "rot": 0, "nets": {"1": "V_BEC"}, "nc": [], "props": {"Value": "V_BEC"}}, {"des": "TP5", "part": "5010_C2906765", "x": 850, "y": 340, "rot": 0, "nets": {"1": "LED_DIY3"}, "nc": [], "props": {"Value": "BOOT/GPIO9"}}, {"des": "TP6", "part": "5010_C2906765", "x": 850, "y": 250, "rot": 0, "nets": {}, "nc": ["1"], "props": {"Value": "EN (module pad only)"}}], "texts": [["主控与 GPIO（ESP32-C3 SuperMini）", 80, 790], ["U1 引脚：1=GPIO5 2=GPIO6 3=GPIO7 4=GPIO8 5=GPIO9 6=GPIO10 7=GPIO20 8=GPIO21", 80, 170], ["9=GPIO0 10=GPIO1 11=GPIO2 12=GPIO3 13=GPIO4 14=3V3 15=GND 16=5V；J1/J2 为 1x8 排母（仅 BOM）", 80, 145], ["TP6 EN：模块 EN 未引出到 2x8 排针，此测试点仅作标识预留", 600, 220]]};
const out = { page: P.page, components: [], texts: [], errors: [] };
const base = { projectId: P.projectId, schematicName: P.schematicName, pageName: P.page };

async function addOne(spec) {
  const r = await eda.sch_SourcePrimitiveComponent.add({
    ...base, libraryUuid: P.libraryUuid, name: spec.part, x: spec.x, y: spec.y,
    designator: spec.des, rotation: spec.rot || 0, properties: spec.props || {}
  });
  if (!r || !r.ok) { out.errors.push({ des: spec.des, step: 'add', r }); return; }
  const pid = r.value.primitiveId;
  const pg = await eda.sch_SourcePin.getGeometry({ ...base, primitiveId: pid });
  if (!pg || !pg.ok) { out.errors.push({ des: spec.des, step: 'geom', pg }); return; }
  const rec = { des: spec.des, pid, pins: [] };
  for (const pin of pg.value) {
    const pn = String(pin.pinNumber);
    const nc = (spec.nc || []).includes(pn);
    const net = (spec.nets || {})[pn];
    if (nc) {
      const nr = await eda.sch_SourcePin.setNoConnect({ ...base, primitiveId: pid, pinId: pin.pinId, noConnect: true });
      rec.pins.push({ n: pn, nc: true, ok: !!(nr && nr.ok) });
      if (!nr || !nr.ok) out.errors.push({ des: spec.des, step: 'nc', pin: pn, nr });
      continue;
    }
    if (!net) { out.errors.push({ des: spec.des, step: 'missing_net', pin: pn, pinName: pin.pinName }); continue; }
    let dx = 0, dy = 0;
    if (pin.side === 'left') dx = -20;
    else if (pin.side === 'right') dx = 20;
    else if (pin.side === 'top') dy = 20;
    else if (pin.side === 'bottom') dy = -20;
    const ex = pin.x + dx, ey = pin.y + dy;
    const wr = await eda.sch_SourcePrimitiveWire.add({ ...base, line: [pin.x, pin.y, ex, ey], net });
    const lr = await eda.sch_SourcePrimitiveAttribute.addNetLabel({ ...base, net, x: ex, y: ey, rotation: 0 });
    rec.pins.push({ n: pn, net, wire: !!(wr && wr.ok), label: !!(lr && lr.ok) });
    if (!wr || !wr.ok || !lr || !lr.ok) out.errors.push({ des: spec.des, step: 'wire_label', pin: pn, net, wr, lr });
  }
  out.components.push(rec);
}

for (const spec of P.components) { await addOne(spec); }
for (const t of P.texts) {
  const tr = await eda.sch_SourcePrimitiveText.add({ ...base, text: t[0], x: t[1], y: t[2], rotation: 0 });
  out.texts.push({ text: t[0], ok: !!(tr && tr.ok) });
  if (!tr || !tr.ok) out.errors.push({ step: 'text', t, tr });
}
out.persist = await eda.sch_SourceDocument.waitForPersistReady({ projectId: P.projectId, timeoutMs: 60000 });
out.ok = out.errors.length === 0;
return out;
