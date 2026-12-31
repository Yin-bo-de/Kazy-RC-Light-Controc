#!/usr/bin/env python3
"""生成 v3 四页原理图元件放置脚本（50×50 贴片版，电气拓扑/GPIO 与 v2 一致）。"""
import json
import os

SYS_LIB = "0819f05c4eef4c71ace90d822a990e87"
PROJECT_ID = "df668d1871c2547f251a81b5c4e1382b17a29b9cf12c29a4b8a133f152262f33"
SCH_NAME = "light-control-sch"

PARTS = {
    "supermini": "ESP32-C3 SuperMini_TH",
    "hc14": "74HC14D,653",
    "hc4050": "CD74HC4050M",
    "sip4": "SIP4",
    "nmos": "AO3400A_C344010",
    "pmos": "AO4407A_C3011194",
    "ss34": "SS34",
    "p6smb9": "P6SMB9.1A",
    "smbj15": "SMBJ15A",
    "bzx84c12": "BZX84C12",
    "pptc1a": "1812L110/33MR",
    "pptc3a": "2920L300/24GR",
    "r10k": "RMC080510K1%N",
    "r100": "RMC08051001%N",
    "r100k": "RMC0805100K1%N",
    "r1k": "RMC08051K1%N",
    "c220": "RVT220UF16V67RV0015",
    "c100_10v": "C1210X5R107M100NT",
    "c100_25v": "100UF25V6.3x7.7VT",
    "c100n": "CC0805X7R50V104KN",
    "c10n": "CC0805X7R50V103KN",
    "hdr3": "黄色排针A_HEADER3",
    "hdr2": "HEAD2",
    "hdr4": "SIP4",
    "hdr8f": "排母HDR1X8-2.54",
    "term2": "KF2EDGJVC-3.5-2P",
    "tp": "5017",
}


def comp(des, part, x, y, nets=None, nc=None, props=None):
    return {
        "des": des, "part": PARTS[part] if part in PARTS else part,
        "x": x, "y": y, "rot": 0,
        "nets": nets or {}, "nc": nc or [], "props": props or {},
    }


# ---------------- POWER 页 ----------------
# Q9 AO4407A (SOP-8): 1/2/3=S -> V_BEC, 4=G -> Q9_GATE, 5/6/7/8=D -> V_BEC_RAW
power = [
    comp("Q9", "pmos", 140, 660, {
        "1": "V_BEC", "2": "V_BEC", "3": "V_BEC", "4": "Q9_GATE",
        "5": "V_BEC_RAW", "6": "V_BEC_RAW", "7": "V_BEC_RAW", "8": "V_BEC_RAW",
    }),
    comp("R35", "r10k", 80, 550, {"1": "Q9_GATE", "2": "GND"}),
    # BZX84C12 (SOT-23): 1=A -> Q9_GATE, 2=NC, 3=K -> V_BEC
    comp("D12", "bzx84c12", 280, 660, {"1": "Q9_GATE", "3": "V_BEC"}, nc=["2"]),
    comp("D10", "p6smb9", 140, 470, {"1": "V_BEC", "2": "GND"}),
    comp("C1", "c220", 140, 370, {"1": "V_BEC", "2": "GND"}),
    comp("F1", "pptc1a", 140, 270, {"1": "V_BEC", "2": "V_BEC_LOGIC"}),
    # 2026-12-30 板上 LM2596T-5.0 固定 5V 降压电路（去掉外置模块排针）；2026-12-31 U5 换为直排 5 脚 HTC C126046
    comp("U5", "LM2596T-5.0_C126046", 390, 680, {
        "1": "V_BEC_LOGIC", "2": "U5_SW", "3": "GND", "4": "5V_U5", "5": "GND",
    }),
    # 2026-12-31：L1 改 47uH 直插工字电感（SL1010T-470K-N，C280652）；D13 改 SB560 直插（DO-201AD，C139684）
    comp("L1", "SL1010T-470K-N", 390, 430, {"1": "U5_SW", "2": "5V_U5"}),
    comp("D13", "SB560", 390, 310, {"1": "U5_SW", "2": "GND"}),
    comp("C16", "RVT220UF16V67RV0015", 1010, 680, {"1": "V_BEC_LOGIC", "2": "GND"}),
    comp("C17", "RVT220UF16V67RV0015", 1010, 560, {"1": "5V_U5", "2": "GND"}),
    comp("C15", "CC0805X7R50V104KN", 1010, 440, {"1": "V_BEC_LOGIC", "2": "GND"}),
    comp("C9", "c100n", 390, 550, {"1": "5V_U5", "2": "GND"}),
    comp("C2", "c100_10v", 590, 680, {"1": "5V_U5", "2": "GND"}),
    comp("D1", "ss34", 590, 570, {"1": "5V", "2": "5V_U5"}),
    comp("C3", "c100_10v", 590, 460, {"1": "5V", "2": "GND"}),
    comp("C4", "c100_10v", 590, 350, {"1": "3V3", "2": "GND"}),
    comp("F2", "pptc3a", 820, 680, {"1": "V_BEC", "2": "V_LED"}),
    comp("D11", "smbj15", 820, 560, {"1": "V_LED", "2": "GND"}),
    comp("C5", "c100_25v", 820, 450, {"1": "V_LED", "2": "GND"}),
]

