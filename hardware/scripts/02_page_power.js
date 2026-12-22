
const P = {"page": "POWER", "projectId": "f9e2ea2b7e7a53f76015b082ad7d93f8330f747f8d519037e55e77f53c22b77c", "schematicName": "light-control-sch", "libraryUuid": "0819f05c4eef4c71ace90d822a990e87", "components": [{"des": "Q9", "part": "IRF9540NPBF", "x": 140, "y": 660, "rot": 0, "nets": {"1": "Q9_GATE", "2": "V_BEC_RAW", "3": "V_BEC"}, "nc": [], "props": {}}, {"des": "R35", "part": "RD1/4W10KJT/BA1", "x": 80, "y": 550, "rot": 0, "nets": {"1": "Q9_GATE", "2": "GND"}, "nc": [], "props": {}}, {"des": "D12", "part": "BZX55C12", "x": 280, "y": 660, "rot": 0, "nets": {"1": "Q9_GATE", "2": "V_BEC"}, "nc": [], "props": {}}, {"des": "D10", "part": "P6KE9.1A R0G", "x": 140, "y": 470, "rot": 0, "nets": {"1": "V_BEC", "2": "GND"}, "nc": [], "props": {}}, {"des": "C1", "part": "470UF16VE130GF", "x": 140, "y": 370, "rot": 0, "nets": {"1": "V_BEC", "2": "GND"}, "nc": [], "props": {}}, {"des": "F1", "part": "RXEF110", "x": 140, "y": 270, "rot": 0, "nets": {"1": "V_BEC", "2": "V_BEC_LOGIC"}, "nc": [], "props": {}}, {"des": "U5", "part": "SIP4", "x": 390, "y": 680, "rot": 0, "nets": {"1": "V_BEC_LOGIC", "2": "GND", "3": "5V_U5", "4": "GND"}, "nc": [], "props": {"Value": "TPS63070_5V_1A_MODULE"}}, {"des": "C9", "part": "CL0805X7R50V104KS", "x": 390, "y": 550, "rot": 0, "nets": {"1": "5V_U5", "2": "GND"}, "nc": [], "props": {}}, {"des": "C2", "part": "KNE2100UF10V149EC0013", "x": 590, "y": 680, "rot": 0, "nets": {"1": "5V_U5", "2": "GND"}, "nc": [], "props": {}}, {"des": "D1", "part": "SS34", "x": 590, "y": 570, "rot": 0, "nets": {"1": "5V", "2": "5V_U5"}, "nc": [], "props": {}}, {"des": "C3", "part": "KNE2100UF10V149EC0013", "x": 590, "y": 460, "rot": 0, "nets": {"1": "5V", "2": "GND"}, "nc": [], "props": {}}, {"des": "C4", "part": "KNE2100UF10V149EC0013", "x": 590, "y": 350, "rot": 0, "nets": {"1": "3V3", "2": "GND"}, "nc": [], "props": {}}, {"des": "F2", "part": "RXEF300", "x": 820, "y": 680, "rot": 0, "nets": {"1": "V_LED_RAW", "2": "V_LED"}, "nc": [], "props": {}}, {"des": "D11", "part": "P6KE15A", "x": 820, "y": 560, "rot": 0, "nets": {"1": "V_LED", "2": "GND"}, "nc": [], "props": {}}, {"des": "C5", "part": "100UF25VE110GF", "x": 820, "y": 450, "rot": 0, "nets": {"1": "V_LED", "2": "GND"}, "nc": [], "props": {}}, {"des": "JP_LED_SEL", "part": "黄色排针A_HEADER3", "x": 1010, "y": 680, "rot": 0, "nets": {"1": "V_BEC", "2": "V_LED_RAW", "3": "V_LED_EXT"}, "nc": [], "props": {"Value": "JUMPER_3P"}}, {"des": "J_LED_PWR", "part": "KF2EDGK-5.08-2P", "x": 1010, "y": 540, "rot": 0, "nets": {"1": "V_LED_EXT", "2": "GND"}, "nc": [], "props": {}}], "texts": [["电源与保护", 80, 790], ["BEC 5~9V 输入：先确认接收机/舵机耐压；JP_LED_SEL 1-2=BEC，2-3=EXT 外部 5~12V", 80, 150], ["U5 引脚：1=VIN 2=GND 3=VOUT(5V) 4=GND（TPS63070 升降压模块）", 80, 125]]};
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
