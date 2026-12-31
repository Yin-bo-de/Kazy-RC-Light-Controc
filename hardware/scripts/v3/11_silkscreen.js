// v3 顶层丝印：关键引脚中文标注（layer 3）— 50×56mm 板上 LM2596T 版
// 说明：
// - 所有新增字符串统一用黑体（default 字体不支持中文，会被自动换成黑体）；
// - 不改器件、走线、铺铜、网络；仅新增丝印字符串 + 调整少量位号位置；
// - 布局：J_OUT1~8 左侧竖排通道名/极性，右侧排针标注，TP1~3 标注在测试点左侧，
//   板名移到 U3 上方空白区，供电说明放在 F2 上方；
// - 坐标单位 mil，对齐方式 LEFT_BOTTOM(3)，字体尺寸 20~30mil，线宽 3~5mil。
const pcbUuid = '3bbd9d6805364a0a';
await eda.dmt_EditorControl.openDocument(pcbUuid);
await eda.dmt_EditorControl.waitForDocumentReady(pcbUuid, 30000);

const out = { deleted: [], created: [], errors: [] };

// 1) 清掉旧的自绘丝印字符串（保证脚本可重复执行）
try {
  const old = await eda.pcb_PrimitiveString.getAll();
  for (const s of old) {
    await eda.pcb_PrimitiveString.delete([s.getState_PrimitiveId()]);
    out.deleted.push({ id: s.getState_PrimitiveId(), text: s.getState_Text() });
  }
} catch (e) { out.errors.push('delete strings: ' + String(e && e.message || e)); }

// 2) 调整位号：紧凑布局后，部分默认位号出板/压焊盘，移到附近空白处并适当缩小
const designatorMoves = [
  // [位号, {x,y,rotation,fontSize,lineWidth}]
  ['C5',  { x: 1404, y: 306, rotation: 0, fontSize: 30, lineWidth: 5 }],
  ['C2',  { x: 1835, y: 1178, rotation: 90, fontSize: 20, lineWidth: 2 }],
  ['C3',  { x: 1835, y: 1050, rotation: 90, fontSize: 20, lineWidth: 2 }],
  ['C4',  { x: 1835, y: 950, rotation: 90, fontSize: 20, lineWidth: 2 }],
  ['D10', { x: 20.76, y: 1704.5, rotation: 0, fontSize: 26, lineWidth: 3 }],
  ['F1',  { x: 918, y: 1640, rotation: 90, fontSize: 24, lineWidth: 3 }],
  ['F2',  { x: 202, y: 268, rotation: 0, fontSize: 30, lineWidth: 4 }],
  ['R6',  { x: 445.66, y: 1704, rotation: 0, fontSize: 26, lineWidth: 3 }],
  ['R7',  { x: 445.66, y: 1618, rotation: 0, fontSize: 24, lineWidth: 3 }],
  ['R9',  { x: 537.1, y: 257.5, rotation: 0, fontSize: 24, lineWidth: 3 }],
  ['R35', { x: 1612.66, y: 1704, rotation: 0, fontSize: 26, lineWidth: 3 }],
  ['D12', { x: 302, y: 1688, rotation: 0, fontSize: 26, lineWidth: 3 }],
  ['D11', { x: 589, y: 176, rotation: 0, fontSize: 18, lineWidth: 2 }],
  ['C9',  { x: 1772, y: 1531, rotation: 0, fontSize: 20, lineWidth: 2 }],
  ['Q9',  { x: 1839, y: 1410, rotation: 90, fontSize: 24, lineWidth: 3 }],
  ['U3',  { x: 760, y: 1180, rotation: 0, fontSize: 30, lineWidth: 4 }],
  ['U4',  { x: 918, y: 1578, rotation: 90, fontSize: 20, lineWidth: 2 }],
  ['U5',  { x: 535, y: 1865, rotation: 0, fontSize: 30, lineWidth: 4 }],
  ['L1',  { x: 1195, y: 1715, rotation: 0, fontSize: 26, lineWidth: 3 }],
  ['D13', { x: 858, y: 1720, rotation: 0, fontSize: 24, lineWidth: 3 }],
  ['C15', { x: 60, y: 1765, rotation: 0, fontSize: 24, lineWidth: 3 }],
  ['C16', { x: 270, y: 2170, rotation: 0, fontSize: 24, lineWidth: 3 }],
  ['C17', { x: 1595, y: 1848, rotation: 0, fontSize: 24, lineWidth: 3 }],
  ['TP2', { x: 1583, y: 316, rotation: 0, fontSize: 45, lineWidth: 6 }]
];
out.designators = [];
try {
  const attrs = await eda.pcb_PrimitiveAttribute.getAll();
  for (const [des, prop] of designatorMoves) {
    const a = attrs.find(t => t.getState_Key() === 'Designator' && t.getState_Value() === des);
    if (!a) { out.errors.push(des + ' designator attribute not found'); continue; }
    const before = {
      x: a.getState_X(), y: a.getState_Y(), fontSize: a.getState_FontSize(),
      lineWidth: a.getState_LineWidth(), rotation: a.getState_Rotation()
    };
    await eda.pcb_PrimitiveAttribute.modify(a.getState_PrimitiveId(), prop);
    const after = await eda.pcb_PrimitiveAttribute.get(a.getState_PrimitiveId());
    out.designators.push({
      des, id: a.getState_PrimitiveId(), before,
      after: {
        x: after.getState_X(), y: after.getState_Y(), fontSize: after.getState_FontSize(),
        lineWidth: after.getState_LineWidth(), rotation: after.getState_Rotation()
      }
    });
  }
} catch (e) { out.errors.push('designators: ' + String(e && e.message || e)); }