# ---------------- MCU 页 ----------------
u1_nets = {
    "1": "PWM_IN_AUX3", "2": "LED_BRAKE", "3": "LED_REVERSE", "4": "LED_DIY2",
    "5": "LED_DIY3", "6": "LED_TURN_L", "7": "LED_TURN_R", "8": "LED_HEADLIGHT",
    "9": "PWM_IN_THR", "10": "PWM_IN_STEER", "11": "LED_DIY1", "12": "PWM_IN_AUX1",
    "13": "PWM_IN_AUX2", "14": "3V3", "15": "GND", "16": "5V",
}
j1_nets = {str(i): u1_nets[str(i)] for i in range(1, 9)}
j2_nets = {str(i): u1_nets[str(i + 8)] for i in range(1, 9)}
mcu = [
    comp("U1", "supermini", 470, 450, u1_nets),
    comp("J1", "hdr8f", 140, 590, j1_nets, props={"Convert to PCB": "no"}),
    comp("J2", "hdr8f", 140, 340, j2_nets, props={"Convert to PCB": "no"}),
    comp("TP1", "tp", 850, 700, {"1": "5V"}, props={"Value": "5V"}),
    comp("TP2", "tp", 850, 610, {"1": "3V3"}, props={"Value": "3V3"}),
    comp("TP3", "tp", 850, 520, {"1": "GND"}, props={"Value": "GND"}),
]

# ---------------- INPUT 页 ----------------
input_page = [
    comp("J_ESC", "hdr3", 120, 720, {"1": "S_THR_FROM_RX", "2": "V_BEC_RAW", "3": "GND"}),
    comp("J_SERVO", "hdr3", 120, 600, {"1": "S_STEER_FROM_RX", "2": "V_BEC", "3": "GND"}),
    comp("J_RX2", "hdr3", 120, 480, {"1": "S_THR_FROM_RX", "2": "V_BEC", "3": "GND"},
         props={"Value": "RX_PWR_THR_3P"}),
    comp("J_RX_SIG", "hdr4", 120, 320, {"1": "S_STEER_FROM_RX", "2": "S_AUX1", "3": "S_AUX2", "4": "S_AUX3"},
         props={"Value": "RX_SIG_CH1_AUX1_2_3_4P"}),
    comp("R25", "r1k", 560, 730, {"1": "S_THR_FROM_RX", "2": "PWM_THR_FILT"}),
    comp("C10", "c10n", 560, 650, {"1": "PWM_THR_FILT", "2": "GND"}),
    comp("R30", "r100k", 560, 570, {"1": "PWM_THR_FILT", "2": "GND"}),
    comp("R26", "r1k", 770, 730, {"1": "S_STEER_FROM_RX", "2": "PWM_STEER_FILT"}),
    comp("C11", "c10n", 770, 650, {"1": "PWM_STEER_FILT", "2": "GND"}),
    comp("R31", "r100k", 770, 570, {"1": "PWM_STEER_FILT", "2": "GND"}),
    comp("R27", "r1k", 980, 730, {"1": "S_AUX1", "2": "PWM_AUX1_FILT"}),
    comp("C12", "c10n", 980, 650, {"1": "PWM_AUX1_FILT", "2": "GND"}),
    comp("R32", "r100k", 980, 570, {"1": "PWM_AUX1_FILT", "2": "GND"}),
    comp("R28", "r1k", 560, 430, {"1": "S_AUX2", "2": "PWM_AUX2_FILT"}),
    comp("C13", "c10n", 560, 350, {"1": "PWM_AUX2_FILT", "2": "GND"}),
    comp("R33", "r100k", 560, 270, {"1": "PWM_AUX2_FILT", "2": "GND"}),
    comp("R29", "r1k", 770, 430, {"1": "S_AUX3", "2": "PWM_AUX3_FILT"}),
    comp("C14", "c10n", 770, 350, {"1": "PWM_AUX3_FILT", "2": "GND"}),
    comp("R34", "r100k", 770, 270, {"1": "PWM_AUX3_FILT", "2": "GND"}),
    comp("U4", "hc4050", 990, 390, {
        "1": "3V3", "8": "GND",
        "3": "PWM_THR_FILT", "2": "PWM_IN_THR",
        "5": "PWM_STEER_FILT", "4": "PWM_IN_STEER",
        "7": "PWM_AUX1_FILT", "6": "PWM_IN_AUX1",
        "9": "PWM_AUX2_FILT", "10": "PWM_IN_AUX2",
        "11": "PWM_AUX3_FILT", "12": "PWM_IN_AUX3",
        "14": "GND",
    }, nc=["13", "15", "16"]),
    comp("C8", "c100n", 960, 190, {"1": "3V3", "2": "GND"}),
]

