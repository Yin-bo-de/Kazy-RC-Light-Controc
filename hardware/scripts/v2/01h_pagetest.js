const out = {};
try { out.info = await eda.dmt_Schematic.getSchematicInfo('0badf0be59477d28'); } catch (e) { out.infoErr = String(e && e.message || e); }
out.rAA = await eda.dmt_Schematic.modifySchematicPageName('56f90350801ebd74', 'AA');
out.rCN = await eda.dmt_Schematic.modifySchematicPageName('56f90350801ebd74', '电源');
out.ready = await eda.dmt_Project.waitForReady();
const pages = await eda.dmt_Schematic.getAllSchematicPagesInfo();
out.pages = (pages||[]).map(p=>({uuid:p.uuid,name:p.name}));
return out;
