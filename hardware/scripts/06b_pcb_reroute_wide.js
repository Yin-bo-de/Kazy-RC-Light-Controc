// 清除旧走线/覆铜，用极速引擎按宽度规则重新布线：
// 普通信号 10mil，电源 30mil，V_LED 60mil，输出 40mil，间距 8mil，过孔 0.3/0.6mm（12/24mil）
const pcbUuid = 'fcd7eca6b4cabf6a';
await eda.dmt_EditorControl.openDocument(pcbUuid);
await eda.dmt_EditorControl.waitForDocumentReady(pcbUuid, 30000);
const out = {};
try { out.cleared = await eda.pcb_Document.clearRouting('all'); } catch (e) { out.clearErr = String(e && e.message || e); }
try {
  const pours = await eda.pcb_PrimitivePour.getAll();
  out.deletedPours = [];
  for (const p of pours) {
    const r = await eda.pcb_PrimitivePour.delete(p.getState_PrimitiveId());
    out.deletedPours.push(r);
  }
} catch (e) { out.delPourErr = String(e && e.message || e); }
await eda.pcb_Document.save();

const engineConfig = {
  rules: { clearance: 8, padClearance: 8, edge: 10, holeToHole: 10, width: 10, via: { d: 24, h: 12 } },
  layers: [
    { id: 1, use: 'signal', dir: 'H', cost: 1.0 },
    { id: 2, use: 'signal', dir: 'V', cost: 1.1 },
  ],
  classes: [
    { name: 'V_LED_60', nets: ['V_LED'], width: 60, priority: 20 },
    { name: 'POWER_30', nets: ['V_BEC', 'V_BEC_RAW', 'V_BEC_LOGIC', '5V', '5V_U5', '3V3', 'V_LED_RAW', 'V_LED_EXT'], width: 30, priority: 18 },
    { name: 'OUTPUT_40', nets: ['OUT_*'], width: 40, priority: 16 },
    { name: 'SIGNAL_10', nets: ['*'], width: 10, priority: 1 },
  ],
  keepExisting: false,
};
try {
  const res = await eda.pcb_Document.autoRouting({
    optimization: 2, // ULTRA_FAST
    existingPrimitiveMode: 'remove',
    layers: [1, 2],
    ignoreNets: ['GND'],
    engineConfig,
  });
  out.route = res ? { success: res.success, total: res.totalNetsCount, successNets: res.successNetsCount, failed: res.failedNets, duration: res.duration } : res;
} catch (e) { out.routeErr = String(e && e.message || e); }
try { out.save = await eda.pcb_Document.save(); } catch (e) { out.saveErr = String(e && e.message || e); }
const lines = await eda.pcb_PrimitiveLine.getAll();
const vias = await eda.pcb_PrimitiveVia.getAll();
out.lineCount = (lines || []).length;
out.viaCount = (vias || []).length;
const widths = {};
for (const l of (lines || [])) { const k = (l.net || '') + '@' + l.lineWidth; widths[k] = (widths[k] || 0) + 1; }
out.widthSample = Object.entries(widths).slice(0, 30);
return out;
