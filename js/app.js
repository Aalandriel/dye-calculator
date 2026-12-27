// Dye calculator: screens. Runs, Prepare, Recipes, Yarn and Settings.
(async function () {
  'use strict';

  // ---------- small helpers ----------
  const $ = s => document.querySelector(s);
  const main = $('#main');
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const num = v => { const n = parseFloat(String(v ?? '').replace(',', '.')); return isFinite(n) ? n : 0; };
  const fmt = (n, d = 1) => isFinite(n) ? String(+(+n).toFixed(d)) : '–';
  const fmtG = g => g >= 10 ? fmt(g, 1) : g >= 1 ? fmt(g, 2) : fmt(g, 3);
  const fmtMl = ml => ml >= 100 ? fmt(ml, 0) : ml >= 10 ? fmt(ml, 1) : fmt(ml, 2);
  const today = () => { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
  const niceDate = s => { if (!s) return ''; const d = new Date(s.length <= 10 ? s + 'T12:00' : s); return isNaN(d) ? s : d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: d.getFullYear() === new Date().getFullYear() ? undefined : 'numeric' }); };
  const tick = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';
  const ls = { get(k, d) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* private mode */ } } };
  function toast(msg) { const t = $('#toast'); t.textContent = msg; t.classList.add('on'); clearTimeout(toast.t); toast.t = setTimeout(() => t.classList.remove('on'), 2600); }

  // ---------- reference data and storage ----------
  let REF;
  try { REF = await (await fetch('data/ref.json')).json(); }
  catch (e) { main.innerHTML = '<p class="loading">The app could not load its dye list. Check your connection and reload.</p>'; return; }
  DC.setDyes(REF.dyes);
  const DYES = REF.dyes.filter(d => d.stock).sort((a, b) => DC.idx(a.no) - DC.idx(b.no));
  const dye = no => DC.BYNO[no] || { no, name: 'Dye ' + no, code: 'D' + no, hex: '#999' };
  const code = no => dye(no).code || 'D' + no;
  const YARN = Object.fromEntries(REF.yarns.map(y => [y[0], { code: y[0], name: y[1], m: +y[2] || 0, g: +y[3] || 0, comp: y[4], weight: y[5] }]));
  const yarnName = c => YARN[c] ? YARN[c].name : c;

  try { await Store.open(); }
  catch (e) { main.innerHTML = '<p class="loading">This browser does not let the app store data (private window?). Open it in a normal window.</p>'; return; }

  const D = { recipe: new Map(), colourway: new Map(), run: new Map(), pass: new Map(), stock: new Map(), settings: new Map(), split: new Map(), photo: new Map() };
  async function loadAll() {
    for (const k in D) D[k].clear();
    for (const doc of await Store.all()) if (D[doc.type]) D[doc.type].set(doc._id, doc);
  }
  await loadAll();
  const S = () => ({ ...DC.DEFAULTS, ...(D.settings.get('settings') || {}) });
  // DOS in the unit chosen in Settings. Everything stored stays in %.
  const dosUnit = () => DC.DOS_UNITS[S().dosUnit] ? S().dosUnit : DC.DEFAULTS.dosUnit;
  const dosSign = () => DC.DOS_UNITS[dosUnit()].sign;
  const dosNum = dos => DC.units(dos, dosUnit());
  const dosText = dos => dosNum(dos) + '\u00a0' + dosSign();
  const readDos = text => DC.fromUnits(num(text), dosUnit());
  const nameOf = dyes => DC.nameOf(dyes, dosUnit());
  const exampleName = () => nameOf({ '643': 0.1, '624': 0.2, '601': 0.4 });
  async function save(doc) { const d = await Store.put(doc); D[d.type]?.set(d._id, d); return d; }
  async function drop(id) { await Store.remove(id); for (const k in D) D[k].delete(id); }
  let pending = false;
  Store.onChange(ch => {
    const d = ch.doc; if (!d || !d.type) return;
    if (ch.deleted) { for (const k in D) D[k].delete(d._id); } else if (D[d.type]) D[d.type].set(d._id, d);
    if (!pending) { pending = true; setTimeout(() => { pending = false; if (!main.contains(document.activeElement) || document.activeElement === main) render(); else updateCounts(); }, 150); }
  });

  // ---------- recipes and colourways ----------
  const builtinRids = new Set(REF.recipes.map(DC.ridOf));
  function allRecipes() {
    const m = new Map();
    for (const d of REF.recipes) m.set(DC.ridOf(d), { rid: DC.ridOf(d), dyes: d, builtin: true });
    for (const r of D.recipe.values()) { const rid = DC.ridOf(r.dyes); if (rid && !m.has(rid)) m.set(rid, { rid, dyes: DC.clean(r.dyes), own: r }); else if (m.has(rid)) m.get(rid).own = r; }
    return m;
  }
  const recipeByName = (name, unit = dosUnit()) => {
    const d = DC.parseName(name, unit);
    return d && Object.keys(d).length ? d : null;
  };
  function allColourways() {
    const list = REF.colourways.map(c => ({ id: 'cw:builtin-' + c.name, name: c.name, slots: c.slots, builtin: true }));
    for (const c of D.colourway.values()) list.push({ id: c._id, name: c.name, slots: c.slots || [], own: c });
    return list;
  }
  const cwById = id => allColourways().find(c => c.id === id);
  const swatchOf = dyes => DC.mixColour(dyes);
  const cwSwatch = slots => { const s = (slots || []).filter(x => x && x.dyes); return s.length ? 'linear-gradient(' + s.map((x, i) => swatchOf(x.dyes) + ' ' + Math.round(i / s.length * 100) + '% ' + Math.round((i + 1) / s.length * 100) + '%').join(',') + ')' : '#eee'; };
  const bob = (bg, lg) => `<span class="bob${lg ? ' lg' : ''}" aria-hidden="true"><i style="--c:${esc(bg)}"></i></span>`;
  const dot = no => `<span class="chip-dot" style="background:${esc(dye(no).hex)}"></span>`;
  const nameWrap = n => esc(n).replace(/_/g, '_<wbr>');
  const dyeList = dyes => Object.entries(dyes).sort((a, b) => DC.idx(a[0]) - DC.idx(b[0])).map(([no, v]) => esc(dye(no).name) + ' · ' + dosText(v)).join(', ');
  const searchField = (id, label, hint, value) => `<label class="search"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 10.5a6.5 6.5 0 1 0 13 0a6.5 6.5 0 1 0-13 0M15.5 15.5L20 20"/></svg><input type="search" id="${id}" aria-label="${label}" placeholder="${esc(hint)}" value="${esc(value)}" autocomplete="off"></label>`;
  const nothing = (title, text, more = '') => `<section class="nothing"><h2>${title}</h2><p>${text}</p>${more}</section>`;

  // ---------- runs ----------
  const passesOf = run => (run.passes || []).map(id => D.pass.get(id)).filter(Boolean);
  function lineage(run, seen = new Set()) {
    if (!run || seen.has(run._id)) return [];
    seen.add(run._id);
    const parent = run.splitFrom && D.run.get(run.splitFrom.run);
    const before = parent ? lineage(parent, seen).map(p => ({ ...p, shared: true })) : [];
    return [...before, ...passesOf(run)];
  }
  const resultMix = run => DC.runMix(lineage(run));
  const isFinished = run => !!(run.finished || run.state === 'done');
  const groupOf = run => isFinished(run) ? 'done' : lineage(run).length ? 'open' : 'todo';
  function planTitle(p) {
    if (!p) return '';
    if (p.kind === 'colourway') return p.cw?.name ? 'Colourway ' + p.cw.name : 'Colourway';
    if (p.kind === 'gradient') return 'Gradient ' + code(p.gradient?.no) + ', ' + (p.gradient?.steps || []).length + ' steps';
    const base = nameOf(p.base || {}), tw = nameOf(p.tweak || {});
    const n = base && tw ? base + ' + ' + tw : base || tw || 'No dyes yet';
    return p.kind === 'powder' ? n + ', dry powder' : n;
  }
  function passTitle(p) {
    if (p.kind === 'colourway') return 'Colourway ' + (p.colourway?.name || '');
    const base = nameOf(p.base || {}), tw = nameOf(p.tweak || {});
    const n = base && tw ? base + ' + ' + tw : base || tw || '(no dyes)';
    return p.kind === 'powder' ? n + ', dry powder' : n;
  }
  function runTitle(run) {
    const ps = lineage(run);
    let t;
    if (ps.length) {
      const last = ps[ps.length - 1];
      if (ps.every(p => p.kind === 'colourway')) t = 'Colourway ' + (last.colourway?.name || '');
      else t = nameOf(resultMix(run)) || passTitle(last);
    } else t = planTitle(run.plan);
    if (run.splitFrom) t += ' · part ' + (run.splitFrom.part + 1);
    return t;
  }
  function runSwatch(run) {
    const ps = lineage(run);
    if (ps.length && ps.every(p => p.kind === 'colourway')) return cwSwatch(ps[ps.length - 1].colourway?.slots);
    if (ps.length) return swatchOf(resultMix(run));
    const p = run.plan;
    if (!p) return '#eee';
    if (p.kind === 'colourway') return cwSwatch(p.cw?.slots);
    if (p.kind === 'gradient') return p.gradient ? `linear-gradient(${swatchOf({ [p.gradient.no]: Math.max(...(p.gradient.steps || [0.1])) })},${swatchOf({ [p.gradient.no]: Math.min(...(p.gradient.steps || [0.1])) })})` : '#eee';
    return swatchOf(DC.add(p.base || {}, p.tweak || {}));
  }
  const yarnLine = run => [run.yarn ? yarnName(run.yarn) : run.yarnText || 'Yarn not set', run.weight ? fmt(run.weight, 1) + ' g' : '', run.source === 'brought' && run.owner ? 'for ' + run.owner : ''].filter(Boolean).join(' · ');
  function openReason(run) {
    const ps = lineage(run), last = ps[ps.length - 1];
    if (run.plan) return 'Next pass planned';
    if (last && !last.rinse) return 'Rinse result missing';
    if (last && !last.exhaust) return 'Exhaust not logged';
    if (run.splitFrom && !passesOf(run).length) return 'Waiting for its own pass';
    return '';
  }
  const children = run => [...D.run.values()].filter(r => r.splitFrom && r.splitFrom.run === run._id).sort((a, b) => a.splitFrom.part - b.splitFrom.part);

  // amounts for a plan: groups of rows, each group dyed on its own weight
  function planGroups(plan, weight) {
    const s = S(); if (!plan) return [];
    if (plan.kind === 'colourway') {
      const slots = plan.cw?.slots || [];
      return DC.colourwayShares(slots, weight, plan.split).map((x, i) => ({ title: 'Colour ' + (i + 1), name: nameOf(x.dyes), g: x.g, from: x.from, swatch: swatchOf(x.dyes), rows: DC.colourRows(x.dyes, x.g, s) }));
    }
    if (plan.kind === 'gradient') {
      const gd = plan.gradient || {}; const no = gd.no;
      return (gd.steps || []).filter(v => v > 0).map((dos, i) => ({ title: 'Step ' + (i + 1), name: nameOf({ [no]: dos }), g: gd.g || 0, swatch: swatchOf({ [no]: dos }), rows: DC.colourRows({ [no]: dos }, gd.g || 0, s) }));
    }
    const mix = DC.add(plan.base || {}, plan.tweak || {});
    return [{ title: null, g: weight, powder: plan.kind === 'powder', rows: DC.colourRows(mix, weight, s) }];
  }
  const strengthLabel = st => st === S().main ? fmt(st, 3) + ' % main stock' : fmt(st, 3) + ' % stock';
  function amountsTable(rows, powder) {
    if (!rows.length) return '<p class="empty">Add a dye to see amounts.</p>';
    return `<table class="amounts"><tbody>${rows.map(r => `<tr>
      <td><span class="dye">${dot(r.no)}${esc(code(r.no))}<small>${esc(dye(r.no).name)} · ${dosText(r.dos)}</small></span></td>
      ${powder ? `<td class="ml">${fmtG(r.g)} g<small>dry powder</small></td>` : `<td class="g">${fmtG(r.g)} g dye</td><td class="ml">${r.strength ? fmtMl(r.ml) + ' ml' : '–'}<small>${r.strength ? esc(strengthLabel(r.strength)) : 'no usable stock'}</small>${r.warn === 'under' ? '<span class="missing">under ' + fmt(S().minMl) + ' ml</span>' : r.warn === 'over' ? '<span class="missing">over ' + fmt(S().maxMl) + ' ml</span>' : ''}</td>`}
    </tr>`).join('')}</tbody></table>`;
  }
  function groupsHtml(groups) {
    return groups.map(g => `${g.title ? `<div class="slot-title">${bob(g.swatch)}<span>${esc(g.title)}: ${nameWrap(g.name)} <span class="muted small">on ${fmt(g.g, 1)} g${g.from === 'weighed' ? ' (weighed)' : ''}</span></span></div>` : ''}${amountsTable(g.rows, g.powder)}`).join('');
  }
  // dyes from a recipe that did not exhaust on earlier passes (rule 14)
  function exhaustWarnings(dyes) {
    const rid = DC.ridOf(dyes), out = [];
    for (const r of D.run.values()) for (const p of passesOf(r)) {
      if (p.kind === 'colourway' || !(p.exhaust === 'part' || p.exhaust === 'not')) continue;
      if (DC.ridOf(DC.passMix(p)) !== rid) continue;
      const sw = r.yarn && YARN[r.yarn] ? DC.superwash(YARN[r.yarn].comp) : '';
      out.push(`${p.exhaust === 'not' ? 'Did not exhaust' : 'Partly exhausted'} on ${esc(r.yarn ? yarnName(r.yarn) : r.yarnText || 'unknown yarn')}${sw ? ' (' + (sw === 'yes' ? 'superwash' : sw === 'part' ? 'part superwash' : 'not superwash') + ')' : ''}${p.left?.length ? ', left: ' + p.left.map(code).join(', ') : ''}${p.date ? ', ' + niceDate(p.date) : ''}`);
    }
    return out;
  }

  // ---------- routing ----------
  // #place or #place/id or #place/id/mode
  function route() {
    const [place = 'runs', id = '', mode = ''] = location.hash.slice(1).split('/').map(decodeURIComponent);
    return { place: ['runs', 'prepare', 'recipes', 'yarn', 'settings'].includes(place) ? place : 'runs', id, mode };
  }
  const go = (...parts) => { const h = '#' + parts.filter(x => x !== undefined && x !== '').map(encodeURIComponent).join('/'); if (location.hash === h) render(); else location.hash = h; };
  // On a phone the open item takes the place of the list. Closing it goes back to the same spot in the list.
  let listAt = { place: '', y: 0 };
  const showsList = () => !!$('.panes:not(.has-detail)');
  addEventListener('hashchange', () => {
    const before = showsList(); if (before) listAt = { place: $('.places [aria-current]')?.dataset.place, y: scrollY };
    F = null; PK = null; render();
    window.scrollTo(0, !before && showsList() && listAt.place === route().place ? listAt.y : 0);
  });

  function updateCounts() {
    const n = [...D.run.values()].filter(r => r.prepare && !isFinished(r)).length;
    const c = $('#prep-count'); c.hidden = !n; c.textContent = n;
  }
  function render() {
    const r = route();
    document.querySelectorAll('[data-place]').forEach(a => a.toggleAttribute('aria-current', a.dataset.place === r.place));
    $('.menu').toggleAttribute('aria-current', r.place === 'settings');
    updateCounts();
    ({ runs: viewRuns, prepare: viewPrepare, recipes: viewRecipes, yarn: viewYarn, settings: viewSettings })[r.place](r);
  }

  // ======================================================================
  // RUNS
  // ======================================================================
  let runQuery = '';
  function runRow(run, current) {
    const g = groupOf(run), why = g === 'open' ? openReason(run) : '';
    const tickable = g === 'todo' || (g === 'open' && run.plan);
    return `<div class="card-row${run.rejected ? ' rejected' : ''}" ${current ? 'aria-current="true"' : ''}>
      ${tickable ? `<button class="tick" data-act="prep-toggle" data-id="${esc(run._id)}" aria-pressed="${!!run.prepare}" aria-label="${run.prepare ? 'Take out of Prepare' : 'Send to Prepare'}">${tick}</button>` : ''}
      <a class="txt" href="#runs/${encodeURIComponent(run._id)}">${bob(runSwatch(run))}
      <span><span class="name">${nameWrap(runTitle(run))}</span><span class="meta">${esc(yarnLine(run))}</span>${why ? `<span class="why${/missing|not logged/.test(why) ? ' missing' : ''}">${esc(why)}</span>` : ''}</span></a>
      ${run.rejected ? '<span class="flag">rejected</span>' : g === 'done' && run.splitInto ? '<span class="flag">split</span>' : ''}
    </div>`;
  }
  function runList(currentId) {
    const q = runQuery.trim().toLowerCase();
    const runs = [...D.run.values()].filter(r => !q || (runTitle(r) + ' ' + yarnLine(r) + ' ' + (r.notes || '')).toLowerCase().includes(q))
      .sort((a, b) => String(b.created || '').localeCompare(String(a.created || '')) || (a.splitFrom?.part ?? 0) - (b.splitFrom?.part ?? 0));
    const G = [['todo', 'To dye'], ['open', 'Open'], ['done', 'Finished']];
    const nPrep = runs.filter(r => r.prepare && !isFinished(r)).length;
    return `<a class="btn new" href="#runs/new">+ Plan a run</a>
      ${searchField('run-q', 'Search runs', 'Search runs, yarn, notes', runQuery)}
      ${G.map(([k, l]) => { const rs = runs.filter(r => groupOf(r) === k); return `<div class="group-title"><span>${l}</span><span>${rs.length}</span></div>${rs.map(r => runRow(r, r._id === currentId)).join('') || `<p class="empty">${k === 'todo' ? 'Nothing planned.' : k === 'open' ? 'Nothing open.' : 'No finished runs yet.'}</p>`}`; }).join('')}
      ${nPrep ? `<div class="actions"><a class="btn primary" href="#prepare">Go to Prepare (${nPrep})</a></div>` : ''}`;
  }
  function viewRuns(r) {
    const run = D.run.get(r.id);
    let detail = '';
    if (r.id === 'new') detail = planForm(null);
    else if (run && r.mode === 'plan') detail = planForm(run);
    else if (run && r.mode === 'log') detail = logForm(run, null);
    else if (run && r.mode.startsWith('pass:')) detail = logForm(run, D.pass.get(r.mode));
    else if (run) detail = runDetail(run);
    else detail = runsHome();
    const has = !!(r.id && (run || r.id === 'new'));
    main.innerHTML = `<div class="page-head"><div><h1>Runs</h1></div>${backupNag()}</div>
      <div class="panes ${has ? 'has-detail' : ''}"><div class="list">${runList(r.id)}</div><div class="detail">${has ? '<a class="btn quiet back" href="#runs">← All runs</a>' : ''}${detail}</div></div>`;
    if (r.id === 'new' || r.mode === 'plan') wirePlanForm();
  }
  function runsHome() {
    if (!D.run.size) return nothing('Start here', 'Plan a run to get the dye and stock amounts for it. Coming from the old dye calculator? Export your data there and import it under Settings.',
      '<div class="actions"><a class="btn primary" href="#runs/new">+ Plan a run</a><a class="btn" href="#settings">Import my data</a></div>');
    return nothing('Pick a run', 'Open one from the list, or plan a new one. Tick runs to send them to Prepare, where the stock to mix for all of them is added up.');
  }
  function backupNag() {
    const last = ls.get('dc2-last-export', null);
    if (!D.run.size && !D.recipe.size) return '';
    const days = last ? (Date.now() - new Date(last)) / 864e5 : 999;
    return days > 14 ? `<p class="small warnline">${last ? 'Last backup ' + Math.floor(days) + ' days ago.' : 'No backup yet.'} <a href="#settings">Export your data</a></p>` : '';
  }

  function runDetail(run) {
    const g = groupOf(run), ps = lineage(run), parent = run.splitFrom && D.run.get(run.splitFrom.run), kids = children(run);
    const own = new Set(run.passes || []);
    const head = `<div class="head">${bob(runSwatch(run), true)}<div><h2 class="code">${nameWrap(runTitle(run))}</h2><p>${esc(yarnLine(run))}${run.skeins && run.source !== 'brought' ? ' · ' + run.skeins + ' skein' + (run.skeins > 1 ? 's' : '') + ' from stock' : ''}</p>
      <p class="small">${g === 'todo' ? 'To dye' : g === 'open' ? 'Open' + (openReason(run) ? ': ' + esc(openReason(run).toLowerCase()) : '') : run.splitInto ? 'Split into ' + run.splitInto + ' parts' : 'Finished'}${run.rejected ? ' · rejected' : ''}${run.prepare ? ' · in Prepare' : ''}</p></div></div>`;
    let planSec = '';
    if (run.plan) {
      const groups = planGroups(run.plan, run.weight);
      const warn = run.plan.kind !== 'colourway' && run.plan.kind !== 'gradient' ? exhaustWarnings(DC.add(run.plan.base || {}, run.plan.tweak || {})) : [];
      planSec = `<div class="section"><h3>${ps.length ? 'Next pass' : 'Plan'}: ${nameWrap(planTitle(run.plan))}</h3>
        ${warn.map(w => `<p class="warnline">${w}</p>`).join('')}
        ${groupsHtml(groups)}
        ${run.plan.kind === 'colourway' && run.plan.split?.sections?.length ? splitBlock(run.plan.split, run.plan.cw?.slots || [], run._id) : ''}
        <div class="actions">
          <button class="btn primary" data-act="prep-toggle" data-id="${esc(run._id)}">${run.prepare ? 'Take out of Prepare' : 'Send to Prepare'}</button>
          <a class="btn" href="#runs/${encodeURIComponent(run._id)}/log">Log this pass</a>
          <a class="btn" href="#runs/${encodeURIComponent(run._id)}/plan">Change plan</a>
          ${ps.length ? `<button class="btn quiet danger" data-act="drop-plan" data-id="${esc(run._id)}">Drop this plan</button>` : ''}
        </div></div>`;
    }
    const passSec = ps.length ? `<div class="section"><h3>Passes</h3>
      ${parent ? `<p class="lineage">Split from <a href="#runs/${encodeURIComponent(parent._id)}">${nameWrap(runTitle(parent))}</a> as part ${run.splitFrom.part + 1} of ${run.splitFrom.of}. The passes before the split are shared.</p>` : ''}
      ${ps.map((p, i) => passHtml(run, p, i, !own.has(p._id))).join('')}
      ${ps.length > 1 || (ps.length && ps[0].kind !== 'colourway' && (ps[0].tweak && Object.keys(ps[0].tweak).length)) ? `<p class="small">Colour as one pass: <b>${nameWrap(nameOf(resultMix(run)))}</b></p>` : ''}
    </div>` : '';
    const kidSec = kids.length ? `<div class="section"><h3>Split into ${kids.length} parts</h3>${kids.map(k => runRow(k, false)).join('')}</div>` : '';
    const acts = `<div class="section"><h3>Notes</h3><div class="field"><textarea id="run-notes" data-id="${esc(run._id)}" aria-label="Notes" placeholder="Who it was for, what you'd change next time">${esc(run.notes || '')}</textarea></div>
      <div class="actions">
        ${!run.plan && !isFinished(run) ? `<a class="btn" href="#runs/${encodeURIComponent(run._id)}/plan">+ Plan ${ps.length ? 'next pass' : 'a pass'}</a>` : ''}
        ${!run.plan && !isFinished(run) && ps.length ? `<a class="btn" href="#runs/${encodeURIComponent(run._id)}/log">+ Log a pass</a>` : ''}
        ${ps.length && !kids.length ? `<button class="btn" data-act="split-run" data-id="${esc(run._id)}">Split the yarn</button>` : ''}
        ${ps.length && !run.plan ? (isFinished(run) ? `<button class="btn" data-act="reopen" data-id="${esc(run._id)}">Reopen</button>` : `<button class="btn" data-act="finish" data-id="${esc(run._id)}">Mark finished</button>`) : ''}
        ${ps.length && Object.keys(resultMix(run)).length && !allRecipes().get(DC.ridOf(resultMix(run)))?.own && !builtinRids.has(DC.ridOf(resultMix(run))) ? `<button class="btn" data-act="save-result" data-id="${esc(run._id)}">Save colour as recipe</button>` : ''}
        ${ps.length && Object.keys(resultMix(run)).length ? `<a class="btn quiet" href="#recipes/${encodeURIComponent('r:' + DC.ridOf(resultMix(run)))}">Look up this colour</a>` : ''}
        <button class="btn quiet" data-act="reject" data-id="${esc(run._id)}">${run.rejected ? 'Not rejected' : 'Mark rejected'}</button>
        ${!kids.length ? `<button class="btn quiet danger" data-act="delete-run" data-id="${esc(run._id)}">Delete run</button>` : ''}
      </div></div>`;
    return `<article class="sheet">${head}${planSec}${passSec}${kidSec}${acts}</article>`;
  }
  const LABEL = {
    acid: { soak: 'acid in the soak', pot: 'acid in the pot', after: 'acid after the dye' },
    temp: { cold: 'cold start', luke: 'lukewarm', warm: 'warm' },
    app: { immersion: 'immersion', low: 'low water', dip: 'dip', pour: 'pour', pipette: 'pipette' },
    exhaust: { full: 'fully exhausted', part: 'partly exhausted', not: 'not exhausted' },
    rinse: { clear: 'rinse clear', slight: 'slight bleed', heavy: 'heavy bleed' }
  };
  function passHtml(run, p, i, shared) {
    const facts = [LABEL.acid[p.acid], p.temp ? LABEL.temp[p.temp] + (p.tempC ? ' ' + p.tempC + ' °C' : '') : '', LABEL.app[p.app], LABEL.exhaust[p.exhaust] + (p.left?.length ? ' (' + p.left.map(code).join(', ') + ' left' + (p.water ? ', water ' + p.water : '') + ')' : ''), LABEL.rinse[p.rinse]].filter(x => x && x !== 'undefined').map(esc).join(' · ');
    return `<div class="pass${shared ? ' shared' : ''}"><div class="top-line"><b>Pass ${i + 1}: ${nameWrap(passTitle(p))}</b><span class="muted small">${esc(niceDate(p.date))}${shared ? ' · before the split' : ''}</span></div>
      ${facts ? `<p class="facts">${facts}</p>` : ''}${p.notes ? `<p class="hand">${esc(p.notes)}</p>` : ''}
      ${!p.exhaust ? `<p class="missing">Exhausted?</p><div class="seg">${seg('q-exhaust', [['full', 'Fully'], ['part', 'Partly'], ['not', 'Not']], '', `data-pass="${esc(p._id)}"`)}</div>` : ''}
      ${!p.rinse ? `<p class="missing">Rinse result</p><div class="seg">${seg('q-rinse', [['clear', 'Clear'], ['slight', 'Slight bleed'], ['heavy', 'Heavy bleed']], '', `data-pass="${esc(p._id)}"`)}</div>` : ''}
      ${!shared ? `<a class="btn quiet" href="#runs/${encodeURIComponent(run._id)}/${encodeURIComponent(p._id)}">Edit pass</a>` : ''}</div>`;
  }
  const seg = (name, opts, cur, extra = '') => opts.map(([v, l]) => `<button type="button" data-seg="${name}" data-v="${esc(v)}" aria-pressed="${cur === v}" ${extra}>${esc(l)}</button>`).join('');

  // ---------- split skein block (rules 23–26) ----------
  function splitBlock(sp, slots, runId) {
    const ex = DC.splitExpected(sp);
    const total = ex.length || 1;
    const strip = sp.sections.map(s => `<i style="width:${(s.m / total * 100).toFixed(3)}%;background:${esc(swatchOf(slots[s.c]?.dyes || {}))}" title="Colour ${s.c + 1}: ${fmt(s.m, 1)} m"></i>`).join('');
    const seq = sp.sections.map(s => `${s.c + 1}: ${fmt(s.m, 1)}`).join(' · ');
    return `<div style="margin-top:14px"><p class="label">Skein split, ${fmt(ex.length, 0)} m in ${sp.sections.length} sections</p><div class="strip">${strip}</div>
      <details><summary class="small">Every section in order (colour: metres)</summary><p class="small muted">${esc(seq)}</p></details>
      <table class="split-table"><thead><tr><th>Colour</th><th class="n">Metres</th><th class="n">Expected</th><th class="n">Weighed</th><th class="n">Difference</th></tr></thead><tbody>
      ${slots.map((sl, i) => { const w = num(sp.weighed?.[i]); const d = w ? w - ex.grams[i] : 0; return `<tr><td><span class="check"><span class="chip-dot" style="background:${esc(swatchOf(sl.dyes))}"></span>${i + 1}</span></td><td class="n">${fmt(ex.metres[i], 1)} m</td><td class="n">${fmt(ex.grams[i], 1)} g</td>
        <td class="n">${runId ? `<input class="inp num" inputmode="decimal" data-weigh="${i}" data-id="${esc(runId)}" value="${w || ''}" aria-label="Weighed grams, colour ${i + 1}" placeholder="g">` : '–'}</td>
        <td class="n">${w ? (d >= 0 ? '+' : '') + fmt(d, 1) + ' g' : ''}</td></tr>`; }).join('')}
      </tbody></table>${runId ? '<p class="small muted">Once you enter weighed grams, the dye amounts use them.</p>' : ''}</div>`;
  }

  // ---------- plan form (new run, next pass, change plan) ----------
  let F = null; // form state
  function blankPlan(kind = 'mix') { return { kind, base: {}, tweak: {}, cw: null, gradient: { no: '624', steps: [0.8, 0.4, 0.2, 0.1, 0.05, 0.025], g: 20 }, split: null }; }
  function startForm(run) {
    const s = S(), pre = ls.get('dc2-prefill', null); ls.set('dc2-prefill', null);
    if (run) return { runId: run._id, isNew: false, hasPasses: lineage(run).length > 0, plan: JSON.parse(JSON.stringify(run.plan || blankPlan())), weight: run.weight || s.yarn, source: run.source || 'stock', yarn: run.yarn || '', yarnText: run.yarnText || '', owner: run.owner || '', skeins: run.skeins ?? 1, notes: run.notes || '' };
    const plan = blankPlan(pre?.kind || 'mix');
    if (pre?.base) plan.base = pre.base;
    if (pre?.cw) { plan.kind = 'colourway'; plan.cw = pre.cw; }
    return { runId: null, isNew: true, hasPasses: false, plan, weight: s.yarn, source: 'stock', yarn: ls.get('dc2-last-yarn', ''), yarnText: '', owner: '', skeins: 1, notes: '' };
  }
  const dyeOptions = cur => DYES.map(d => `<option value="${d.no}" ${d.no === cur ? 'selected' : ''}>${esc(d.code)} · ${esc(d.no)} ${esc(d.name)}</option>`).join('');
  function dyeRows(which, dyes) {
    const rows = Object.entries(dyes).sort((a, b) => DC.idx(a[0]) - DC.idx(b[0]));
    return rows.map(([no, v]) => `<div class="dyerow"><select class="inp" data-dye="${which}" data-old="${no}" aria-label="Dye">${dyeOptions(no)}</select><input class="inp" data-dos="${which}" data-no="${no}" inputmode="decimal" value="${dosNum(v)}" aria-label="DOS ${dosSign()} for ${esc(code(no))}"><button type="button" class="x" data-act="dye-del" data-which="${which}" data-no="${no}" aria-label="Remove ${esc(code(no))}">×</button></div>`).join('')
      + `<button type="button" class="btn quiet" data-act="dye-add" data-which="${which}">+ Add a dye</button>`;
  }
  function recipeDatalist() {
    return `<datalist id="recipe-names">${[...allRecipes().values()].map(r => `<option value="${esc(nameOf(r.dyes))}">`).join('')}</datalist>`;
  }
  const pickerFace = p => { const has = !!DC.ridOf(p.base); return `${bob(has ? swatchOf(p.base) : '#eee')}<span class="txt"><b>${has ? nameWrap(nameOf(p.base)) : 'Choose a recipe'}</b><span class="small muted">${has ? dyeList(DC.clean(p.base)) : 'or add dyes below'}</span></span>${chevron}`; };
  const chevron = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg>';
  const yarnFacts = y => [y.code, y.g ? y.g + ' g skein' : '', y.m ? y.m + ' m/100 g' : '', { yes: 'superwash', part: 'part superwash', no: 'not superwash' }[DC.superwash(y.comp)]].filter(Boolean).join(' · ');
  function yarnPicker(label) {
    const y = YARN[F.yarn], none = F.source === 'stock' ? ['Choose yarn', 'only yarn with skeins to dye'] : ['Not a CWC yarn', 'choose one, or describe it below'];
    return `<div class="picker"><p class="label" style="margin:0 0 4px">${label}</p><button type="button" class="btn" data-act="yarn-open" aria-haspopup="dialog" aria-expanded="false"><span class="txt"><b>${y ? esc(y.name) : none[0]}</b><span class="small muted">${y ? esc(yarnFacts(y)) : none[1]}</span></span>${chevron}</button></div>`;
  }
  function planForm(run) {
    if (!F || F.runId !== (run ? run._id : null)) F = startForm(run);
    const p = F.plan, s = S();
    const stockYarns = REF.yarns.map(y => y[0]).filter(c => DC.toDye(stockOf(c), retainOf(c)) > 0 || c === F.yarn);
    const kindSeg = seg('kind', [['mix', 'Recipe'], ['colourway', 'Colourway'], ['gradient', 'Gradient'], ['powder', 'Dry powder (speckle)']], p.kind);
    let what = '';
    if (p.kind === 'mix' || p.kind === 'powder') {
      what = `<div class="picker"><p class="label" style="margin:0 0 4px">Start from a recipe</p><button type="button" class="btn" data-act="pick-open" aria-haspopup="dialog" aria-expanded="false">${pickerFace(p)}</button></div>
        <p class="label">Base recipe, DOS ${dosSign()}</p>${dyeRows('base', p.base)}
        <p class="label" style="margin-top:12px">Tweak with other dyes, DOS ${dosSign()}</p>${dyeRows('tweak', p.tweak)}
        <p class="namepreview">${nameWrap(planTitle(p))}</p>`;
    } else if (p.kind === 'colourway') {
      const cws = allColourways();
      what = `<div class="field"><span>Colourway</span><select id="f-cw"><option value="">Choose a colourway</option>${cws.map(c => `<option value="${esc(c.id)}" ${p.cw?.id === c.id ? 'selected' : ''}>${esc(c.name)} (${c.slots.length} colours)</option>`).join('')}</select></div>
        ${p.cw ? splitEditor() : ''}`;
    } else {
      const gd = p.gradient;
      what = `<div class="inline"><label class="field"><span>Dye</span><select id="f-gno">${dyeOptions(gd.no)}</select></label><label class="field"><span>Yarn per step, g</span><input id="f-gg" inputmode="decimal" value="${gd.g}"></label></div>
        <label class="field"><span>Steps, DOS ${dosSign()} (comma separated)</span><input id="f-gsteps" value="${esc(gd.steps.map(dosNum).join(', '))}"></label>`;
    }
    const yarnSec = F.isNew ? `<h3>Yarn</h3><div class="seg">${seg('source', [['stock', 'From my stock'], ['brought', 'Brought to me']], F.source)}</div>
      ${F.source === 'stock' ? `${yarnPicker('Yarn')}
        <label class="field" style="max-width:180px"><span>Skeins from stock</span><input id="f-skeins" inputmode="numeric" value="${F.skeins}"></label>${stockYarns.length ? '' : '<p class="small muted">No yarn with skeins to dye. Add stock under Yarn, or choose Brought to me.</p>'}`
      : `<label class="field" style="max-width:320px"><span>Whose yarn</span><input id="f-owner" value="${esc(F.owner)}" placeholder="Name"></label>${yarnPicker('Yarn')}
        <label class="field"><span>Or describe the yarn</span><input id="f-ytext" value="${esc(F.yarnText)}" placeholder="e.g. her undyed sock yarn, 75/25"></label>`}` : '';
    const weightField = p.kind === 'gradient' ? '' : `<label class="field" style="max-width:180px"><span>Yarn weight, g</span><input id="f-weight" inputmode="decimal" value="${F.weight}"></label>`;
    return `<article class="sheet"><div class="head"><div><h2>${F.isNew ? 'Plan a run' : F.hasPasses ? 'Plan the next pass' : 'Change the plan'}</h2>${!F.isNew ? `<p>${nameWrap(runTitle(D.run.get(F.runId)))}</p>` : ''}</div></div>
      <form id="planform" class="section" autocomplete="off">
        <h3>What</h3><div class="seg">${kindSeg}</div>${what}
        ${weightField}
        ${yarnSec}
        ${F.isNew ? `<label class="field"><span>Notes</span><textarea id="f-notes" placeholder="Who it's for, the idea behind it">${esc(F.notes)}</textarea></label>` : ''}
      </form>
      <div class="section"><h3>Amounts</h3><div id="f-amounts">${planAmounts()}</div>
        <div class="actions"><button class="btn primary" data-act="plan-save" data-prep="1">Save and send to Prepare</button><button class="btn" data-act="plan-save">Save</button><a class="btn quiet" href="#runs${F.runId ? '/' + encodeURIComponent(F.runId) : ''}">Cancel</a></div></div></article>`;
  }
  function planAmounts() {
    const p = F.plan;
    const w = p.kind === 'gradient' ? 0 : num(F.weight);
    const groups = planGroups(p, w);
    const warn = (p.kind === 'mix' || p.kind === 'powder') ? exhaustWarnings(DC.add(p.base, p.tweak)) : [];
    const tot = p.kind === 'gradient' ? `<p class="small muted">${groups.length} steps × ${fmt(p.gradient.g, 1)} g = ${fmt(groups.length * p.gradient.g, 1)} g of yarn, ${fmtG(groups.reduce((a, g) => a + g.rows.reduce((b, r) => b + r.g, 0), 0))} g of dye in all.</p>` : '';
    return warn.map(x => `<p class="warnline">${x}</p>`).join('') + groupsHtml(groups) + tot;
  }
  function splitEditor() {
    const p = F.plan, sp = p.split, slots = p.cw.slots;
    const y = YARN[F.yarn];
    if (!sp) return `<div class="actions"><button type="button" class="btn" data-act="split-on">Split the skein into sections</button></div><p class="small muted">Without a split, each colour's share is its repeats.</p>`;
    return `<div class="inset"><h3>Skein split</h3><p class="small muted">${slots.length} colours, always in the same order.</p>
      <div class="seg">${seg('smode', [['equal', 'Equal lengths'], ['random', 'Random lengths']], sp.mode)}</div>
      <div class="inline">
        <label class="field"><span>Metres per 100 g</span><input id="s-m" inputmode="decimal" value="${sp.mPer100 || (y ? y.m : '')}" placeholder="${y ? '' : 'from the yarn label'}"></label>
        ${sp.mode === 'equal' ? `<label class="field"><span>Repeats</span><input id="s-rep" inputmode="numeric" value="${sp.repeats}"></label>` : `<label class="field"><span>Shortest, m</span><input id="s-min" inputmode="decimal" value="${sp.min}"></label><label class="field"><span>Longest, m</span><input id="s-max" inputmode="decimal" value="${sp.max}"></label>`}
      </div>
      ${sp.mode === 'random' ? `<label class="check"><input type="checkbox" id="s-bal" ${sp.balance ? 'checked' : ''}> Balance totals (each colour about the same length)</label><div class="actions"><button type="button" class="btn" data-act="split-draw">Draw again</button></div>` : ''}
      <div id="split-view">${sp.sections?.length ? splitBlock(sp, slots, null) : '<p class="small muted">Enter metres per 100 g to see the sections.</p>'}</div>
      <div class="actions"><button type="button" class="btn quiet danger" data-act="split-off">Remove the split</button></div></div>`;
  }
  function redrawSplit() {
    const sp = F.plan.split; if (!sp) return;
    sp.skeinG = num(F.weight); sp.colours = F.plan.cw.slots.length;
    sp.sections = sp.mPer100 > 0 && sp.skeinG > 0 ? DC.drawSplit(sp) : [];
    sp.weighed = sp.weighed || [];
  }
  function wirePlanForm() {
    const form = $('#planform'); if (!form) return;
    const refresh = (all) => { if (all) { const y = scrollY; viewRuns(route()); scrollTo(0, y); } else { $('#f-amounts').innerHTML = planAmounts(); const sv = $('#split-view'); if (sv && F.plan.split) sv.innerHTML = F.plan.split.sections?.length ? splitBlock(F.plan.split, F.plan.cw.slots, null) : ''; const np = form.querySelector('.namepreview'); if (np) np.innerHTML = nameWrap(planTitle(F.plan)); const pb = form.querySelector('[data-act="pick-open"]'); if (pb) pb.innerHTML = pickerFace(F.plan); } };
    form.addEventListener('input', e => {
      const t = e.target, p = F.plan;
      if (t.dataset.dos) { const v = readDos(t.value); p[t.dataset.dos][t.dataset.no] = v; refresh(); }
      else if (t.id === 'f-weight') { F.weight = t.value; if (p.split) redrawSplit(); refresh(); }
      else if (t.id === 'f-gg') { p.gradient.g = num(t.value); refresh(); }
      else if (t.id === 'f-gsteps') { p.gradient.steps = t.value.split(/[,;\s]+/).map(readDos).filter(x => x > 0); refresh(); }
      else if (t.id === 'f-skeins') F.skeins = Math.max(0, Math.round(num(t.value)));
      else if (t.id === 'f-ytext') F.yarnText = t.value;
      else if (t.id === 'f-owner') F.owner = t.value;
      else if (t.id === 'f-notes') F.notes = t.value;
      else if (t.id === 's-m') { p.split.mPer100 = num(t.value); redrawSplit(); refresh(); }
      else if (t.id === 's-rep') { p.split.repeats = Math.max(1, Math.round(num(t.value))); redrawSplit(); refresh(); }
      else if (t.id === 's-min') { p.split.min = num(t.value); redrawSplit(); refresh(); }
      else if (t.id === 's-max') { p.split.max = num(t.value); redrawSplit(); refresh(); }
    });
    form.addEventListener('change', e => {
      const t = e.target, p = F.plan;
      if (t.dataset.dye) { const which = t.dataset.dye, old = t.dataset.old, v = p[which][old]; delete p[which][old]; p[which][t.value] = (p[which][t.value] || 0) + v; refresh(true); }
      else if (t.id === 'f-cw') { const c = cwById(t.value); p.cw = c ? { id: c.id, name: c.name, slots: JSON.parse(JSON.stringify(c.slots)) } : null; p.split = null; refresh(true); }
      else if (t.id === 'f-gno') { p.gradient.no = t.value; refresh(); }

      else if (t.id === 's-bal') { p.split.balance = t.checked; redrawSplit(); refresh(); }
    });
  }

  // ---------- log a pass (new or edit) ----------
  function logForm(run, pass) {
    const p = pass || (() => { const pl = run.plan || {}; return { kind: pl.kind === 'gradient' ? 'mix' : pl.kind || 'mix', base: pl.base || {}, tweak: pl.tweak || {}, colourway: pl.kind === 'colourway' && pl.cw ? { name: pl.cw.name, slots: pl.cw.slots, split: pl.split || null } : null, date: today(), acid: '', temp: '', tempC: '', app: '', exhaust: '', left: [], water: '', rinse: '', notes: '' }; })();
    if (!F || F.passFor !== run._id) F = { passFor: run._id, p: JSON.parse(JSON.stringify(p)), editing: pass ? pass._id : null };
    const q = F.p, mix = q.kind === 'colourway' ? {} : DC.add(q.base || {}, q.tweak || {});
    const leftOpts = Object.keys(q.kind === 'colourway' ? (q.colourway?.slots || []).reduce((a, s) => DC.add(a, s.dyes), {}) : mix);
    return `<article class="sheet"><div class="head">${bob(q.kind === 'colourway' ? cwSwatch(q.colourway?.slots) : swatchOf(mix), true)}<div><h2>${pass ? 'Edit pass' : 'Log a pass'}</h2><p>${nameWrap(passTitle(q))} on ${esc(yarnLine(run))}</p></div></div>
      <form id="logform" class="section" autocomplete="off">
        ${q.kind !== 'colourway' && !run.plan && !pass ? `<p class="label">What went in the pot, DOS ${dosSign()}</p>${dyeRows('base', q.base)}<div class="seg" style="margin-top:8px">${seg('lkind', [['mix', 'Dissolved'], ['powder', 'Dry powder (speckle)']], q.kind)}</div>` : ''}
        <label class="field" style="max-width:200px"><span>Date</span><input type="date" id="l-date" value="${esc(q.date || today())}"></label>
        <p class="label">Acid</p><div class="seg">${seg('acid', [['soak', 'In the soak water'], ['pot', 'In the pot with the dye'], ['after', 'After adding dye']], q.acid)}</div>
        <p class="label">Temperature</p><div class="seg">${seg('temp', [['cold', 'Cold start'], ['luke', 'Lukewarm'], ['warm', 'Warm']], q.temp)}</div>
        ${q.temp === 'warm' ? `<label class="field" style="max-width:160px"><span>°C</span><input id="l-c" inputmode="numeric" value="${esc(q.tempC)}" placeholder="50–85"></label>` : ''}
        <p class="label">Application</p><div class="seg">${seg('app', [['immersion', 'Immersion'], ['low', 'Low water'], ['dip', 'Dip'], ['pour', 'Pour'], ['pipette', 'Pipette']], q.app)}</div>
        <p class="label">Exhausted</p><div class="seg">${seg('exhaust', [['full', 'Fully'], ['part', 'Partly'], ['not', 'Not']], q.exhaust)}</div>
        ${q.exhaust === 'part' || q.exhaust === 'not' ? `<p class="label">Dyes left in the water</p><div class="seg">${leftOpts.map(no => `<button type="button" data-left="${no}" aria-pressed="${(q.left || []).includes(no)}">${esc(code(no))}</button>`).join('')}</div>
          <label class="field"><span>Water colour</span><input id="l-water" value="${esc(q.water)}" placeholder="e.g. pale blue"></label>` : ''}
        <p class="label">Rinse <span class="muted" style="font-weight:400">(can be added later)</span></p><div class="seg">${seg('rinse', [['clear', 'Clear'], ['slight', 'Slight bleed'], ['heavy', 'Heavy bleed']], q.rinse)}</div>
        <label class="field"><span>Notes</span><textarea id="l-notes">${esc(q.notes)}</textarea></label>
      </form>
      <div class="section"><div class="actions" style="margin-top:0"><button class="btn primary" data-act="pass-save" data-id="${esc(run._id)}">${pass ? 'Save changes' : 'Save pass'}</button><a class="btn quiet" href="#runs/${encodeURIComponent(run._id)}">Cancel</a>${pass && (run.passes || []).includes(pass._id) ? `<button class="btn quiet danger" data-act="pass-delete" data-id="${esc(run._id)}">Delete pass</button>` : ''}</div></div></article>`;
  }

  // ======================================================================
  // PREPARE
  // ======================================================================
  let mixed = ls.get('dc2-mixed', {});
  function viewPrepare() {
    const runs = [...D.run.values()].filter(r => r.prepare && !isFinished(r) && r.plan);
    if (!runs.length) {
      main.innerHTML = '<div class="page-head"><h1>Prepare</h1></div>' + nothing('Nothing waiting', 'Tick runs on the Runs page to send them here. They stay until they go into the pot or you take them out.', '<div class="actions"><a class="btn primary" href="#runs">Go to Runs</a></div>');
      return;
    }
    const s = S(), all = [];
    const cards = runs.map(run => {
      const groups = planGroups(run.plan, run.weight);
      groups.forEach(g => g.rows.forEach(r => { if (!g.powder) all.push(r); }));
      let i = 0;
      const rows = groups.map(g => `${g.title ? `<div class="slot-title">${bob(g.swatch)}<span>${esc(g.title)}: ${nameWrap(g.name)} <span class="muted small">on ${fmt(g.g, 1)} g</span></span></div>` : ''}${g.rows.map(r => { const k = String(i++); const done = !!(run.poured || {})[k]; return `<button class="tickrow" data-act="pour" data-id="${esc(run._id)}" data-k="${k}" aria-pressed="${done}"><span class="tick">${tick}</span><span class="what">${dot(r.no)}${esc(code(r.no))}</span><span class="big">${g.powder ? fmtG(r.g) + ' g' : r.strength ? fmtMl(r.ml) + ' ml' : '–'}<small>${g.powder ? 'dry powder' : r.strength ? fmt(r.strength, 3) + ' % stock' : 'no usable stock'}${r.warn ? ' · ' + (r.warn === 'under' ? 'under ' + s.minMl + ' ml' : 'over ' + s.maxMl + ' ml') : ''}</small></span></button>`; }).join('')}`).join('');
      return `<section class="sheet"><header>${bob(runSwatch(run))}<div><h2 class="code"><a href="#runs/${encodeURIComponent(run._id)}">${nameWrap(planTitle(run.plan))}</a></h2><p>${esc(yarnLine(run))}</p></div></header>
        <div class="body">${rows}<div class="actions"><a class="btn primary" href="#runs/${encodeURIComponent(run._id)}/log">In the pot: log pass</a><button class="btn quiet" data-act="prep-toggle" data-id="${esc(run._id)}">Take out</button></div></div></section>`;
    }).join('');
    const batches = DC.batches(all, s);
    const key = b => b.no + '@' + b.strength;
    const nMixed = batches.filter(b => mixed[key(b)]).length;
    const grams = runs.reduce((a, r) => a + (r.plan.kind === 'gradient' ? (r.plan.gradient.steps || []).length * (r.plan.gradient.g || 0) : num(r.weight)), 0);
    main.innerHTML = `<div class="page-head"><div><h1>Prepare</h1><p>${runs.length} run${runs.length > 1 ? 's' : ''} · ${fmt(grams, 0)} g of yarn</p></div></div>
      <div class="prep-grid">
        <section class="sheet"><header><h2>Stock to mix</h2><p>${nMixed} of ${batches.length} ticked. Tick a line when it's mixed or already on the shelf.</p></header><div class="body">
          ${batches.map(b => { const done = !!mixed[key(b)]; return `<button class="tickrow" data-act="mix" data-k="${esc(key(b))}" aria-pressed="${done}"><span class="tick">${tick}</span><span class="what">${dot(b.no)}${esc(code(b.no))}<small>${fmt(b.strength, 3)} %</small></span><span class="big">${fmtG(b.powder)} g<small>into ${fmtMl(b.water)} ml water${b.powder > b.need + 1e-9 ? ' · ' + fmtG(b.need) + ' g needed' : ''}</small></span></button>`; }).join('') || '<p class="empty">No stock needed.</p>'}
          ${nMixed ? '<div class="actions"><button class="btn quiet" data-act="mix-clear">Clear ticks</button></div>' : ''}
        </div></section>
        <div class="pours">${cards}</div>
      </div>`;
  }

  // ======================================================================
  // RECIPES: all of them, the cube, colourways
  // ======================================================================
  // ---------- finding a recipe: search, dye buttons and a list, in the Recipes tab and in Plan a run ----------
  const RL = { q: '', dyes: [] }; // what the Recipes tab is searched for
  let PK = null;                  // the same for the picker in Plan a run, while it is open
  const ridsOf = run => new Set([resultMix(run), run.plan?.base, run.plan && DC.add(run.plan.base || {}, run.plan.tweak || {}), ...passesOf(run).flatMap(p => [p.base, DC.passMix(p)])].map(d => DC.ridOf(d || {})));
  const runsWith = rid => [...D.run.values()].filter(run => ridsOf(run).has(rid));
  // Every recipe, plus the colours runs ended up with. Fewest dyes first, then by dye, then from pale to deep.
  function listedRecipes() {
    const all = allRecipes(), used = {};
    for (const run of D.run.values()) {
      const dyes = resultMix(run), rid = DC.ridOf(dyes);
      if (rid && !all.has(rid)) all.set(rid, { rid, dyes, unsaved: true });
      for (const r of ridsOf(run)) used[r] = (used[r] || 0) + 1;
    }
    const doses = d => Object.entries(d).map(([no, v]) => [DC.idx(no), v]).sort((a, b) => a[0] - b[0]);
    return [...all.values()].map(r => ({ ...r, name: nameOf(r.dyes), doses: doses(r.dyes), runs: used[r.rid] || 0 })).sort((a, b) => {
      if (a.doses.length !== b.doses.length) return a.doses.length - b.doses.length;
      for (const k of [0, 1]) for (let i = 0; i < a.doses.length; i++) if (a.doses[i][k] !== b.doses[i][k]) return a.doses[i][k] - b.doses[i][k];
      return 0;
    });
  }
  // A full recipe name comes first, also when it is not in the list: any mix can be used.
  function findRecipes(B) {
    const words = B.q.toUpperCase().replace(/,/g, '.').split(/\s+/).filter(Boolean);
    const fits = r => words.every(w => r.name.split(' ').some(p => p.startsWith(w)) || (w.length > 2 && Object.keys(r.dyes).some(no => dye(no).name.toUpperCase().includes(w))));
    const typed = recipeByName(B.q), rid = typed && DC.ridOf(typed);
    const rows = listedRecipes().filter(r => fits(r) && B.dyes.every(no => r.dyes[no])), count = rows.length;
    const at = rows.findIndex(r => r.rid === rid);
    if (at >= 0) rows.unshift(...rows.splice(at, 1));
    else if (rid && B.dyes.every(no => typed[no])) rows.unshift({ rid, dyes: DC.clean(typed), unlisted: true });
    return { rows, count };
  }
  function foundHtml(B, cur, pick) {
    const { rows, count } = findRecipes(B);
    const note = r => r.unlisted ? 'not in your list' : r.unsaved ? 'not saved' : r.runs ? r.runs + ' run' + (r.runs > 1 ? 's' : '') : '';
    return `<div class="dyes" role="group" aria-label="Show recipes with these dyes">${DYES.map(d => { const on = B.dyes.includes(d.no); return `<button type="button" data-find="${d.no}" aria-pressed="${on}" ${!on && !rows.some(r => r.dyes[d.no]) ? 'disabled' : ''} aria-label="${esc(d.name)}" title="${esc(d.name)}"><i style="background:${esc(d.hex)}"></i><span>${esc(d.code)}</span></button>`; }).join('')}</div>
      <div class="found"><span aria-live="polite">${count} recipe${count === 1 ? '' : 's'}${B.dyes.length ? ' with ' + B.dyes.map(no => esc(dye(no).name)).join(' and ') : ''}</span>${B.q || B.dyes.length ? '<button type="button" class="btn quiet" data-act="find-clear">Show all</button>' : ''}</div>
      ${pick ? '' : `<div class="narrow-only">${pairSheet(B.dyes)}</div>`}
      <div class="results">${rows.map(r => recipeRow(r, cur, note(r), pick)).join('') || `<p class="empty">No recipe like that yet. Type a full recipe name, such as ${nameOf({ '643': 0.12, '624': 0.3 })} or ${nameOf({ '639': 0.05 })}, to use any mix.</p>`}</div>`;
  }
  function recipeRow(r, cur, note, pick) {
    const inside = `${bob(swatchOf(r.dyes))}<span class="txt name">${nameWrap(nameOf(r.dyes))}</span>${note ? `<span class="meta">${note}</span>` : ''}`;
    return pick ? `<button type="button" class="card-row" data-act="pick" data-rid="${esc(r.rid)}" aria-pressed="${cur === r.rid}">${inside}</button>`
      : `<a class="card-row" href="#recipes/${encodeURIComponent('r:' + r.rid)}" ${cur === r.rid ? 'aria-current="true"' : ''}>${inside}</a>`;
  }
  // after a change of dyes, or of the search text
  function showFound(inPicker) {
    if (inPicker) { $('#pick-found').innerHTML = foundHtml(PK, DC.ridOf(F.plan.base), true); return; }
    const open = route().id;
    if (open.startsWith('r:') && !RL.dyes.every(no => DC.parseRid(open.slice(2))[no])) { go('recipes', 'all'); return; }
    $('#recipe-found').innerHTML = foundHtml(RL, open.slice(2));
    if (!open.startsWith('r:') && open !== 'new') $('.detail').innerHTML = noRecipe();
  }
  const noRecipe = () => pairSheet(RL.dyes) || nothing('Pick a recipe', 'Open one from the list to see its amounts and the runs that used it. Tap two dyes to see everything you have made with that pair.');

  // ---------- swatches in a square: the cube, and two dyes against each other ----------
  const AX = { mc: [0, 0.025, 0.05, 0.1, 0.2, 0.4], y: [0, 0.05, 0.1, 0.2, 0.4, 0.8] };
  let cubeY = ls.get('dc2-cubey', 0.1);
  function squares(down, downSteps, across, acrossSteps, mixAt, has, cur) {
    const ax = (no, v) => `<span class="ax">${esc(code(no))}${dosNum(v)}</span>`;
    const cell = d => {
      const rid = DC.ridOf(d), name = esc(nameOf(d));
      if (!rid) return '<span></span>';
      if (!has.has(rid)) return `<span class="gap" role="img" aria-label="${name}, not in your recipes yet" title="${name}, not in your recipes yet"></span>`;
      return `<a href="#recipes/${encodeURIComponent('r:' + rid)}" ${cur === rid ? 'aria-current="true"' : ''} aria-label="${name}" title="${name}">${bob(swatchOf(d))}</a>`;
    };
    return `<span></span>${acrossSteps.map(v => ax(across, v)).join('')}${downSteps.map(a => ax(down, a) + acrossSteps.map(b => cell(mixAt(a, b))).join('')).join('')}`;
  }
  function cubeList(cur) {
    return `<p class="label" style="margin:0">Sun Yellow</p><div class="seg yellows">${AX.y.map(y => `<button type="button" data-cubey="${y}" aria-pressed="${y === cubeY}">${y ? 'Y' + dosNum(y) : 'no Y'}</button>`).join('')}</div>
      <div class="squares">${squares('643', AX.mc, '624', AX.mc, (m, c) => DC.clean({ '643': m, '624': c, '601': cubeY }), builtinRids, cur)}</div>
      <p class="guess">Swatch colours are on-screen guesses, not your dyed swatches.</p>`;
  }
  // Everything there is with exactly these two dyes: the first down, the second across. Null when there is nothing.
  function pairChart(dyes, cur) {
    const [a, b] = [...dyes].sort((x, y) => DC.idx(x) - DC.idx(y));
    const rs = dyes.length === 2 ? listedRecipes().filter(r => r.doses.length === 2 && r.dyes[a] && r.dyes[b]) : [];
    if (!rs.length) return null;
    const steps = no => [...new Set(rs.map(r => r.dyes[no]))].sort((x, y) => x - y), across = steps(b);
    return { title: esc(dye(a).name) + ' and ' + esc(dye(b).name),
      html: `<div class="pair"><div class="squares" style="grid-template-columns:52px repeat(${across.length},52px)">${squares(a, steps(a), b, across, (x, y) => ({ [a]: x, [b]: y }), new Set(rs.map(r => r.rid)), cur)}</div></div><p class="guess">Dashed: not in your recipes yet. Swatch colours are on-screen guesses.</p>` };
  }
  const pairSheet = dyes => { const c = pairChart(dyes); return c ? `<article class="sheet pair-sheet"><h2>${c.title}</h2><p class="muted" style="margin:3px 0 16px">Pick a swatch to see its amounts.</p>${c.html}</article>` : ''; };

  // ---------- the Recipes tab ----------
  function viewRecipes(r) {
    const isCw = r.id.startsWith('cw:') || r.id.startsWith('colourway:') || r.id === 'colourways' || r.id === 'cw-new';
    const last = ls.get('dc2-rtab', 'all'), isRecipe = r.id.startsWith('r:');
    const sub = isCw || (!r.id && last === 'colourways') ? 'colourways' : r.id === 'cube' || ((!r.id || isRecipe) && last === 'cube') ? 'cube' : 'all';
    ls.set('dc2-rtab', sub);
    const T = { all: 'All recipes', cube: 'Cube', colourways: 'Colourways' };
    const list = sub === 'cube' ? cubeList(r.id.slice(2)) : sub === 'colourways' ? cwList(r.id)
      : `<a class="btn new" href="#recipes/new">+ New recipe</a>${searchField('recipe-q', 'Search recipes', 'Search, e.g. ' + exampleName(), RL.q)}<div id="recipe-found">${foundHtml(RL, r.id.slice(2))}</div>`;
    let detail = '';
    if (isRecipe) detail = recipeDetail(r.id.slice(2), sub !== 'cube');
    else if (r.id === 'new') detail = recipeEditor();
    else if (r.id === 'cw-new' || r.mode === 'edit') detail = cwEditor(r.id === 'cw-new' ? null : cwById(r.id));
    else if (isCw && r.id !== 'colourways') detail = cwDetail(cwById(r.id));
    const none = sub === 'colourways' ? nothing('Pick a colourway', 'Open one from the list to see its amounts at any yarn weight and every run that used it.')
      : sub === 'cube' ? nothing('Pick a recipe', 'Open one from the cube to see its amounts and the runs that used it.') : noRecipe();
    const scroller = sub === 'all' ? '.list .results' : '.list', at = $(scroller)?.scrollTop;
    main.innerHTML = `<div class="page-head"><div><h1>Recipes</h1><p>A recipe is its dye mix. Names give the DOS in ${dosSign()}: ${nameOf({ '643': 0.1 })} is ${dosText(0.1)} Magenta.</p></div>
      <nav class="tabs" aria-label="Recipe lists">${Object.entries(T).map(([k, l]) => `<a href="#recipes/${k}" ${sub === k ? 'aria-current="page"' : ''}>${l}</a>`).join('')}</nav></div>
      <div class="panes ${detail ? 'has-detail' : ''}"><div class="list${sub === 'all' ? ' find' : ''}">${list}</div><div class="detail">${detail ? `<a class="btn quiet back" href="#recipes/${sub}">← ${T[sub]}</a>${detail}` : none}</div></div>`;
    if (at) $(scroller).scrollTop = at;
    wireRecipe();
  }
  let recipeWeight = null;
  const weightField = w => `<div class="weight"><label class="field"><span>Yarn weight, g</span><input id="r-weight" inputmode="decimal" value="${w}"></label><div class="seg">${[20, 50, 100].map(g => `<button type="button" data-g="${g}" aria-pressed="${g === w}">${g} g</button>`).join('')}</div></div>`;
  const cwAmounts = (c, w) => groupsHtml(DC.colourwayShares(c.slots, w, null).map((x, i) => ({ title: 'Colour ' + (i + 1), name: nameOf(x.dyes) + ' · ' + x.repeats + ' repeat' + (x.repeats === 1 ? '' : 's'), g: x.g, swatch: swatchOf(x.dyes), rows: DC.colourRows(x.dyes, x.g, S()) })));
  function setWeight(text) {
    recipeWeight = num(text); const id = route().id;
    $('#r-amounts').innerHTML = id.startsWith('r:') ? amountsTable(DC.colourRows(DC.parseRid(id.slice(2)), recipeWeight, S())) : cwAmounts(cwById(id), recipeWeight);
    main.querySelectorAll('[data-g]').forEach(b => b.setAttribute('aria-pressed', +b.dataset.g === recipeWeight));
  }
  function recipeDetail(rid, withPair) {
    const d = DC.parseRid(rid); if (!Object.keys(d).length) return '<p class="empty">Unknown recipe.</p>';
    const w = recipeWeight ?? S().yarn, rec = allRecipes().get(rid);
    const runs = runsWith(rid), warn = exhaustWarnings(d), pair = withPair && pairChart(Object.keys(d), rid);
    return `<article class="sheet"><div class="head">${bob(swatchOf(d), true)}<div><h2 class="code">${nameWrap(nameOf(d))}</h2><p>${dyeList(d)}</p><p class="small">${rec?.builtin ? 'Built in' : rec?.own ? 'Saved by you' : runs.length ? 'From your runs, not saved' : 'Not in your list'}</p></div></div>
      <div class="section">${warn.map(x => `<p class="warnline">${x}</p>`).join('')}${weightField(w)}<div id="r-amounts">${amountsTable(DC.colourRows(d, w, S()))}</div>
        <div class="actions"><button class="btn primary" data-act="plan-with" data-rid="${esc(rid)}">Plan a run with this</button><button class="btn" data-act="tweak" data-rid="${esc(rid)}">Tweak into a new recipe</button>${!rec?.builtin && !rec?.own ? `<button class="btn" data-act="save-recipe" data-rid="${esc(rid)}">Save to my recipes</button>` : ''}${rec?.own ? `<button class="btn quiet danger" data-act="del-recipe" data-id="${esc(rec.own._id)}">Remove from my recipes</button>` : ''}</div></div>
      ${pair ? `<div class="section"><h3>${pair.title}</h3>${pair.html}</div>` : ''}
      <div class="section"><h3>Runs with this colour</h3>${runs.map(r => runRow(r, false)).join('') || '<p class="empty">No runs yet.</p>'}</div></article>`;
  }

  // ---------- the recipe and yarn pickers in Plan a run ----------
  function openPop(button, label, search, found) {
    button.setAttribute('aria-expanded', 'true');
    button.insertAdjacentHTML('afterend', `<div class="pop" role="dialog" aria-label="${label}"><div class="pop-head">${search}</div>${found}</div>`);
    $('.pop input').focus({ preventScroll: true }); $('.pop').scrollIntoView({ block: 'nearest' });
  }
  function openPicker(button) {
    PK = { q: '', dyes: [] };
    openPop(button, 'Choose a recipe', searchField('pick-q', 'Search recipes', 'Search, e.g. ' + exampleName(), ''), `<div id="pick-found">${foundHtml(PK, DC.ridOf(F.plan.base), true)}</div>`);
  }
  function openYarn(button) {
    PK = { q: '' };
    openPop(button, 'Choose a yarn', searchField('yarn-q', 'Search yarn', 'Name, code, fibre or weight', ''), `<div class="results" id="yarn-found">${yarnFound()}</div>`);
  }
  // Grouped by weight, thinnest first. From stock lists only yarn with skeins to dye.
  const YARN_WEIGHTS = ['Lace', '4 ply / sock', 'Sport', 'DK', 'Aran', 'Chunky'];
  const weightRank = w => { const i = YARN_WEIGHTS.indexOf(w); return i < 0 ? YARN_WEIGHTS.length : i; };
  function yarnFound() {
    const words = PK.q.toLowerCase().split(/\s+/).filter(Boolean), stock = F.source === 'stock';
    const left = y => DC.toDye(stockOf(y.code), retainOf(y.code));
    const rows = REF.yarns.map(y => YARN[y[0]]).filter(y => (!stock || left(y) > 0 || y.code === F.yarn) && words.every(w => `${y.code} ${y.name} ${y.comp} ${y.weight}`.toLowerCase().includes(w)))
      .sort((a, b) => weightRank(a.weight) - weightRank(b.weight) || a.weight.localeCompare(b.weight));
    const row = (code, name, facts, note) => `<button type="button" class="card-row" data-act="yarn-pick" data-c="${esc(code)}" aria-pressed="${code === F.yarn}"><span class="txt"><span class="name">${esc(name)}</span><span class="meta">${esc(facts)}</span></span>${note ? `<span class="meta">${note}</span>` : ''}</button>`;
    const html = rows.map((y, i) => (y.weight !== rows[i - 1]?.weight ? `<p class="group-title">${esc(y.weight || 'Other')}</p>` : '') + row(y.code, y.name, yarnFacts(y), left(y) > 0 ? left(y) + ' to dye' : '')).join('');
    return (!stock && !words.length ? row('', 'Not a CWC yarn', 'describe it below the yarn field') : '') + html
      || `<p class="empty">${stock ? 'No yarn with skeins to dye matches.' : 'No CWC yarn matches. Close this and describe it below.'}</p>`;
  }
  function closePicker() {
    const b = $('.picker [aria-expanded="true"]'); PK = null; $('.pop')?.remove();
    if (b) { b.setAttribute('aria-expanded', 'false'); b.focus({ preventScroll: true }); }
  }
  // after a choice: draw the form again, and stay where you were
  function picked(act) {
    PK = null;
    const y = scrollY; viewRuns(route()); scrollTo(0, y); $(`[data-act="${act}"]`).focus({ preventScroll: true });
  }
  function pickRecipe(dyes) { F.plan.base = dyes; picked('pick-open'); }
  function pickYarn(c) {
    const split = F.plan.split; F.yarn = c;
    if (split && YARN[c] && !split.mPer100) { split.mPer100 = YARN[c].m; redrawSplit(); }
    picked('yarn-open');
  }
  document.addEventListener('pointerdown', e => { if (PK && !e.target.closest('.picker')?.contains($('.pop'))) closePicker(); });
  main.addEventListener('input', e => {
    if (e.target.id === 'recipe-q') { RL.q = e.target.value; showFound(false); }
    else if (e.target.id === 'pick-q') { PK.q = e.target.value; showFound(true); }
    else if (e.target.id === 'yarn-q') { PK.q = e.target.value; $('#yarn-found').innerHTML = yarnFound(); $('#yarn-found').scrollTop = 0; }
  });
  main.addEventListener('keydown', e => {
    if (e.key === 'Escape' && PK) { e.preventDefault(); closePicker(); }
    const box = e.target.closest('.pop, .find'); if (!box) return;
    const rows = [...box.querySelectorAll('.results .card-row')], search = box.querySelector('.search input');
    if ((e.key === 'ArrowDown' || e.key === 'ArrowUp') && (e.target === search || rows.includes(e.target))) { // up and down through the list
      e.preventDefault(); const to = rows.indexOf(e.target) + (e.key === 'ArrowDown' ? 1 : -1);
      if (to === -1) search.focus(); else rows[to]?.focus();
    }
    if (e.key === 'Enter' && e.target === search) { e.preventDefault(); if (search.value.trim()) rows[0]?.click(); } // the first one found
  });

  let RE = null;
  function recipeEditor() {
    if (!RE) RE = { dyes: ls.get('dc2-tweak', null) || {} }; ls.set('dc2-tweak', null);
    const name = nameOf(RE.dyes), rid = DC.ridOf(RE.dyes), exists = rid && allRecipes().get(rid);
    return `<article class="sheet"><div class="head"><div><h2>New recipe</h2><p>Choose dyes and their DOS in ${dosSign()}. The name follows from the mix.</p></div></div>
      <form id="recipeform" class="section">${dyeRows('re', RE.dyes)}<p class="namepreview" id="re-name">${nameWrap(name || 'Add a dye')}</p>${exists ? `<p class="small muted">This mix already exists: <a href="#recipes/${encodeURIComponent('r:' + rid)}">open it</a>.</p>` : ''}</form>
      <div class="section"><div class="actions" style="margin-top:0"><button class="btn primary" data-act="re-save" ${!name || exists ? 'disabled' : ''}>Save recipe</button><a class="btn quiet" href="#recipes/all">Cancel</a></div></div></article>`;
  }
  function cwList(cur) {
    const cws = allColourways();
    const own = cws.filter(c => c.own), built = cws.filter(c => c.builtin);
    const row = c => `<a class="card-row" href="#recipes/${encodeURIComponent(c.id)}" ${cur === c.id ? 'aria-current="true"' : ''}>${bob(cwSwatch(c.slots))}<span class="txt"><span class="name">${esc(c.name)}</span><span class="meta">${c.slots.length} colour${c.slots.length === 1 ? '' : 's'}</span></span></a>`;
    return `<a class="btn new" href="#recipes/cw-new">+ New colourway</a><div class="group-title"><span>Yours</span><span>${own.length}</span></div>${own.map(row).join('') || '<p class="empty">None yet.</p>'}<div class="group-title"><span>Built in</span><span>${built.length}</span></div>${built.map(row).join('')}`;
  }
  function cwDetail(c) {
    if (!c) return '<p class="empty">Unknown colourway.</p>';
    const w = recipeWeight ?? S().yarn;
    const runs = [...D.run.values()].filter(r => r.plan?.cw?.name === c.name || passesOf(r).some(p => p.colourway?.name === c.name));
    return `<article class="sheet"><div class="head">${bob(cwSwatch(c.slots), true)}<div><h2 class="code">${esc(c.name)}</h2><p>${c.slots.length} colours on one skein · ${c.builtin ? 'built in' : 'yours'}</p></div></div>
      <div class="section">${weightField(w)}<div id="r-amounts">${cwAmounts(c, w)}</div>
      <div class="actions"><button class="btn primary" data-act="plan-cw" data-id="${esc(c.id)}">Plan a run with this</button><a class="btn" href="#recipes/${encodeURIComponent(c.id)}/edit">${c.builtin ? 'Copy and change' : 'Change'}</a>${c.own ? `<button class="btn quiet danger" data-act="del-cw" data-id="${esc(c.id)}">Delete</button>` : ''}</div></div>
      <div class="section"><h3>Runs with this colourway</h3>${runs.map(r => runRow(r, false)).join('') || '<p class="empty">No runs yet.</p>'}</div></article>`;
  }
  let CE = null;
  function cwEditor(c) {
    if (!CE || CE.from !== (c?.id || 'new')) CE = { from: c?.id || 'new', unit: dosUnit(), id: c?.own ? c.id : null, name: c?.own ? c.name : c ? c.name + ' copy' : '', slots: (c ? JSON.parse(JSON.stringify(c.slots)) : []).map(s => ({ name: nameOf(s.dyes), repeats: s.repeats })) };
    if (CE.unit !== dosUnit()) { // the unit was changed while this was open: rewrite the names in the new one
      for (const s of CE.slots) { const d = recipeByName(s.name, CE.unit); if (d) s.name = nameOf(d); }
      CE.unit = dosUnit();
    }
    while (CE.slots.length < 6) CE.slots.push({ name: '', repeats: 0 });
    return `<article class="sheet"><div class="head"><div><h2>${CE.id ? 'Change colourway' : 'New colourway'}</h2><p>Up to six recipes on one skein. Each colour's share of the yarn is its repeats over all repeats.</p></div></div>
      <form id="cwform" class="section" autocomplete="off"><label class="field"><span>Name</span><input id="ce-name" value="${esc(CE.name)}"></label>${recipeDatalist()}
      ${CE.slots.map((s, i) => `<div class="dyerow slot"><input class="inp" list="recipe-names" data-ce="${i}" value="${esc(s.name)}" placeholder="Colour ${i + 1}: recipe name" aria-label="Colour ${i + 1} recipe"><input class="inp" data-cer="${i}" inputmode="decimal" value="${s.repeats || ''}" placeholder="repeats" aria-label="Colour ${i + 1} repeats"></div>`).join('')}
      </form><div class="section"><div class="actions" style="margin-top:0"><button class="btn primary" data-act="ce-save">Save colourway</button><a class="btn quiet" href="#recipes/colourways">Cancel</a></div></div></article>`;
  }
  function wireRecipe() {
    const rw = $('#r-weight');
    if (rw) rw.addEventListener('input', () => setWeight(rw.value));
    const rf = $('#recipeform');
    if (rf) {
      rf.addEventListener('input', e => { const t = e.target; if (t.dataset.dos === 're') { RE.dyes[t.dataset.no] = readDos(t.value); $('#re-name').innerHTML = nameWrap(nameOf(RE.dyes) || 'Add a dye'); } });
      rf.addEventListener('change', e => { const t = e.target; if (t.dataset.dye === 're') { const v = RE.dyes[t.dataset.old]; delete RE.dyes[t.dataset.old]; RE.dyes[t.value] = (RE.dyes[t.value] || 0) + v; viewRecipes(route()); } else if (t.dataset.dos === 're') viewRecipes(route()); });
    }
    const cf = $('#cwform');
    if (cf) cf.addEventListener('input', e => { const t = e.target; if (t.id === 'ce-name') CE.name = t.value; if (t.dataset.ce) CE.slots[+t.dataset.ce].name = t.value; if (t.dataset.cer) CE.slots[+t.dataset.cer].repeats = num(t.value); });
  }

  // ======================================================================
  // YARN
  // ======================================================================
  const stockOf = c => { const d = D.stock.get('stock:' + c); return d ? d.skeins : 0; };
  const retainOf = c => { const d = D.stock.get('stock:' + c); return d ? d.retain !== false : true; };
  async function setStock(c, skeins, retain) { const cur = D.stock.get('stock:' + c) || { _id: 'stock:' + c, type: 'stock', code: c, skeins: 0, retain: true }; await save({ ...cur, skeins: Math.max(0, skeins ?? cur.skeins), retain: retain ?? cur.retain }); }
  let YF = ls.get('dc2-yf', { q: '', w: '', sw: '', size: '', only: true });
  function viewYarn() {
    const weights = [...new Set(REF.yarns.map(y => y[5]).filter(Boolean))];
    const sizes = [...new Set(REF.yarns.map(y => +y[3]).filter(Boolean))].sort((a, b) => a - b);
    const q = YF.q.trim().toLowerCase();
    const rows = REF.yarns.map(y => YARN[y[0]]).filter(y => (!YF.only || stockOf(y.code) > 0) && (!YF.w || y.weight === YF.w) && (!YF.size || y.g === +YF.size) && (!YF.sw || DC.superwash(y.comp) === YF.sw) && (!q || (y.code + ' ' + y.name + ' ' + y.comp).toLowerCase().includes(q)));
    const runCount = {}; for (const r of D.run.values()) if (r.yarn) runCount[r.yarn] = (runCount[r.yarn] || 0) + 1;
    const total = REF.yarns.reduce((a, y) => a + stockOf(y[0]), 0);
    main.innerHTML = `<div class="page-head"><div><h1>Yarn</h1><p>${total} skeins in stock. One skein of each yarn is kept as a sample unless you switch that off.</p></div></div>
      <div class="filters">
        <label class="field"><span>Search</span><input id="y-q" type="search" value="${esc(YF.q)}" placeholder="Name, code, fibre"></label>
        <label class="field"><span>Weight</span><select class="inp" id="y-w"><option value="">All</option>${weights.map(w => `<option ${w === YF.w ? 'selected' : ''}>${esc(w)}</option>`).join('')}</select></label>
        <label class="field"><span>Superwash</span><select class="inp" id="y-sw"><option value="">All</option>${[['yes', 'Superwash'], ['part', 'Part superwash'], ['no', 'Not superwash']].map(([v, l]) => `<option value="${v}" ${v === YF.sw ? 'selected' : ''}>${l}</option>`).join('')}</select></label>
        <label class="field"><span>Skein size</span><select class="inp" id="y-size"><option value="">All</option>${sizes.map(s => `<option value="${s}" ${String(s) === String(YF.size) ? 'selected' : ''}>${s} g</option>`).join('')}</select></label>
        <label class="check"><input type="checkbox" id="y-only" ${YF.only ? 'checked' : ''}> Only yarn I have</label>
      </div>
      <div class="yarn-wrap"><table class="yarn-table"><thead><tr><th>Yarn</th><th class="hide-m">Weight</th><th class="hide-m">Fibre</th><th>Skeins</th><th>To dye</th><th>Keep a sample</th></tr></thead><tbody>
      ${rows.map(y => { const sk = stockOf(y.code), keep = retainOf(y.code), sw = DC.superwash(y.comp); return `<tr>
        <td><b>${esc(y.name)}</b><div class="small muted">${esc(y.code)} · ${y.m ? fmt(y.m, 0) + ' m/100 g · ' : ''}${y.g ? y.g + ' g skein' : ''}${runCount[y.code] ? ` · <a href="#runs" data-act="runs-for" data-q="${esc(y.name)}">${runCount[y.code]} run${runCount[y.code] > 1 ? 's' : ''}</a>` : ''}</div></td>
        <td class="hide-m small">${esc(y.weight)}</td><td class="hide-m small">${esc(y.comp)}<div class="muted">${sw === 'yes' ? 'superwash' : sw === 'part' ? 'part superwash' : 'not superwash'}</div></td>
        <td><span class="stepper"><button type="button" class="x" data-act="sk" data-c="${esc(y.code)}" data-d="-1" aria-label="One skein less">−</button><output>${sk}</output><button type="button" class="x" data-act="sk" data-c="${esc(y.code)}" data-d="1" aria-label="One skein more">+</button></span></td>
        <td class="n"><b>${DC.toDye(sk, keep)}</b><span class="m-only small muted"> to dye</span></td>
        <td><label class="check"><input type="checkbox" data-act="keep" data-c="${esc(y.code)}" ${keep ? 'checked' : ''}> <span class="small">keep 1</span></label></td></tr>`; }).join('') || `<tr><td colspan="6" class="empty">${YF.only ? 'No yarn in stock matches. Untick “Only yarn I have” to see the whole list.' : 'No yarn matches.'}</td></tr>`}
      </tbody></table></div>`;
    const re = () => { ls.set('dc2-yf', YF); const pos = scrollY; const f = document.activeElement?.id; viewYarn(); scrollTo(0, pos); if (f && $('#' + f)) { const el = $('#' + f); el.focus(); if (el.setSelectionRange && el.type === 'search') el.setSelectionRange(el.value.length, el.value.length); } };
    $('#y-q').addEventListener('input', e => { YF.q = e.target.value; re(); });
    for (const [id, k] of [['y-w', 'w'], ['y-sw', 'sw'], ['y-size', 'size']]) $('#' + id).addEventListener('change', e => { YF[k] = e.target.value; re(); });
    $('#y-only').addEventListener('change', e => { YF.only = e.target.checked; re(); });
  }

  // ======================================================================
  // SETTINGS AND DATA
  // ======================================================================
  let importMsg = '';
  function viewSettings() {
    const s = S(), last = ls.get('dc2-last-export', null);
    const nDocs = Object.values(D).reduce((a, m) => a + m.size, 0);
    main.innerHTML = `<div class="page-head"><div><h1>Settings and your data</h1></div></div><div class="narrow">
      <section class="sheet"><header><h2>Your data</h2><p>Everything is stored in this browser on this device. ${nDocs} records. ${last ? 'Last export ' + esc(niceDate(last)) + '.' : 'Not exported yet.'}</p></header><div class="body">
        <div class="actions" style="margin-top:0"><button class="btn primary" data-act="export">Export as JSON</button><button class="btn" data-act="copy">Copy as text</button></div>
        <p class="small muted">Keep the file somewhere safe. Clearing the browser's site data deletes everything stored here.</p>
        <label class="field" style="margin-top:14px"><span>Import a file from this app or from the old dye calculator</span><input type="file" id="imp" accept=".json,application/json"></label>
        <p class="small muted">Records with the same id are replaced, so importing the same file twice does not duplicate anything.</p><p id="imp-msg" class="small" role="status">${esc(importMsg)}</p>
      </div></section>
      <section class="sheet"><header><h2>Depth of shade (DOS)</h2><p>The unit for every DOS you see or type, and for recipe names. ${dosText(0.1)} Magenta is ${nameOf({ '643': 0.1 })}. Stock strengths stay in %.</p></header><div class="body">
        <div class="seg">${seg('dosUnit', Object.entries(DC.DOS_UNITS).map(([k, u]) => [k, 'DOS ' + u.sign]), dosUnit())}</div>
      </div></section>
      <section class="sheet"><header><h2>Stock strengths and volumes</h2><p>Each amount uses the strength whose volume lands closest to the comfortable range; near-ties go to the main stock. Every strength is mixed straight from powder.</p></header><div class="body">
        <div class="inline">
          <label class="field"><span>Main stock, % (g per 100 ml)</span><input data-set="main" inputmode="decimal" value="${s.main}"></label>
          <label class="field"><span>Other strengths, %</span><input data-set="others" value="${esc(s.others.join(', '))}"></label>
        </div>
        <div class="inline">
          <label class="field"><span>Smallest weighable, g</span><input data-set="minWeigh" inputmode="decimal" value="${s.minWeigh}"></label>
          <label class="field"><span>Default yarn weight, g</span><input data-set="yarn" inputmode="decimal" value="${s.yarn}"></label>
        </div>
        <div class="inline">
          <label class="field"><span>Comfortable from, ml</span><input data-set="lo" inputmode="decimal" value="${s.lo}"></label>
          <label class="field"><span>Comfortable to, ml</span><input data-set="hi" inputmode="decimal" value="${s.hi}"></label>
          <label class="field"><span>Never under, ml</span><input data-set="minMl" inputmode="decimal" value="${s.minMl}"></label>
          <label class="field"><span>Never over, ml</span><input data-set="maxMl" inputmode="decimal" value="${s.maxMl}"></label>
        </div>
      </div></section>
      <section class="sheet"><header><h2>Sync with your own CouchDB</h2><p>Optional. Point this at a CouchDB database you run, for example on your desktop, to keep devices in step. Leave empty to keep data only here.</p></header><div class="body">
        <label class="field"><span>Database address</span><input id="sync-url" type="url" placeholder="https://user:password@my-desktop.local:5984/dyes" value="${esc(ls.get('dc2-sync', ''))}"></label>
        <div class="actions" style="margin-top:0"><button class="btn" data-act="sync-on">Connect</button><button class="btn quiet" data-act="sync-off">Disconnect</button></div><p id="sync-msg" class="small muted" role="status">${esc(syncState)}</p>
      </div></section>
      <p class="small muted" style="margin-top:20px">Dye colours on screen are guesses until you add swatch photos. Free software under GPL 3.0. <a href="https://github.com/Aalandriel/dye-calculator">Source</a>.</p></div>`;
    main.querySelectorAll('[data-set]').forEach(inp => inp.addEventListener('change', async () => {
      const cur = D.settings.get('settings') || { _id: 'settings', type: 'settings' }; const k = inp.dataset.set;
      let v = k === 'others' ? inp.value.split(/[,;\s]+/).map(num).filter(x => x > 0) : num(inp.value);
      if (k !== 'others' && !(v > 0)) { toast('Use a number above 0.'); inp.value = S()[k]; return; }
      await save({ ...cur, [k]: v }); toast('Saved.');
    }));
    $('#imp').addEventListener('change', async e => {
      const f = e.target.files[0]; if (!f) return; const msg = $('#imp-msg');
      try {
        const res = await Store.importText(await f.text(), REF.recipes); await loadAll();
        const c = res.counts; const L = { recipe: ['recipe', 'recipes'], colourway: ['colourway', 'colourways'], run: ['run', 'runs'], pass: ['pass', 'passes'], stock: ['yarn stock count', 'yarn stock counts'], settings: ['settings', 'settings'], split: ['split plan', 'split plans'], photo: ['photo', 'photos'] }; importMsg = 'Imported ' + Object.entries(c).map(([k, n]) => k === 'settings' ? 'your settings' : n + ' ' + (L[k] || [k, k])[n > 1 ? 1 : 0]).join(', ') + '.' + (res.warnings.length ? ' ' + res.warnings.join(' ') : ''); msg.textContent = importMsg;
        updateCounts();
      } catch (err) { importMsg = err.message || 'That file could not be read.'; msg.textContent = importMsg; }
      e.target.value = '';
    });
  }
  let syncState = '', syncer = null;
  function startSync(url) {
    try { syncer = Store.sync(url); syncState = 'Connecting…'; syncer.on('active', () => { syncState = 'Syncing.'; setMsg(); }).on('paused', err => { syncState = err ? 'Waiting for the server: ' + (err.message || err) : 'In step with the server.'; setMsg(); }).on('error', err => { syncState = 'Sync stopped: ' + (err.message || err); setMsg(); }); }
    catch (e) { syncState = 'Could not connect: ' + e.message; }
    setMsg();
  }
  const setMsg = () => { const m = $('#sync-msg'); if (m) m.textContent = syncState; };
  if (ls.get('dc2-sync', '')) startSync(ls.get('dc2-sync', ''));

  // ======================================================================
  // ACTIONS (one delegated handler)
  // ======================================================================
  main.addEventListener('input', e => { if (e.target.id === 'run-q') { runQuery = e.target.value; const pos = e.target.selectionStart; viewRuns(route()); const el = $('#run-q'); el.focus(); el.setSelectionRange(pos, pos); } });
  main.addEventListener('change', async e => {
    const t = e.target;
    if (t.id === 'run-notes') { const run = D.run.get(t.dataset.id); if (run) { await save({ ...run, notes: t.value }); toast('Notes saved.'); } }
    else if (t.dataset.weigh !== undefined && t.dataset.id) { const run = D.run.get(t.dataset.id); if (!run?.plan?.split) return; const sp = { ...run.plan.split, weighed: [...(run.plan.split.weighed || [])] }; sp.weighed[+t.dataset.weigh] = num(t.value) || 0; await save({ ...run, plan: { ...run.plan, split: sp } }); render(); }
    else if (t.dataset.act === 'keep') { await setStock(t.dataset.c, undefined, t.checked); viewYarn(); }
    else if (t.id === 'l-date' && F?.p) F.p.date = t.value;
  });
  main.addEventListener('input', e => {
    const t = e.target; if (!F?.p) return;
    if (t.id === 'l-c') F.p.tempC = t.value; else if (t.id === 'l-water') F.p.water = t.value; else if (t.id === 'l-notes') F.p.notes = t.value;
    else if (t.dataset.dos === 'base' && $('#logform')) F.p.base[t.dataset.no] = readDos(t.value);
  });
  main.addEventListener('click', async e => {
    const b = e.target.closest('button,[data-act]'); if (!b) return;
    const a = b.dataset.act, id = b.dataset.id;
    // segmented choices
    if (b.dataset.seg) {
      const name = b.dataset.seg, v = b.dataset.v;
      if (name === 'dosUnit') { await save({ ...(D.settings.get('settings') || { _id: 'settings', type: 'settings' }), dosUnit: v }); const y = scrollY; viewSettings(); scrollTo(0, y); toast('Saved.'); return; }
      if (b.dataset.pass) { const p = D.pass.get(b.dataset.pass); if (p) { await save({ ...p, [name === 'q-exhaust' ? 'exhaust' : 'rinse']: v }); toast('Saved.'); render(); } return; }
      if ($('#planform') && F?.plan) {
        if (name === 'kind') { const old = F.plan; F.plan = blankPlan(v); if ((v === 'mix' || v === 'powder') && (old.kind === 'mix' || old.kind === 'powder')) { F.plan.base = old.base; F.plan.tweak = old.tweak; } }
        else if (name === 'source') { F.source = v; F.yarn = ''; if (v === 'brought') F.skeins = 0; else F.skeins = 1; }
        else if (name === 'smode') { F.plan.split.mode = v; redrawSplit(); }
        const y = scrollY; viewRuns(route()); scrollTo(0, y); return;
      }
      if ($('#logform') && F?.p) { if (name === 'lkind') F.p.kind = v; else F.p[name] = F.p[name] === v ? '' : v; const y = scrollY; viewRuns(route()); scrollTo(0, y); return; }
      return;
    }
    if (b.dataset.left && F?.p) { const L = new Set(F.p.left || []); L.has(b.dataset.left) ? L.delete(b.dataset.left) : L.add(b.dataset.left); F.p.left = [...L]; const y = scrollY; viewRuns(route()); scrollTo(0, y); return; }
    // dye buttons above a list of recipes, in the Recipes tab or in the picker
    if (b.dataset.find) {
      const inPicker = !!b.closest('.pop'), B = inPicker ? PK : RL, no = b.dataset.find;
      B.dyes = B.dyes.includes(no) ? B.dyes.filter(x => x !== no) : [...B.dyes, no];
      showFound(inPicker); $(`${inPicker ? '.pop' : '.list'} [data-find="${no}"]`).focus({ preventScroll: true }); return;
    }
    if (b.dataset.g) { setWeight(b.dataset.g); $('#r-weight').value = b.dataset.g; return; }
    if (b.dataset.cubey !== undefined) { cubeY = +b.dataset.cubey; ls.set('dc2-cubey', cubeY); viewRecipes(route()); return; }
    if (!a) return;
    e.preventDefault();
    const rerender = () => { const y = scrollY; render(); scrollTo(0, y); };
    switch (a) {
      case 'prep-toggle': { const run = D.run.get(id); if (!run) return; if (!run.plan) { toast('Plan this run first.'); return; } await save({ ...run, prepare: !run.prepare, poured: run.prepare ? {} : run.poured || {} }); toast(run.prepare ? 'Taken out of Prepare.' : 'Sent to Prepare.'); rerender(); break; }
      case 'find-clear': { const inPicker = !!b.closest('.pop'), B = inPicker ? PK : RL; B.q = ''; B.dyes = []; showFound(inPicker); const q = $(inPicker ? '#pick-q' : '#recipe-q'); q.value = ''; q.focus(); break; }
      case 'pick-open': PK ? closePicker() : openPicker(b); break;
      case 'yarn-open': PK ? closePicker() : openYarn(b); break;
      case 'yarn-pick': pickYarn(b.dataset.c); break;
      case 'pick': pickRecipe(DC.parseRid(b.dataset.rid)); break;
      case 'pour': { const run = D.run.get(id); const p = { ...(run.poured || {}) }; p[b.dataset.k] = !p[b.dataset.k]; await save({ ...run, poured: p }); rerender(); break; }
      case 'mix': mixed[b.dataset.k] = !mixed[b.dataset.k]; ls.set('dc2-mixed', mixed); rerender(); break;
      case 'mix-clear': mixed = {}; ls.set('dc2-mixed', mixed); rerender(); break;
      case 'dye-add': { const w = b.dataset.which; const tgt = w === 're' ? RE.dyes : $('#logform') ? F.p[w] : F.plan[w]; const used = new Set([...Object.keys(tgt), ...(w === 'tweak' && F?.plan ? Object.keys(F.plan.base) : [])]); const next = DYES.find(d => !used.has(d.no)); if (next) tgt[next.no] = w === 'tweak' ? 0.05 : 0.1; w === 're' ? viewRecipes(route()) : (() => { const y = scrollY; viewRuns(route()); scrollTo(0, y); })(); break; }
      case 'dye-del': { const w = b.dataset.which; const tgt = w === 're' ? RE.dyes : $('#logform') ? F.p[w] : F.plan[w]; delete tgt[b.dataset.no]; w === 're' ? viewRecipes(route()) : (() => { const y = scrollY; viewRuns(route()); scrollTo(0, y); })(); break; }
      case 'split-on': F.plan.split = { mode: 'random', repeats: 3, min: 3, max: 9, balance: true, seed: Date.now() % 1e9, mPer100: YARN[F.yarn]?.m || 0, sections: [], weighed: [] }; redrawSplit(); { const y = scrollY; viewRuns(route()); scrollTo(0, y); } break;
      case 'split-off': F.plan.split = null; { const y = scrollY; viewRuns(route()); scrollTo(0, y); } break;
      case 'split-draw': F.plan.split.seed = (F.plan.split.seed * 16807 + 7) % 2147483647; redrawSplit(); { const y = scrollY; viewRuns(route()); scrollTo(0, y); } break;
      case 'plan-save': await savePlan(!!b.dataset.prep); break;
      case 'pass-save': await savePass(D.run.get(id)); break;
      case 'pass-delete': { const run = D.run.get(id); const pid = F.editing; await save({ ...run, passes: (run.passes || []).filter(x => x !== pid) }); await drop(pid); F = null; toast('Pass deleted.'); go('runs', id); break; }
      case 'drop-plan': { const run = D.run.get(id); await save({ ...run, plan: null, prepare: false, poured: {} }); rerender(); break; }
      case 'finish': { const run = D.run.get(id); await save({ ...run, finished: true, state: 'done', prepare: false }); toast('Marked finished.'); rerender(); break; }
      case 'reopen': { const run = D.run.get(id); await save({ ...run, finished: false, state: 'open' }); rerender(); break; }
      case 'reject': { const run = D.run.get(id); await save({ ...run, rejected: !run.rejected }); rerender(); break; }
      case 'delete-run': { const run = D.run.get(id); if (!b.dataset.sure) { b.dataset.sure = '1'; b.textContent = 'Tap again to delete'; return; } for (const pid of run.passes || []) await drop(pid); await drop(id); toast('Run deleted.'); go('runs'); break; }
      case 'split-run': await splitRun(D.run.get(id), b); break;
      case 'save-result': { const run = D.run.get(id); const m = resultMix(run); await save({ _id: 'recipe:' + DC.ridOf(m), type: 'recipe', dyes: m }); toast('Saved as ' + nameOf(m) + '.'); rerender(); break; }
      case 'plan-with': ls.set('dc2-prefill', { kind: 'mix', base: DC.parseRid(b.dataset.rid) }); F = null; go('runs', 'new'); break;
      case 'plan-cw': { const c = cwById(id); ls.set('dc2-prefill', { cw: { id: c.id, name: c.name, slots: c.slots } }); F = null; go('runs', 'new'); break; }
      case 'tweak': ls.set('dc2-tweak', DC.parseRid(b.dataset.rid)); RE = null; go('recipes', 'new'); break;
      case 'save-recipe': { const d = DC.parseRid(b.dataset.rid); await save({ _id: 'recipe:' + b.dataset.rid, type: 'recipe', dyes: d }); toast('Saved.'); rerender(); break; }
      case 'del-recipe': await drop(id); toast('Removed.'); rerender(); break;
      case 're-save': { const d = DC.clean(RE.dyes); const rid = DC.ridOf(d); await save({ _id: 'recipe:' + rid, type: 'recipe', dyes: d }); RE = null; toast('Saved ' + nameOf(d) + '.'); go('recipes', 'r:' + rid); break; }
      case 'ce-save': await saveCw(); break;
      case 'del-cw': if (!b.dataset.sure) { b.dataset.sure = '1'; b.textContent = 'Tap again to delete'; return; } await drop(id); go('recipes', 'colourways'); break;
      case 'sk': { const c = b.dataset.c; await setStock(c, stockOf(c) + +b.dataset.d); const pos = scrollY; viewYarn(); scrollTo(0, pos); break; }
      case 'runs-for': runQuery = b.dataset.q; go('runs'); break;
      case 'export': await doExport(); break;
      case 'copy': try { await navigator.clipboard.writeText(await Store.exportAll()); ls.set('dc2-last-export', new Date().toISOString()); toast('Copied. Paste it into a text file and save it as .json.'); } catch (err) { toast('Copying was blocked by the browser.'); } break;
      case 'sync-on': { const url = $('#sync-url').value.trim(); if (!/^https?:\/\//.test(url)) { toast('Enter the full address, starting with http:// or https://'); return; } ls.set('dc2-sync', url); startSync(url); break; }
      case 'sync-off': Store.sync(null); ls.set('dc2-sync', ''); syncState = 'Not syncing.'; setMsg(); break;
    }
  });

  async function doExport() {
    const text = await Store.exportAll();
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type: 'application/json' })); a.download = 'dye-calculator-' + today() + '.json';
    document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
    ls.set('dc2-last-export', new Date().toISOString()); toast('Exported. Check your downloads.');
  }

  async function savePlan(toPrep) {
    const p = JSON.parse(JSON.stringify(F.plan));
    p.base = DC.clean(p.base); p.tweak = DC.clean(p.tweak);
    if ((p.kind === 'mix' || p.kind === 'powder') && !Object.keys(DC.add(p.base, p.tweak)).length) { toast('Add at least one dye.'); return; }
    if (p.kind === 'colourway' && !p.cw) { toast('Choose a colourway.'); return; }
    if (p.kind === 'gradient' && !(p.gradient.steps.length && p.gradient.g > 0)) { toast('Enter the steps and the yarn per step.'); return; }
    if (p.kind !== 'colourway') p.split = null;
    if (p.kind !== 'gradient') delete p.gradient;
    const weight = p.kind === 'gradient' ? p.gradient.g * p.gradient.steps.length : num(F.weight);
    if (!(weight > 0)) { toast('Enter the yarn weight.'); return; }
    if (F.isNew) {
      if (F.source === 'stock' && F.yarn && F.skeins > DC.toDye(stockOf(F.yarn), retainOf(F.yarn))) { toast('Only ' + DC.toDye(stockOf(F.yarn), retainOf(F.yarn)) + ' skeins of that yarn to dye.'); return; }
      const run = { _id: Store.newId('run'), type: 'run', created: new Date().toISOString(), plan: p, passes: [], splitFrom: null, weight, source: F.source, owner: F.source === 'brought' ? F.owner.trim() : '', yarn: F.yarn, yarnText: F.source === 'brought' ? F.yarnText.trim() : '', skeins: F.source === 'stock' ? F.skeins : 0, rejected: false, finished: false, prepare: toPrep, poured: {}, notes: F.notes.trim() };
      if (F.yarn) ls.set('dc2-last-yarn', F.yarn);
      await save(run); F = null; toast(toPrep ? 'Planned and sent to Prepare.' : 'Planned.'); go('runs', run._id);
    } else {
      const run = D.run.get(F.runId);
      await save({ ...run, plan: p, weight: lineage(run).length ? run.weight : weight, prepare: toPrep || run.prepare, poured: {} }); F = null; toast('Plan saved.'); go('runs', run._id);
    }
  }
  async function savePass(run) {
    const q = F.p, editing = F.editing;
    const doc = { ...(editing ? D.pass.get(editing) : {}), _id: editing || Store.newId('pass'), type: 'pass', date: q.date || today(), kind: q.kind, base: DC.clean(q.base || {}), tweak: DC.clean(q.tweak || {}), colourway: q.colourway || null, acid: q.acid, temp: q.temp, tempC: q.temp === 'warm' ? q.tempC : '', app: q.app, exhaust: q.exhaust, left: q.exhaust === 'full' ? [] : q.left || [], water: q.exhaust === 'full' ? '' : q.water || '', rinse: q.rinse, notes: (q.notes || '').trim() };
    if (doc.kind !== 'colourway' && !Object.keys(DC.add(doc.base, doc.tweak)).length) { toast('Add the dyes that went in the pot.'); return; }
    await save(doc);
    if (!editing) {
      const first = !lineage(run).length;
      await save({ ...run, passes: [...(run.passes || []), doc._id], plan: null, prepare: false, poured: {} });
      if (first && run.source === 'stock' && run.yarn && run.skeins > 0) { await setStock(run.yarn, stockOf(run.yarn) - run.skeins); toast('Pass saved. ' + run.skeins + ' skein' + (run.skeins > 1 ? 's' : '') + ' taken off stock.'); }
      else toast('Pass saved.');
    } else toast('Pass updated.');
    F = null; go('runs', run._id);
  }
  async function splitRun(run, b) {
    if (!b.dataset.n) { b.dataset.n = '2'; b.outerHTML = `<span class="inline" id="split-ask" style="align-items:center"><label class="field" style="margin:0;max-width:120px"><span>Parts</span><input id="split-n" inputmode="numeric" value="2"></label><button class="btn primary" data-act="split-go" data-id="${esc(run._id)}">Split</button></span>`; return; }
  }
  main.addEventListener('click', async e => {
    const b = e.target.closest('[data-act="split-go"]'); if (!b) return;
    const run = D.run.get(b.dataset.id), n = Math.max(2, Math.min(24, Math.round(num($('#split-n').value))));
    for (let i = 0; i < n; i++) await save({ _id: Store.newId('run'), type: 'run', created: new Date().toISOString(), plan: null, passes: [], splitFrom: { run: run._id, part: i, of: n }, weight: +(run.weight / n).toFixed(1), source: run.source, owner: run.owner, yarn: run.yarn, yarnText: run.yarnText, skeins: 0, rejected: false, finished: false, prepare: false, poured: {}, notes: '' });
    await save({ ...run, finished: true, state: 'done', splitInto: n, prepare: false });
    toast('Split into ' + n + ' runs. Each can get its own next pass.'); render();
  });
  async function saveCw() {
    const slots = []; for (const s of CE.slots) { if (!s.name.trim()) continue; const d = recipeByName(s.name, CE.unit); if (!d) { toast('Could not read “' + s.name + '”. Use names like ' + exampleName() + '.'); return; } slots.push({ dyes: d, repeats: s.repeats || 1 }); }
    if (!CE.name.trim()) { toast('Give the colourway a name.'); return; }
    if (!slots.length) { toast('Add at least one colour.'); return; }
    const id = CE.id || 'colourway:' + Date.now().toString(36);
    await save({ _id: id, type: 'colourway', name: CE.name.trim(), slots }); CE = null; toast('Colourway saved.'); go('recipes', id);
  }

  render();
  if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
})();
