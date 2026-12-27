
const P = {"page": "OUTPUT", "projectId": "df668d1871c2547f251a81b5c4e1382b17a29b9cf12c29a4b8a133f152262f33", "schematicName": "light-control-sch", "libraryUuid": "0819f05c4eef4c71ace90d822a990e87", "components": [{"des": "U2", "part": "74HC14D,653", "x": 200, "y": 755, "rot": 0, "nets": {"1": "LED_BRAKE", "2": "DRV_BRAKE", "3": "LED_REVERSE", "4": "DRV_REVERSE", "5": "LED_TURN_L", "6": "DRV_TURN_L", "9": "LED_TURN_R", "8": "DRV_TURN_R", "11": "LED_HEADLIGHT", "10": "DRV_HEADLIGHT", "13": "LED_DIY1", "12": "DRV_DIY1", "7": "GND", "14": "3V3"}, "nc": [], "props": {}}, {"des": "U3", "part": "74HC14D,653", "x": 600, "y": 755, "rot": 0, "nets": {"1": "LED_DIY2", "2": "DRV_DIY2", "3": "LED_DIY3", "4": "DRV_DIY3", "5": "GND", "9": "GND", "11": "GND", "13": "GND", "7": "GND", "14": "3V3"}, "nc": ["6", "8", "10", "12"], "props": {}}, {"des": "C6", "part": "CC0805X7R50V104KN", "x": 400, "y": 755, "rot": 0, "nets": {"1": "3V3", "2": "GND"}, "nc": [], "props": {}}, {"des": "C7", "part": "CC0805X7R50V104KN", "x": 800, "y": 755, "rot": 0, "nets": {"1": "3V3", "2": "GND"}, "nc": [], "props": {}}, {"des": "R1", "part": "RMC080510K1%N", "x": 100, "y": 380, "rot": 0, "nets": {"1": "3V3", "2": "LED_BRAKE"}, "nc": [], "props": {}}, {"des": "R9", "part": "RMC08051001%N", "x": 240, "y": 380, "rot": 0, "nets": {"1": "DRV_BRAKE", "2": "Q1_GATE"}, "nc": [], "props": {}}, {"des": "R17", "part": "RMC0805100K1%N", "x": 100, "y": 290, "rot": 0, "nets": {"1": "Q1_GATE", "2": "GND"}, "nc": [], "props": {}}, {"des": "Q1", "part": "AO3400A_C344010", "x": 110, "y": 200, "rot": 0, "nets": {"1": "Q1_GATE", "2": "GND", "3": "OUT_BRAKE"}, "nc": [], "props": {}}, {"des": "J_OUT1", "part": "HEAD2", "x": 250, "y": 200, "rot": 0, "nets": {"1": "V_LED", "2": "OUT_BRAKE"}, "nc": [], "props": {"Value": "OUT_2P_V+_OUT-"}}, {"des": "R2", "part": "RMC080510K1%N", "x": 375, "y": 380, "rot": 0, "nets": {"1": "3V3", "2": "LED_REVERSE"}, "nc": [], "props": {}}, {"des": "R10", "part": "RMC08051001%N", "x": 515, "y": 380, "rot": 0, "nets": {"1": "DRV_REVERSE", "2": "Q2_GATE"}, "nc": [], "props": {}}, {"des": "R18", "part": "RMC0805100K1%N", "x": 375, "y": 290, "rot": 0, "nets": {"1": "Q2_GATE", "2": "GND"}, "nc": [], "props": {}}, {"des": "Q2", "part": "AO3400A_C344010", "x": 385, "y": 200, "rot": 0, "nets": {"1": "Q2_GATE", "2": "GND", "3": "OUT_REVERSE"}, "nc": [], "props": {}}, {"des": "J_OUT2", "part": "HEAD2", "x": 525, "y": 200, "rot": 0, "nets": {"1": "V_LED", "2": "OUT_REVERSE"}, "nc": [], "props": {"Value": "OUT_2P_V+_OUT-"}}, {"des": "R3", "part": "RMC080510K1%N", "x": 650, "y": 380, "rot": 0, "nets": {"1": "3V3", "2": "LED_TURN_L"}, "nc": [], "props": {}}, {"des": "R11", "part": "RMC08051001%N", "x": 790, "y": 380, "rot": 0, "nets": {"1": "DRV_TURN_L", "2": "Q3_GATE"}, "nc": [], "props": {}}, {"des": "R19", "part": "RMC0805100K1%N", "x": 650, "y": 290, "rot": 0, "nets": {"1": "Q3_GATE", "2": "GND"}, "nc": [], "props": {}}, {"des": "Q3", "part": "AO3400A_C344010", "x": 660, "y": 200, "rot": 0, "nets": {"1": "Q3_GATE", "2": "GND", "3": "OUT_TURN_L"}, "nc": [], "props": {}}, {"des": "J_OUT3", "part": "HEAD2", "x": 800, "y": 200, "rot": 0, "nets": {"1": "V_LED", "2": "OUT_TURN_L"}, "nc": [], "props": {"Value": "OUT_2P_V+_OUT-"}}, {"des": "R4", "part": "RMC080510K1%N", "x": 925, "y": 380, "rot": 0, "nets": {"1": "3V3", "2": "LED_TURN_R"}, "nc": [], "props": {}}, {"des": "R12", "part": "RMC08051001%N", "x": 1065, "y": 380, "rot": 0, "nets": {"1": "DRV_TURN_R", "2": "Q4_GATE"}, "nc": [], "props": {}}, {"des": "R20", "part": "RMC0805100K1%N", "x": 925, "y": 290, "rot": 0, "nets": {"1": "Q4_GATE", "2": "GND"}, "nc": [], "props": {}}, {"des": "Q4", "part": "AO3400A_C344010", "x": 935, "y": 200, "rot": 0, "nets": {"1": "Q4_GATE", "2": "GND", "3": "OUT_TURN_R"}, "nc": [], "props": {}}, {"des": "J_OUT4", "part": "HEAD2", "x": 1075, "y": 200, "rot": 0, "nets": {"1": "V_LED", "2": "OUT_TURN_R"}, "nc": [], "props": {"Value": "OUT_2P_V+_OUT-"}}, {"des": "R5", "part": "RMC080510K1%N", "x": 100, "y": 660, "rot": 0, "nets": {"1": "3V3", "2": "LED_HEADLIGHT"}, "nc": [], "props": {}}, {"des": "R13", "part": "RMC08051001%N", "x": 240, "y": 660, "rot": 0, "nets": {"1": "DRV_HEADLIGHT", "2": "Q5_GATE"}, "nc": [], "props": {}}, {"des": "R21", "part": "RMC0805100K1%N", "x": 100, "y": 570, "rot": 0, "nets": {"1": "Q5_GATE", "2": "GND"}, "nc": [], "props": {}}, {"des": "Q5", "part": "AO3400A_C344010", "x": 110, "y": 480, "rot": 0, "nets": {"1": "Q5_GATE", "2": "GND", "3": "OUT_HEADLIGHT"}, "nc": [], "props": {}}, {"des": "J_OUT5", "part": "HEAD2", "x": 250, "y": 480, "rot": 0, "nets": {"1": "V_LED", "2": "OUT_HEADLIGHT"}, "nc": [], "props": {"Value": "OUT_2P_V+_OUT-"}}, {"des": "R6", "part": "RMC080510K1%N", "x": 375, "y": 660, "rot": 0, "nets": {"1": "3V3", "2": "LED_DIY1"}, "nc": [], "props": {}}, {"des": "R14", "part": "RMC08051001%N", "x": 515, "y": 660, "rot": 0, "nets": {"1": "DRV_DIY1", "2": "Q6_GATE"}, "nc": [], "props": {}}, {"des": "R22", "part": "RMC0805100K1%N", "x": 375, "y": 570, "rot": 0, "nets": {"1": "Q6_GATE", "2": "GND"}, "nc": [], "props": {}}, {"des": "Q6", "part": "AO3400A_C344010", "x": 385, "y": 480, "rot": 0, "nets": {"1": "Q6_GATE", "2": "GND", "3": "OUT_DIY1"}, "nc": [], "props": {}}, {"des": "J_OUT6", "part": "HEAD2", "x": 525, "y": 480, "rot": 0, "nets": {"1": "V_LED", "2": "OUT_DIY1"}, "nc": [], "props": {"Value": "OUT_2P_V+_OUT-"}}, {"des": "R7", "part": "RMC080510K1%N", "x": 650, "y": 660, "rot": 0, "nets": {"1": "3V3", "2": "LED_DIY2"}, "nc": [], "props": {}}, {"des": "R15", "part": "RMC08051001%N", "x": 790, "y": 660, "rot": 0, "nets": {"1": "DRV_DIY2", "2": "Q7_GATE"}, "nc": [], "props": {}}, {"des": "R23", "part": "RMC0805100K1%N", "x": 650, "y": 570, "rot": 0, "nets": {"1": "Q7_GATE", "2": "GND"}, "nc": [], "props": {}}, {"des": "Q7", "part": "AO3400A_C344010", "x": 660, "y": 480, "rot": 0, "nets": {"1": "Q7_GATE", "2": "GND", "3": "OUT_DIY2"}, "nc": [], "props": {}}, {"des": "J_OUT7", "part": "HEAD2", "x": 800, "y": 480, "rot": 0, "nets": {"1": "V_LED", "2": "OUT_DIY2"}, "nc": [], "props": {"Value": "OUT_2P_V+_OUT-"}}, {"des": "R8", "part": "RMC080510K1%N", "x": 925, "y": 660, "rot": 0, "nets": {"1": "3V3", "2": "LED_DIY3"}, "nc": [], "props": {}}, {"des": "R16", "part": "RMC08051001%N", "x": 1065, "y": 660, "rot": 0, "nets": {"1": "DRV_DIY3", "2": "Q8_GATE"}, "nc": [], "props": {}}, {"des": "R24", "part": "RMC0805100K1%N", "x": 925, "y": 570, "rot": 0, "nets": {"1": "Q8_GATE", "2": "GND"}, "nc": [], "props": {}}, {"des": "Q8", "part": "AO3400A_C344010", "x": 935, "y": 480, "rot": 0, "nets": {"1": "Q8_GATE", "2": "GND", "3": "OUT_DIY3"}, "nc": [], "props": {}}, {"des": "J_OUT8", "part": "HEAD2", "x": 1075, "y": 480, "rot": 0, "nets": {"1": "V_LED", "2": "OUT_DIY3"}, "nc": [], "props": {"Value": "OUT_2P_V+_OUT-"}}], "texts": [["MOSFET 输出（74HC14 反相预驱 + AO3400A 低边开关）", 40, 810], ["J_OUT 2pin：1=V_LED(+)，2=OUT_x(-，MOSFET 低边)；仅接 2 线 LED 灯组，不装续流二极管", 40, 785], ["GPIO 高/高阻 -> 74HC14 输出低 -> MOSFET 关；GPIO 拉低 -> 输出高 -> MOSFET 导通", 40, 70], ["AO3400A SOT-23：1=G 2=S(GND) 3=D(OUT_x)；单路 1~2A，3.3V 栅极驱动", 40, 45]]};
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