# ---------------- OUTPUT 页 ----------------
channels = [
    # i, gpio, drv, out, Q, J, Rp, Rg, Rd, col, row
    (1, "LED_BRAKE", "DRV_BRAKE", "OUT_BRAKE", "Q1", "J_OUT1", "R1", "R9", "R17", 0, 0),
    (2, "LED_REVERSE", "DRV_REVERSE", "OUT_REVERSE", "Q2", "J_OUT2", "R2", "R10", "R18", 1, 0),
    (3, "LED_TURN_L", "DRV_TURN_L", "OUT_TURN_L", "Q3", "J_OUT3", "R3", "R11", "R19", 2, 0),
    (4, "LED_TURN_R", "DRV_TURN_R", "OUT_TURN_R", "Q4", "J_OUT4", "R4", "R12", "R20", 3, 0),
    (5, "LED_HEADLIGHT", "DRV_HEADLIGHT", "OUT_HEADLIGHT", "Q5", "J_OUT5", "R5", "R13", "R21", 0, 1),
    (6, "LED_DIY1", "DRV_DIY1", "OUT_DIY1", "Q6", "J_OUT6", "R6", "R14", "R22", 1, 1),
    (7, "LED_DIY2", "DRV_DIY2", "OUT_DIY2", "Q7", "J_OUT7", "R7", "R15", "R23", 2, 1),
    (8, "LED_DIY3", "DRV_DIY3", "OUT_DIY3", "Q8", "J_OUT8", "R8", "R16", "R24", 3, 1),
]
output_page = [
    comp("U2", "hc14", 200, 755, {
        "1": "LED_BRAKE", "2": "DRV_BRAKE",
        "3": "LED_REVERSE", "4": "DRV_REVERSE",
        "5": "LED_TURN_L", "6": "DRV_TURN_L",
        "9": "LED_TURN_R", "8": "DRV_TURN_R",
        "11": "LED_HEADLIGHT", "10": "DRV_HEADLIGHT",
        "13": "LED_DIY1", "12": "DRV_DIY1",
        "7": "GND", "14": "3V3",
    }),
    comp("U3", "hc14", 600, 755, {
        "1": "LED_DIY2", "2": "DRV_DIY2",
        "3": "LED_DIY3", "4": "DRV_DIY3",
        "5": "GND", "9": "GND", "11": "GND", "13": "GND",
        "7": "GND", "14": "3V3",
    }, nc=["6", "8", "10", "12"]),
    comp("C6", "c100n", 400, 755, {"1": "3V3", "2": "GND"}),
    comp("C7", "c100n", 800, 755, {"1": "3V3", "2": "GND"}),
]
for (i, gpio, drv, out, q, j, rp, rg, rd, col, row) in channels:
    bx = 40 + col * 275
    by = 160 + row * 280
    gate = f"{q}_GATE"
    # AO3400A (SOT-23): 1=G, 2=S -> GND, 3=D -> OUT_x
    output_page += [
        comp(rp, "r10k", bx + 60, by + 220, {"1": "3V3", "2": gpio}),
        comp(rg, "r100", bx + 200, by + 220, {"1": drv, "2": gate}),
        comp(rd, "r100k", bx + 60, by + 130, {"1": gate, "2": "GND"}),
        comp(q, "nmos", bx + 70, by + 40, {"1": gate, "2": "GND", "3": out}),
        comp(j, "hdr2", bx + 210, by + 40, {"1": "V_LED", "2": out},
             props={"Value": "OUT_2P_V+_OUT-"}),
    ]

