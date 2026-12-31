
const P = {"page": "POWER", "projectId": "df668d1871c2547f251a81b5c4e1382b17a29b9cf12c29a4b8a133f152262f33", "schematicName": "light-control-sch", "libraryUuid": "0819f05c4eef4c71ace90d822a990e87", "components": [{"des": "Q9", "part": "AO4407A_C3011194", "x": 140, "y": 660, "rot": 0, "nets": {"1": "V_BEC", "2": "V_BEC", "3": "V_BEC", "4": "Q9_GATE", "5": "V_BEC_RAW", "6": "V_BEC_RAW", "7": "V_BEC_RAW", "8": "V_BEC_RAW"}, "nc": [], "props": {}}, {"des": "R35", "part": "RMC080510K1%N", "x": 80, "y": 550, "rot": 0, "nets": {"1": "Q9_GATE", "2": "GND"}, "nc": [], "props": {}}, {"des": "D12", "part": "BZX84C12", "x": 280, "y": 660, "rot": 0, "nets": {"1": "Q9_GATE", "3": "V_BEC"}, "nc": ["2"], "props": {}}, {"des": "D10", "part": "P6SMB9.1A", "x": 140, "y": 470, "rot": 0, "nets": {"1": "V_BEC", "2": "GND"}, "nc": [], "props": {}}, {"des": "C1", "part": "RVT220UF16V67RV0015", "x": 140, "y": 370, "rot": 0, "nets": {"1": "V_BEC", "2": "GND"}, "nc": [], "props": {}}, {"des": "F1", "part": "1812L110/33MR", "x": 140, "y": 270, "rot": 0, "nets": {"1": "V_BEC", "2": "V_BEC_LOGIC"}, "nc": [], "props": {}}, {"des": "U5", "part": "LM2596T-5.0_C126046", "x": 390, "y": 680, "rot": 0, "nets": {"1": "V_BEC_LOGIC", "2": "U5_SW", "3": "GND", "4": "5V_U5", "5": "GND"}, "nc": [], "props": {}}, {"des": "L1", "part": "SL1010T-470K-N", "x": 390, "y": 430, "rot": 0, "nets": {"1": "U5_SW", "2": "5V_U5"}, "nc": [], "props": {}}, {"des": "D13", "part": "SB560", "x": 390, "y": 310, "rot": 0, "nets": {"1": "U5_SW", "2": "GND"}, "nc": [], "props": {}}, {"des": "C16", "part": "RVT220UF16V67RV0015", "x": 1010, "y": 680, "rot": 0, "nets": {"1": "V_BEC_LOGIC", "2": "GND"}, "nc": [], "props": {}}, {"des": "C17", "part": "RVT220UF16V67RV0015", "x": 1010, "y": 560, "rot": 0, "nets": {"1": "5V_U5", "2": "GND"}, "nc": [], "props": {}}, {"des": "C15", "part": "CC0805X7R50V104KN", "x": 1010, "y": 440, "rot": 0, "nets": {"1": "V_BEC_LOGIC", "2": "GND"}, "nc": [], "props": {}}, {"des": "C9", "part": "CC0805X7R50V104KN", "x": 390, "y": 550, "rot": 0, "nets": {"1": "5V_U5", "2": "GND"}, "nc": [], "props": {}}, {"des": "C2", "part": "C1210X5R107M100NT", "x": 590, "y": 680, "rot": 0, "nets": {"1": "5V_U5", "2": "GND"}, "nc": [], "props": {}}, {"des": "D1", "part": "SS34", "x": 590, "y": 570, "rot": 0, "nets": {"1": "5V", "2": "5V_U5"}, "nc": [], "props": {}}, {"des": "C3", "part": "C1210X5R107M100NT", "x": 590, "y": 460, "rot": 0, "nets": {"1": "5V", "2": "GND"}, "nc": [], "props": {}}, {"des": "C4", "part": "C1210X5R107M100NT", "x": 590, "y": 350, "rot": 0, "nets": {"1": "3V3", "2": "GND"}, "nc": [], "props": {}}, {"des": "F2", "part": "2920L300/24GR", "x": 820, "y": 680, "rot": 0, "nets": {"1": "V_BEC", "2": "V_LED"}, "nc": [], "props": {}}, {"des": "D11", "part": "SMBJ15A", "x": 820, "y": 560, "rot": 0, "nets": {"1": "V_LED", "2": "GND"}, "nc": [], "props": {}}, {"des": "C5", "part": "100UF25V6.3x7.7VT", "x": 820, "y": 450, "rot": 0, "nets": {"1": "V_LED", "2": "GND"}, "nc": [], "props": {}}], "texts": [["电源与保护（v3 板上 LM2596T-5.0 降压）", 80, 790], ["BEC >7.4V 输入（上限看 D10 9.1V TVS）：先确认接收机/舵机耐压；LED 直接取电调 BEC（F2→V_LED）", 80, 150], ["U5=LM2596T-5.0 板上降压：1=VIN 2=OUTPUT 3=GND 4=FB 5=ON/OFF→GND；L1=33uH/5.5A，D13=SS56", 80, 125], ["Q9 AO4407A_C3011194：1/2/3=S(V_BEC) 4=G 5/6/7/8=D(V_BEC_RAW)；D12 BZX84C12 1=A 3=K 2=NC", 80, 100], ["C1=220uF/16V 贴片电解（正极 pin1）；C2~C4=100uF/10V 1210 MLCC；C5=100uF/25V 贴片电解", 80, 75], ["C15=100nF 输入去耦，C16=220uF/16V 输入，C17=220uF/16V 输出（5V 需输入 ≥6.5V）", 80, 50]]};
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
