// v3 顶层丝印：关键引脚中文标注（layer 3）
// 说明：
// - 所有新增字符串统一用黑体（default 字体不支持中文，会被自动换成黑体）；
// - 不改器件、走线、铺铜、网络；仅新增丝印字符串 + 调整 C5 / J_LED_PWR 位号位置；
// - 坐标单位 mil，对齐方式 LEFT_BOTTOM(3)，字体尺寸 20~30mil，线宽 4~5mil。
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

// 2) 调整两个位号：
// - C5：原位置压在 TP3 焊盘/外框上，改到 C5 右侧竖排（字号 30，避开 2 脚焊盘）；
// - J_LED_PWR：原位置占住端子正上方，移到端子右侧空白区，把上方让给 + 5-12V - 标注。
const designatorMoves = [
  ['C5', { x: 1964.2, y: 132.25, rotation: 90, fontSize: 30, lineWidth: 5 }],
  ['J_LED_PWR', { x: 594, y: 357 }]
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
  // 板名 / 版本（底部中间空白区）
  ['攀爬车灯控板V3', 600, 305.4, 28, 4, 0, '板名'],

  // 左边缘 J_OUT1~8 通道名（竖排单字）+ 每路正负极
  ['刹', 11.72, 434.4, 28, 4, 0, 'J_OUT1 刹车灯'],
  ['车', 11.72, 404.4, 28, 4, 0, ''],
  ['灯', 11.72, 374.4, 28, 4, 0, ''],
  ['倒', 11.72, 594.4, 28, 4, 0, 'J_OUT2 倒车灯'],
  ['车', 11.72, 564.4, 28, 4, 0, ''],
  ['灯', 11.72, 534.4, 28, 4, 0, ''],
  ['左', 11.72, 754.4, 28, 4, 0, 'J_OUT3 左转向'],
  ['转', 11.72, 724.4, 28, 4, 0, ''],
  ['向', 11.72, 694.4, 28, 4, 0, ''],
  ['右', 11.72, 914.4, 28, 4, 0, 'J_OUT4 右转向'],
  ['转', 11.72, 884.4, 28, 4, 0, ''],
  ['向', 11.72, 854.4, 28, 4, 0, ''],
  ['大', 11.72, 1059.4, 28, 4, 0, 'J_OUT5 大灯'],
  ['灯', 11.72, 1029.4, 28, 4, 0, ''],
  ['DIY1', 42.6, 1198.42, 26, 4, 90, 'J_OUT6 DIY1（竖排）'],
  ['DIY2', 42.6, 1358.42, 26, 4, 90, 'J_OUT7 DIY2（竖排）'],
  ['DIY3', 42.6, 1518.42, 26, 4, 90, 'J_OUT8 DIY3（竖排）'],

  // 每路 J_OUT 的极性：左 +（pin1 V_LED）、右 -（pin2 OUT_x）
  ['+', 47.75, 408.95, 24, 4, 0, 'J_OUT1 pin1 +'],
  ['-', 273.75, 409.6, 24, 4, 0, 'J_OUT1 pin2 -'],
  ['+', 47.75, 568.95, 24, 4, 0, 'J_OUT2 pin1 +'],
  ['-', 273.75, 569.6, 24, 4, 0, 'J_OUT2 pin2 -'],
  ['+', 47.75, 728.95, 24, 4, 0, 'J_OUT3 pin1 +'],
  ['-', 273.75, 729.6, 24, 4, 0, 'J_OUT3 pin2 -'],
  ['+', 47.75, 888.95, 24, 4, 0, 'J_OUT4 pin1 +'],
  ['-', 273.75, 889.6, 24, 4, 0, 'J_OUT4 pin2 -'],
  ['+', 47.75, 1048.95, 24, 4, 0, 'J_OUT5 pin1 +'],
  ['-', 273.75, 1049.6, 24, 4, 0, 'J_OUT5 pin2 -'],
  ['+', 47.75, 1208.95, 24, 4, 0, 'J_OUT6 pin1 +'],
  ['-', 273.75, 1209.6, 24, 4, 0, 'J_OUT6 pin2 -'],
  ['+', 47.75, 1368.95, 24, 4, 0, 'J_OUT7 pin1 +'],
  ['-', 273.75, 1369.6, 24, 4, 0, 'J_OUT7 pin2 -'],
  ['+', 47.75, 1528.95, 24, 4, 0, 'J_OUT8 pin1 +'],
  ['-', 273.75, 1529.6, 24, 4, 0, 'J_OUT8 pin2 -'],

  // J_LED_PWR：端子上方一行 + 5-12V -（pin1 在左、pin2 在右）
  ['+', 323.75, 331.95, 24, 4, 0, 'J_LED_PWR 正极（pin1）'],
  ['5-12V', 350.67, 330.37, 24, 4, 0, 'J_LED_PWR 外部电源 5-12V'],
  ['-', 424.75, 332.6, 24, 4, 0, 'J_LED_PWR 负极（pin2）'],

  // JP_LED_SEL 三脚：BEC / 灯电源 / 外接（紧邻位号）+ 跳线说明
  ['BEC', 611.1, 186.15, 28, 4, 0, 'JP_LED_SEL pin1'],
  ['灯电源', 698.2, 186.15, 28, 4, 0, 'JP_LED_SEL pin2'],
  ['外接', 812, 186.15, 28, 4, 0, 'JP_LED_SEL pin3'],
  ['短接1-2=BEC 2-3=外接', 605, 272.3, 24, 4, 0, 'JP_LED_SEL 跳线说明'],

  // 测试点：TP1 5V / TP2 3V3 / TP3 地线
  ['5V', 1760.7, 582.7, 24, 4, 0, 'TP1 5V'],
  ['3V3', 1753.3, 505.2, 24, 4, 0, 'TP2 3V3'],
  ['地', 1547.76, 336.2, 24, 4, 0, 'TP3 地线'],
  ['线', 1547.76, 310.2, 24, 4, 0, ''],

  // J_ESC：1 油门 / 2 电源 / 3 地线
  ['1油门', 1760.6, 1690.4, 28, 4, 0, 'J_ESC pin1 油门直通'],
  ['2电源', 1761.1, 1590.4, 28, 4, 0, 'J_ESC pin2 BEC'],
  ['3地线', 1759.6, 1512.4, 28, 4, 0, 'J_ESC pin3 GND'],

  // J_SERVO：1 转向 / 2 电源 / 3 地线
  ['1转向', 1759.6, 1010.4, 28, 4, 0, 'J_SERVO pin1 转向直通'],
  ['2电源', 1761.1, 910.4, 28, 4, 0, 'J_SERVO pin2 BEC'],
  ['3地线', 1759.6, 810.4, 28, 4, 0, 'J_SERVO pin3 GND'],

  // J_RX_SIG：1 转向 / 2 大灯 / 3 双闪 / 4 DIY
  ['1转向', 1762.2, 616.8, 26, 4, 0, 'J_RX_SIG pin1 CH1 转向'],
  ['2大灯', 1762.2, 539.8, 26, 4, 0, 'J_RX_SIG pin2 AUX1 大灯模式'],
  ['3双闪', 1762.2, 471.8, 26, 4, 0, 'J_RX_SIG pin3 AUX2 双闪'],
  ['4DIY', 1768.7, 288.8, 26, 4, 0, 'J_RX_SIG pin4 AUX3 DIY'],

  // J_RX2：左侧被 C2~C4 挡住，在两条空隙分两行放编号图例
  ['1油门', 1728.0, 1353.9, 23, 4, 0, 'J_RX2 pin1 油门'],
  ['2电源 3地线', 1702.0, 1193.9, 23, 4, 0, 'J_RX2 pin2/3 电源/地线'],

  // 电解电容正极 +
  ['+', 87.75, 1928.95, 24, 4, 0, 'C1 正极（pin1）'],
  ['+', 1567.75, 134.95, 24, 4, 0, 'C5 正极（pin1）']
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
