const out = {};
out.ready0 = await eda.dmt_Project.waitForReady();
out.r1 = await eda.dmt_Schematic.modifySchematicPageName('56f90350801ebd74', 'power');
out.ready1 = await eda.dmt_Project.waitForReady();
const pages = await eda.dmt_Schematic.getAllSchematicPagesInfo();
out.pages = (pages||[]).map(p=>({uuid:p.uuid,name:p.name,parent:p.parentSchematicUuid}));
return out;
