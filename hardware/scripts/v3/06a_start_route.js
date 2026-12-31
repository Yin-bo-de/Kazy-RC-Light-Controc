// 启动 v3 自动布线（顶层/底层），GND 留给底层铺铜
const pcbUuid = '3bbd9d6805364a0a';
await eda.dmt_EditorControl.openDocument(pcbUuid);
await eda.dmt_EditorControl.waitForDocumentReady(pcbUuid, 30000);
const engineConfig = {
  rules: { clearance: 8, padClearance: 8, edge: 20, holeToHole: 10, width: 10, via: { d: 24, h: 12 } },
  layers: [
    { id: 1, use: 'signal', dir: 'H', cost: 1.0 },
    { id: 2, use: 'signal', dir: 'V', cost: 1.1 },
  ],
  classes: [
    { name: 'V_LED_60', nets: ['V_LED'], width: 60, priority: 20 },
    { name: 'BEC_60', nets: ['V_BEC', 'V_BEC_RAW'], width: 60, priority: 19 },
    { name: 'POWER_30', nets: ['V_BEC_LOGIC', '5V', '5V_U5', '3V3', 'U5_SW'], width: 30, priority: 18 },
    { name: 'OUTPUT_40', nets: ['OUT_*'], width: 40, priority: 16 },
    { name: 'SIGNAL_10', nets: ['*'], width: 10, priority: 1 },
  ],
  keepExisting: false,
};
const handle = await eda.pcb_Document.startAutoRouting({
  optimization: 2,
  existingPrimitiveMode: 'remove',
  layers: [1, 2],
  ignoreNets: ['GND'],
  engineConfig,
});
return handle;
