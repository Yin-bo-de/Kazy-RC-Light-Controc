const out = {};
try { out.cur = await eda.dmt_Project.getCurrentProjectInfo(); } catch (e) { out.curErr = String(e && e.message || e); }
try { out.tab = await eda.dmt_EditorControl.openDocument('56f90350801ebd74'); } catch (e) { out.openErr = String(e && e.message || e); }
try { out.ready = await eda.dmt_EditorControl.waitForDocumentReady('56f90350801ebd74', 15000); } catch (e) { out.readyErr = String(e && e.message || e); }
try { out.r = await eda.dmt_Schematic.modifySchematicPageName('56f90350801ebd74', 'POWER'); } catch (e) { out.rErr = String(e && e.message || e); }
out.ready2 = await eda.dmt_Project.waitForReady();
const pages = await eda.dmt_Schematic.getAllSchematicPagesInfo();
out.pages = (pages||[]).map(p=>({uuid:p.uuid,name:p.name,parent:p.parentSchematicUuid}));
return out;