// 3) 新增丝印字符串
// [text, x, y, fontSize, lineWidth, rotation, note]
const labels = [
  // 板名（U3 上方空白区）
  ['攀爬车灯控板V3', 646, 1660, 26, 4, 0, '板名'],
  // 供电说明（F2 上方、J_OUT1 下方空隙）
  ['灯电源取电调BEC', 250, 270, 18, 3, 0, '灯电源取电调BEC（J_ESC pin2 供电）'],

  // 左边缘 J_OUT1~8 通道名（竖排单字）+ 每路正负极
  ['刹', 11.72, 360.4, 28, 4, 0, 'J_OUT1 刹车灯'],
  ['车', 11.72, 330.4, 28, 4, 0, ''],
  ['灯', 11.72, 300.4, 28, 4, 0, ''],
  ['倒', 11.72, 520.4, 28, 4, 0, 'J_OUT2 倒车灯'],
  ['车', 11.72, 490.4, 28, 4, 0, ''],
  ['灯', 11.72, 460.4, 28, 4, 0, ''],
  ['左', 11.72, 680.4, 28, 4, 0, 'J_OUT3 左转向'],
  ['转', 11.72, 650.4, 28, 4, 0, ''],
  ['向', 11.72, 620.4, 28, 4, 0, ''],
  ['右', 11.72, 840.4, 28, 4, 0, 'J_OUT4 右转向'],
  ['转', 11.72, 810.4, 28, 4, 0, ''],
  ['向', 11.72, 780.4, 28, 4, 0, ''],
  ['大', 11.72, 1000.4, 28, 4, 0, 'J_OUT5 大灯'],
  ['灯', 11.72, 970.4, 28, 4, 0, ''],
  ['DIY1', 42.6, 1124.42, 26, 4, 90, 'J_OUT6 DIY1（竖排）'],
  ['DIY2', 42.6, 1284.42, 26, 4, 90, 'J_OUT7 DIY2（竖排）'],
  ['DIY3', 42.6, 1444.42, 26, 4, 90, 'J_OUT8 DIY3（竖排）'],

  // 每路 J_OUT 的极性：左 +（pin1 V_LED）、右 -（pin2 OUT_x）
  ['+', 47.75, 334.95, 24, 4, 0, 'J_OUT1 pin1 +'],
  ['-', 273.75, 335.6, 24, 4, 0, 'J_OUT1 pin2 -'],
  ['+', 47.75, 494.95, 24, 4, 0, 'J_OUT2 pin1 +'],
  ['-', 273.75, 495.6, 24, 4, 0, 'J_OUT2 pin2 -'],
  ['+', 47.75, 654.95, 24, 4, 0, 'J_OUT3 pin1 +'],
  ['-', 273.75, 655.6, 24, 4, 0, 'J_OUT3 pin2 -'],
  ['+', 47.75, 814.95, 24, 4, 0, 'J_OUT4 pin1 +'],
  ['-', 273.75, 815.6, 24, 4, 0, 'J_OUT4 pin2 -'],
  ['+', 47.75, 974.95, 24, 4, 0, 'J_OUT5 pin1 +'],
  ['-', 273.75, 975.6, 24, 4, 0, 'J_OUT5 pin2 -'],
  ['+', 47.75, 1134.95, 24, 4, 0, 'J_OUT6 pin1 +'],
  ['-', 273.75, 1135.6, 24, 4, 0, 'J_OUT6 pin2 -'],
  ['+', 47.75, 1294.95, 24, 4, 0, 'J_OUT7 pin1 +'],
  ['-', 273.75, 1295.6, 24, 4, 0, 'J_OUT7 pin2 -'],
  ['+', 47.75, 1454.95, 24, 4, 0, 'J_OUT8 pin1 +'],
  ['-', 273.75, 1455.6, 24, 4, 0, 'J_OUT8 pin2 -'],

  // 测试点：TP1 5V / TP2 3V3 / TP3 地线（放在测试点左侧，避开右侧排针标注）
  ['5V', 1532, 381, 24, 4, 0, 'TP1 5V'],
  ['3V3', 1500, 241, 24, 4, 0, 'TP2 3V3'],
  ['地线', 1532, 101, 24, 4, 0, 'TP3 地线'],

  // J_ESC：1 油门 / 2 电源 / 3 地线（竖排在排针与 Q9 之间）
  ['1油门', 1843, 1450.9, 20, 4, 90, 'J_ESC pin1 油门直通'],
  ['2电源', 1843, 1350.9, 20, 4, 90, 'J_ESC pin2 BEC'],
  ['3地线', 1843, 1250.9, 20, 4, 90, 'J_ESC pin3 GND'],

  // J_RX2：1 油门 / 2 电源 / 3 地线（竖排在排针与 C2~C4 之间）
  ['1油门', 1842, 1084.1, 20, 4, 90, 'J_RX2 pin1 油门'],
  ['2电源', 1854, 992.1, 20, 4, 90, 'J_RX2 pin2 电源'],
  ['3地线', 1842, 892.1, 20, 4, 90, 'J_RX2 pin3 地线'],

  // J_SERVO：1 转向 / 2 电源 / 3 地线（横排在 D1 与排针之间）
  ['1转向', 1700, 747.8, 26, 4, 0, 'J_SERVO pin1 转向直通'],
  ['2电源', 1712, 647.8, 26, 4, 0, 'J_SERVO pin2 BEC'],
  ['3地线', 1700, 547.8, 26, 4, 0, 'J_SERVO pin3 GND'],

  // J_RX_SIG：1 转向 / 2 大灯 / 3 双闪 / 4 DIY（横排在 TP 与排针之间）
  ['1转向', 1762, 375.75, 26, 4, 0, 'J_RX_SIG pin1 CH1 转向'],
  ['2大灯', 1762, 275.75, 26, 4, 0, 'J_RX_SIG pin2 AUX1 大灯模式'],
  ['3双闪', 1762, 164.75, 26, 4, 0, 'J_RX_SIG pin3 AUX2 双闪'],
  ['4DIY', 1762, 75.75, 26, 4, 0, 'J_RX_SIG pin4 AUX3 DIY'],

  // 电解电容正极 +（放在电容上方、靠近 pin1）
  ['+', 932, 317, 24, 4, 0, 'C1 正极（pin1）'],
  ['+', 1291, 303, 24, 4, 0, 'C5 正极（pin1）'],
  ['+', 88, 2168, 24, 4, 0, 'C16 正极（pin1）'],
  ['+', 1650, 2168, 24, 4, 0, 'C17 正极（pin1）']
];

for (const [text, x, y, size, lw, rot, note] of labels) {
  try {
    const s = await eda.pcb_PrimitiveString.create(3, x, y, text, '黑体', size, lw, 3, rot, false, 0, false, false);
    out.created.push({
      id: s.getState_PrimitiveId(), text: s.getState_Text(), x: s.getState_X(), y: s.getState_Y(),
      size: s.getState_FontSize(), lw: s.getState_LineWidth(), rot: s.getState_Rotation(),
      font: s.getState_FontFamily(), note
    });
  } catch (e) {
    out.errors.push('create ' + text + ': ' + String(e && e.message || e));
  }
}

// 4) 保存
out.saved = await eda.pcb_Document.save();
out.count = out.created.length;
out.ok = out.errors.length === 0;
return out;
