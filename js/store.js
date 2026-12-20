// Storage: one PouchDB database in the browser, one document per record (spec: Data, rule 27).
// Sync to a CouchDB server can be switched on later with Store.sync(url).
(function (root) {
  'use strict';
  const NAME = 'dye-calculator';
  const KINDS = ['recipe', 'colourway', 'run', 'pass', 'split', 'stock', 'settings', 'photo'];
  let db = null, listeners = new Set(), syncer = null;

  async function open() {
    db = new PouchDB(NAME);
    try { if (navigator.storage && navigator.storage.persist) await navigator.storage.persist(); } catch (e) { /* not offered */ }
    db.changes({ since: 'now', live: true, include_docs: true })
      .on('change', ch => listeners.forEach(f => f(ch)));
    return db;
  }
  const onChange = f => { listeners.add(f); return () => listeners.delete(f); };

  async function all(type) {
    const res = await db.allDocs({ include_docs: true, startkey: type ? type + ':' : '', endkey: type ? type + ':\ufff0' : '\ufff0' });
    return res.rows.map(r => r.doc).filter(d => d && !d._id.startsWith('_design'));
  }
  async function get(id) { try { return await db.get(id); } catch (e) { if (e.status === 404) return null; throw e; } }
  // put without losing a newer revision: read the current _rev first
  async function put(doc) {
    const cur = await get(doc._id);
    const next = { ...doc, _rev: cur ? cur._rev : undefined, updated: new Date().toISOString() };
    if (!next._rev) delete next._rev;
    const r = await db.put(next);
    return { ...next, _rev: r.rev };
  }
  async function remove(id) { const cur = await get(id); if (cur) await db.remove(cur); }
  const newId = type => type + ':' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

  // ---- export / import (plain JSON, no lock-in) ----
  async function exportAll() {
    const docs = (await all()).map(({ _rev, ...d }) => d);
    return JSON.stringify({ app: 'dye-calculator-2', format: 1, exported: new Date().toISOString(), docs }, null, 1);
  }
  // accepts this app's export or the old app's export; returns a summary
  async function importText(text, builtinRecipes) {
    let data;
    try { data = JSON.parse(text); } catch (e) { throw new Error('This file is not JSON.'); }
    let docs = [], warnings = [];
    if (data && data.app === 'dye-calculator-2' && Array.isArray(data.docs)) {
      docs = data.docs.filter(d => d && typeof d._id === 'string' && KINDS.includes(String(d.type)));
    } else if (data && data.app === 'dye-calculator') {
      const r = DC.importOld(data, builtinRecipes);
      docs = [...r.recipes, ...r.colourways, ...r.passes, ...r.runs, ...r.stock];
      if (r.settings) docs.push(r.settings);
      warnings = r.warnings;
    } else throw new Error('This file is not a dye calculator export.');
    const counts = {};
    for (const d of docs) {
      if (d.type === 'settings') { const cur = (await get('settings')) || { _id: 'settings', type: 'settings' }; await put({ ...cur, ...d }); }
      else await put(d);
      counts[d.type] = (counts[d.type] || 0) + 1;
    }
    return { counts, warnings };
  }

  function sync(url) {
    if (syncer) { syncer.cancel(); syncer = null; }
    if (!url) return null;
    syncer = db.sync(new PouchDB(url), { live: true, retry: true });
    return syncer;
  }

  root.Store = { open, onChange, all, get, put, remove, newId, exportAll, importText, sync, get db() { return db; } };
})(window);
