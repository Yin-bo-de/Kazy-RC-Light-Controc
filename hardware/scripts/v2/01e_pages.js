const out = {};
const pages0 = await eda.dmt_Schematic.getAllSchematicPagesInfo();
out.pages0 = (pages0||[]).map(p=>({uuid:p.uuid,name:p.name,parent:p.parentSchematicUuid,keys:Object.keys(p)}));
const want = ['POWER','MCU','INPUT','OUTPUT'];
out.tries = [];
for (let i=0;i<pages0.length;i++) {
  const p = pages0[i];
  if (p.parentSchematicUuid !== '0badf0be59477d28') continue;
  const r = await eda.dmt_Schematic.modifySchematicPageName(p.uuid, want[i] || ('P'+i));
  out.tries.push({ uuid: p.uuid, from: p.name, to: want[i], r });
}
await eda.dmt_Project.waitForReady(undefined, 5000);
const pages1 = await eda.dmt_Schematic.getAllSchematicPagesInfo();
out.pages1 = (pages1||[]).map(p=>({uuid:p.uuid,name:p.name,parent:p.parentSchematicUuid}));
return out;