PAGES = {
    "POWER": power,
    "MCU": mcu,
    "INPUT": input_page,
    "OUTPUT": output_page,
}

TEXT_NOTES = {
    "POWER": [
        ("电源与保护（v3 板上 LM2596T-5.0 降压）", 80, 790),
        ("BEC >7.4V 输入（上限看 D10 9.1V TVS）：先确认接收机/舵机耐压；LED 直接取电调 BEC（F2→V_LED）", 80, 150),
        ("U5=LM2596T-5.0 直排 5 脚板上降压：1=VIN 2=OUTPUT 3=GND 4=FB 5=ON/OFF→GND；L1=47uH 直插，D13=SB560 直插", 80, 125),
        ("Q9 AO4407A_C3011194：1/2/3=S(V_BEC) 4=G 5/6/7/8=D(V_BEC_RAW)；D12 BZX84C12 1=A 3=K 2=NC", 80, 100),
        ("C1=220uF/16V 贴片电解（正极 pin1）；C2~C4=100uF/10V 1210 MLCC；C5=100uF/25V 贴片电解", 80, 75),
        ("C15=100nF 输入去耦，C16=220uF/16V 输入，C17=220uF/16V 输出（5V 需输入 ≥6.5V）", 80, 50),
    ],
    "MCU": [
        ("主控与 GPIO（ESP32-C3 SuperMini）", 80, 790),
        ("U1 引脚：1=GPIO5 2=GPIO6 3=GPIO7 4=GPIO8 5=GPIO9 6=GPIO10 7=GPIO20 8=GPIO21", 80, 170),
        ("9=GPIO0 10=GPIO1 11=GPIO2 12=GPIO3 13=GPIO4 14=3V3 15=GND 16=5V；J1/J2 为 1x8 排母（仅 BOM）", 80, 145),
        ("测试点 TP1=5V TP2=3V3 TP3=GND（5015 贴片测试点）；TP4~TP6 已取消", 600, 220),
    ],
    "INPUT": [
        ("PWM 输入与直通（v3）", 80, 790),
        ("J_RX2 3pin：接接收机油门通道，提供 V_BEC/GND 给接收机并取油门 PWM；J_RX2 pin1 -> J_ESC pin1 直通", 80, 170),
        ("J_RX_SIG 1x4：仅信号，1=CH1 转向（直通 J_SERVO pin1）、2=AUX1、3=AUX2、4=AUX3", 80, 145),
        ("每路输入：1k 串联 + 10nF 对地 + 100k 下拉，经 CD74HC4050M 转 3.3V 进 GPIO", 80, 120),
    ],
    "OUTPUT": [
        ("MOSFET 输出（74HC14 反相预驱 + AO3400A 低边开关）", 40, 810),
        ("J_OUT 2pin：1=V_LED(+)，2=OUT_x(-，MOSFET 低边)；仅接 2 线 LED 灯组，不装续流二极管", 40, 785),
        ("GPIO 高/高阻 -> 74HC14 输出低 -> MOSFET 关；GPIO 拉低 -> 输出高 -> MOSFET 导通", 40, 70),
        ("AO3400A SOT-23：1=G 2=S(GND) 3=D(OUT_x)；单路 1~2A，3.3V 栅极驱动", 40, 45),
    ],
}

JS_TEMPLATE = r"""
const P = __DATA__;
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
"""


def main():
    out_dir = os.path.dirname(os.path.abspath(__file__))
    for page, comps in PAGES.items():
        data = {
            "page": page,
            "projectId": PROJECT_ID,
            "schematicName": SCH_NAME,
            "libraryUuid": SYS_LIB,
            "components": comps,
            "texts": TEXT_NOTES.get(page, []),
        }
        js = JS_TEMPLATE.replace("__DATA__", json.dumps(data, ensure_ascii=False))
        path = os.path.join(out_dir, f"02_page_{page.lower()}.js")
        with open(path, "w", encoding="utf-8") as f:
            f.write(js)
        print(path, len(comps), "components")


if __name__ == "__main__":
    main()
