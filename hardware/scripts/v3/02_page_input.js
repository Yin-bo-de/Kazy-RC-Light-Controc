
const P = {"page": "INPUT", "projectId": "df668d1871c2547f251a81b5c4e1382b17a29b9cf12c29a4b8a133f152262f33", "schematicName": "light-control-sch", "libraryUuid": "0819f05c4eef4c71ace90d822a990e87", "components": [{"des": "J_ESC", "part": "黄色排针A_HEADER3", "x": 120, "y": 720, "rot": 0, "nets": {"1": "S_THR_FROM_RX", "2": "V_BEC_RAW", "3": "GND"}, "nc": [], "props": {}}, {"des": "J_SERVO", "part": "黄色排针A_HEADER3", "x": 120, "y": 600, "rot": 0, "nets": {"1": "S_STEER_FROM_RX", "2": "V_BEC", "3": "GND"}, "nc": [], "props": {}}, {"des": "J_RX2", "part": "黄色排针A_HEADER3", "x": 120, "y": 480, "rot": 0, "nets": {"1": "S_THR_FROM_RX", "2": "V_BEC", "3": "GND"}, "nc": [], "props": {"Value": "RX_PWR_THR_3P"}}, {"des": "J_RX_SIG", "part": "SIP4", "x": 120, "y": 320, "rot": 0, "nets": {"1": "S_STEER_FROM_RX", "2": "S_AUX1", "3": "S_AUX2", "4": "S_AUX3"}, "nc": [], "props": {"Value": "RX_SIG_CH1_AUX1_2_3_4P"}}, {"des": "R25", "part": "RMC08051K1%N", "x": 560, "y": 730, "rot": 0, "nets": {"1": "S_THR_FROM_RX", "2": "PWM_THR_FILT"}, "nc": [], "props": {}}, {"des": "C10", "part": "CC0805X7R50V103KN", "x": 560, "y": 650, "rot": 0, "nets": {"1": "PWM_THR_FILT", "2": "GND"}, "nc": [], "props": {}}, {"des": "R30", "part": "RMC0805100K1%N", "x": 560, "y": 570, "rot": 0, "nets": {"1": "PWM_THR_FILT", "2": "GND"}, "nc": [], "props": {}}, {"des": "R26", "part": "RMC08051K1%N", "x": 770, "y": 730, "rot": 0, "nets": {"1": "S_STEER_FROM_RX", "2": "PWM_STEER_FILT"}, "nc": [], "props": {}}, {"des": "C11", "part": "CC0805X7R50V103KN", "x": 770, "y": 650, "rot": 0, "nets": {"1": "PWM_STEER_FILT", "2": "GND"}, "nc": [], "props": {}}, {"des": "R31", "part": "RMC0805100K1%N", "x": 770, "y": 570, "rot": 0, "nets": {"1": "PWM_STEER_FILT", "2": "GND"}, "nc": [], "props": {}}, {"des": "R27", "part": "RMC08051K1%N", "x": 980, "y": 730, "rot": 0, "nets": {"1": "S_AUX1", "2": "PWM_AUX1_FILT"}, "nc": [], "props": {}}, {"des": "C12", "part": "CC0805X7R50V103KN", "x": 980, "y": 650, "rot": 0, "nets": {"1": "PWM_AUX1_FILT", "2": "GND"}, "nc": [], "props": {}}, {"des": "R32", "part": "RMC0805100K1%N", "x": 980, "y": 570, "rot": 0, "nets": {"1": "PWM_AUX1_FILT", "2": "GND"}, "nc": [], "props": {}}, {"des": "R28", "part": "RMC08051K1%N", "x": 560, "y": 430, "rot": 0, "nets": {"1": "S_AUX2", "2": "PWM_AUX2_FILT"}, "nc": [], "props": {}}, {"des": "C13", "part": "CC0805X7R50V103KN", "x": 560, "y": 350, "rot": 0, "nets": {"1": "PWM_AUX2_FILT", "2": "GND"}, "nc": [], "props": {}}, {"des": "R33", "part": "RMC0805100K1%N", "x": 560, "y": 270, "rot": 0, "nets": {"1": "PWM_AUX2_FILT", "2": "GND"}, "nc": [], "props": {}}, {"des": "R29", "part": "RMC08051K1%N", "x": 770, "y": 430, "rot": 0, "nets": {"1": "S_AUX3", "2": "PWM_AUX3_FILT"}, "nc": [], "props": {}}, {"des": "C14", "part": "CC0805X7R50V103KN", "x": 770, "y": 350, "rot": 0, "nets": {"1": "PWM_AUX3_FILT", "2": "GND"}, "nc": [], "props": {}}, {"des": "R34", "part": "RMC0805100K1%N", "x": 770, "y": 270, "rot": 0, "nets": {"1": "PWM_AUX3_FILT", "2": "GND"}, "nc": [], "props": {}}, {"des": "U4", "part": "CD74HC4050M", "x": 990, "y": 390, "rot": 0, "nets": {"1": "3V3", "8": "GND", "3": "PWM_THR_FILT", "2": "PWM_IN_THR", "5": "PWM_STEER_FILT", "4": "PWM_IN_STEER", "7": "PWM_AUX1_FILT", "6": "PWM_IN_AUX1", "9": "PWM_AUX2_FILT", "10": "PWM_IN_AUX2", "11": "PWM_AUX3_FILT", "12": "PWM_IN_AUX3", "14": "GND"}, "nc": ["13", "15", "16"], "props": {}}, {"des": "C8", "part": "CC0805X7R50V104KN", "x": 960, "y": 190, "rot": 0, "nets": {"1": "3V3", "2": "GND"}, "nc": [], "props": {}}], "texts": [["PWM 输入与直通（v3）", 80, 790], ["J_RX2 3pin：接接收机油门通道，提供 V_BEC/GND 给接收机并取油门 PWM；J_RX2 pin1 -> J_ESC pin1 直通", 80, 170], ["J_RX_SIG 1x4：仅信号，1=CH1 转向（直通 J_SERVO pin1）、2=AUX1、3=AUX2、4=AUX3", 80, 145], ["每路输入：1k 串联 + 10nF 对地 + 100k 下拉，经 CD74HC4050M 转 3.3V 进 GPIO", 80, 120]]};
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
      rec.pins.push({ n: pn, nm: pin.pinName, nc: true, ok: !!(nr && nr.ok) });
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
    rec.pins.push({ n: pn, nm: pin.pinName, net, wire: !!(wr && wr.ok), label: !!(lr && lr.ok) });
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
