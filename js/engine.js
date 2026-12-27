// Dye calculator engine: pure functions, no DOM. Rule numbers refer to the clean-room spec.
(function (root) {
  'use strict';

  const DEFAULTS = {
    main: 0.1,                       // main stock, g per 100 ml (rule 3)
    others: [1, 0.5, 0.05, 0.01],    // other strengths
    minWeigh: 0.1,                   // smallest weighable powder, g
    lo: 10, hi: 100,                 // comfortable volume, ml
    minMl: 1, maxMl: 500,            // never under / never over, ml
    yarn: 100,                       // default yarn weight, g
    dosUnit: 'permille'              // how DOS is shown and typed, also in names
  };

  // ---------- dyes and recipe names (rules 9–11) ----------
  let DYES = [], BYNO = {}, ORDER = [];
  function setDyes(list) {
    DYES = list; BYNO = Object.fromEntries(list.map(d => [d.no, d]));
    const inStock = list.filter(d => d.stock).map(d => d.no);
    ORDER = ['643', '624', '601', ...inStock.filter(n => !['643', '624', '601', '639'].includes(n)), '639'];
  }
  const r6 = v => Math.round(v * 1e6) / 1e6;
  const clean = dyes => {
    const o = {};
    for (const [n, v] of Object.entries(dyes || {})) { const x = r6(+v); if (x > 0) o[n] = x; }
    return o;
  };
  // DOS is always stored in %. It is shown and typed in the unit from Settings (rule 10).
  const DOS_UNITS = { permille: { sign: '‰', perPercent: 10 }, percent: { sign: '%', perPercent: 1 } };
  const units = (dos, unit) => String(r6(dos * DOS_UNITS[unit].perPercent));
  const fromUnits = (v, unit) => r6(v / DOS_UNITS[unit].perPercent);
  function nameOf(dyes, unit) {
    const d = clean(dyes);
    const keys = Object.keys(d).sort((a, b) => idx(a) - idx(b));
    return keys.map(n => (BYNO[n]?.code || 'D' + n) + units(d[n], unit)).join(' ');
  }
  const idx = n => { const i = ORDER.indexOf(n); return i < 0 ? 900 + +n : i; };
  // identity is the mix, never the name (rule 11)
  function ridOf(dyes) {
    const d = clean(dyes);
    return Object.keys(d).sort().map(n => n + ':' + d[n]).join(',');
  }
  function parseRid(rid) {
    const o = {};
    for (const p of String(rid || '').split(',')) { if (!p) continue; const [a, b] = p.split(':'); o[a] = +b; }
    return o;
  }
  // Reads parts such as ['M1', 'C0.5']. Returns null if one is not a letter code and a number.
  function parseParts(parts, perPercent) {
    const byCode = Object.fromEntries(DYES.filter(d => d.code).map(d => [d.code, d.no]));
    const o = {};
    for (const part of parts) {
      const m = part.match(/^([A-Z]+)(\d*\.?\d+)$/), no = m && (byCode[m[1]] || (m[1] === 'K' ? '639' : null));
      if (!no) return null;
      if (+m[2]) o[no] = r6(+m[2] / perPercent);
    }
    return o;
  }
  // Reads a name such as "M1 C2 Y4". Names with underscores (M100_C200) used another unit, so they are
  // refused rather than read as a far stronger or weaker dye.
  const parseName = (name, unit) =>
    parseParts(String(name ?? '').trim().toUpperCase().replace(/,/g, '.').split(/\s+/), DOS_UNITS[unit].perPercent);
  // Names in the old calculator's export: M100_C400_Y200 or Cube_100_400_200, at the given scale.
  const parseOldName = (name, scale) => typeof name !== 'string' ? null
    : parseParts(name.replace(/^Cube_([0-9.]+)_([0-9.]+)_([0-9.]+)$/, 'M$1_C$2_Y$3').split('_'), scale);
  const add = (a, b, k = 1) => {
    const o = { ...a };
    for (const [n, v] of Object.entries(b || {})) o[n] = r6((o[n] || 0) + v * k);
    return clean(o);
  };

  // ---------- amounts (rules 1–8) ----------
  const dyeG = (yarnG, dos) => yarnG * dos / 100;              // rule 1
  const mlOf = (g, strength) => g / strength * 100;            // rule 2
  function strengths(s) {
    const all = [s.main, ...s.others.filter(x => x !== s.main)];
    return all.filter(x => x > 0 && mlOf(s.minWeigh, x) <= s.maxMl + 1e-9); // rule 5
  }
  // how far a volume sits from the comfortable range, as a ratio (0 = inside)
  function dist(ml, s) {
    if (ml >= s.lo && ml <= s.hi) return 0;
    return ml < s.lo ? Math.log(s.lo / ml) : Math.log(ml / s.hi);
  }
  const NEAR = Math.log(1.25); // a near-tie: main stock within 25 % of the best
  function pickStrength(g, s) {                                 // rule 4
    const list = strengths(s);
    if (!(g > 0) || !list.length) return null;
    const score = x => dist(mlOf(g, x), s);
    let best = list[0];
    for (const x of list) {
      const a = score(x), b = score(best);
      if (a < b - 1e-12 || (Math.abs(a - b) < 1e-12 && Math.abs(Math.log(x / s.main)) < Math.abs(Math.log(best / s.main)))) best = x;
    }
    if (list.includes(s.main) && score(s.main) <= score(best) + NEAR) best = s.main;
    return best;
  }
  function amount(g, s, strength) {
    const st = strength || pickStrength(g, s);
    if (!st) return { g, strength: null, ml: 0, warn: g > 0 ? 'none' : '' };
    const ml = mlOf(g, st);
    const warn = ml < s.minMl - 1e-9 ? 'under' : ml > s.maxMl + 1e-9 ? 'over' : '';   // rule 8
    return { g, strength: st, ml, warn };
  }
  // one colour on a yarn weight -> rows per dye, in recipe order
  function colourRows(dyes, yarnG, s) {
    const d = clean(dyes);
    return Object.keys(d).sort((a, b) => idx(a) - idx(b)).map(no => ({ no, dos: d[no], ...amount(dyeG(yarnG, d[no]), s) }));
  }
  // stock to mix for a list of rows (rule 7): one batch per dye and strength
  function batches(rows, s) {
    const m = new Map();
    for (const r of rows) {
      if (!r.strength) continue;
      const k = r.no + '@' + r.strength;
      const b = m.get(k) || { no: r.no, strength: r.strength, need: 0 };
      b.need += r.g; m.set(k, b);
    }
    return [...m.values()].map(b => {
      const powder = Math.max(b.need, s.minWeigh);
      const water = mlOf(powder, b.strength);
      return { ...b, powder, water, warn: water > s.maxMl + 1e-9 ? 'over' : '' };
    }).sort((a, b) => idx(a.no) - idx(b.no) || b.strength - a.strength);
  }

  // ---------- colourways, gradients (rules 18–19) ----------
  function colourwayShares(slots, yarnG, split) {
    // weighed grams win where entered (rule 26), then the split plan's expected grams (rule 25), then repeats (rule 18)
    let base;
    if (split && split.sections && split.sections.length) {
      const exp = splitExpected(split);
      base = slots.map((sl, i) => ({ ...sl, g: exp.grams[i] || 0, from: 'split' }));
    } else {
      const tot = slots.reduce((a, x) => a + (+x.repeats || 0), 0) || 1;
      base = slots.map(sl => ({ ...sl, g: yarnG * (+sl.repeats || 0) / tot, from: 'repeats' }));
    }
    const w = (split && split.weighed) || [];
    return base.map((x, i) => (+w[i] > 0 ? { ...x, g: +w[i], from: 'weighed' } : x));
  }
  function gradientRows(no, steps, yarnG, s) {
    const rows = steps.filter(x => x > 0).map(dos => ({ no, dos, ...amount(dyeG(yarnG, dos), s) }));
    return { rows, total: rows.reduce((a, r) => a + r.g, 0), yarn: yarnG * rows.length };
  }

  // ---------- splits (rules 23–26) ----------
  function rng(seed) {                    // mulberry32, so a saved draw can be redrawn exactly
    let a = seed >>> 0;
    return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  }
  const skeinLength = (g, mPer100) => g * mPer100 / 100;       // rule 24
  function drawSplit(p) {
    // p: {skeinG, mPer100, colours (count), mode:'equal'|'random', repeats, min, max, balance, seed}
    const L = skeinLength(p.skeinG, p.mPer100), n = Math.max(1, p.colours | 0), out = [];
    if (!(L > 0)) return [];
    if (p.mode === 'equal') {
      const reps = Math.max(1, p.repeats | 0), len = L / (n * reps);
      for (let r = 0; r < reps; r++) for (let c = 0; c < n; c++) out.push({ c, m: len });
      return out;
    }
    const lo = Math.max(0.1, Math.min(p.min, p.max)), hi = Math.max(p.min, p.max), R = rng(p.seed || 1);
    if (p.balance) {
      // whole rounds only: every colour gets k sections whose lengths add up to the same total
      const target = L / n, mean = (lo + hi) / 2;
      let k = Math.round(target / mean);
      k = Math.max(Math.ceil(target / hi - 1e-9), Math.min(Math.floor(target / lo + 1e-9), k), 1);
      const cols = [];
      for (let c = 0; c < n; c++) {
        let xs = Array.from({ length: k }, () => lo + R() * (hi - lo));
        for (let it = 0; it < 20; it++) {           // scale to the target, keep inside the range
          const sum = xs.reduce((a, x) => a + x, 0), free = xs.filter(x => x > lo + 1e-9 && x < hi - 1e-9).length || k;
          const d = (target - sum) / free;
          if (Math.abs(target - sum) < 1e-6) break;
          xs = xs.map(x => Math.min(hi, Math.max(lo, x + ((x > lo + 1e-9 && x < hi - 1e-9) || free === k ? d : 0))));
        }
        cols.push(xs);
      }
      for (let r = 0; r < k; r++) for (let c = 0; c < n; c++) out.push({ c, m: cols[c][r] });
      return out;
    }
    let used = 0, i = 0;
    while (used < L - 1e-9 && out.length < 5000) {
      let m = lo + R() * (hi - lo);
      if (used + m > L) m = L - used;           // last section trimmed to fit
      out.push({ c: i % n, m }); used += m; i++;
    }
    return out;
  }
  function splitExpected(p) {
    const L = skeinLength(p.skeinG, p.mPer100), n = p.colours | 0, metres = new Array(n).fill(0);
    for (const s of p.sections || []) metres[s.c] += s.m;
    const grams = metres.map(m => L ? m / L * p.skeinG : 0);   // rule 25
    return { length: L, metres, grams, shares: grams.map(g => p.skeinG ? g / p.skeinG : 0) };
  }

  // ---------- runs (rules 12–17) ----------
  // a pass's mix: its base recipe plus the tweak (solid or powder); a colourway pass has no single mix
  const passMix = p => p.kind === 'colourway' ? {} : add(p.base || {}, p.tweak || {});
  function runMix(passes) { return passes.reduce((a, p) => add(a, passMix(p)), {}); }   // rule 14

  // ---------- yarn ----------
  function superwash(comp) {                                                   // rule 22
    const t = String(comp || '').toLowerCase()
      .replace(/non[\s-]*super\s*wash/g, 'untreated').replace(/super\s*wash|\bsw\b/g, 'superwash');
    const sw = /superwash|easy ?wash/.test(t);
    if (!sw) return 'no';
    // part superwash when another animal fibre is listed without superwash in front of it
    const parts = t.split(/\d+\s*%/).map(x => x.trim()).filter(Boolean);
    const animal = /(wool|merino|alpaca|mohair|cashmere|yak|bfl|bluefaced|camel|angora|silk)/;
    const notSw = parts.filter(x => animal.test(x) && !/superwash|easy ?wash/.test(x) && !/silk/.test(x));
    return notSw.length ? 'part' : 'yes';
  }
  const toDye = (skeins, retain) => Math.max(0, (skeins | 0) - (retain && skeins > 0 ? 1 : 0));  // rule 20

  // ---------- import from the old app's export (spec: Data) ----------
  // returns plain records in this app's shapes; ids are stable so a second import replaces, not duplicates
  function importOld(data, builtins) {
    if (!data || data.app !== 'dye-calculator') throw new Error('not-old-export');
    const known = new Map();                       // rid -> dyes, for resolving names
    for (const d of builtins || []) known.set(ridOf(d), d);
    const oldDyes = r => {
      if (r && r.d && Object.keys(r.d).length) return clean(r.d);
      const o = {}, M = { m: '643', c: '624', y: '601', k: '639' };
      for (const k in M) if (+r?.[k]) o[M[k]] = +r[k];
      return clean(o);
    };
    const recipes = [], colourways = [], runs = [], passes = [], stock = [], warnings = [];
    for (const [key, r] of Object.entries(data.recipes || {})) {
      const d = oldDyes(r);
      if (!Object.keys(d).length) { warnings.push('Recipe ' + (r.name || key) + ' has no dyes and was skipped.'); continue; }
      known.set(ridOf(d), d);
      recipes.push({ _id: 'recipe:' + ridOf(d), type: 'recipe', dyes: d, from: 'old:' + key });
    }
    const byName = name => {
      if (!name) return null;
      const a = parseOldName(name, 1000), b = parseOldName(name, 10);
      if (a && known.has(ridOf(a))) return a;
      if (b && known.has(ridOf(b))) return b;
      return a;
    };
    for (const [key, c] of Object.entries(data.colourways || {})) {
      const slots = [];
      for (const sl of c.slots || []) {
        if (!sl || !sl.r) continue;
        const d = byName(sl.r);
        if (!d) { warnings.push('Colourway ' + c.name + ': could not read recipe ' + sl.r + '.'); continue; }
        slots.push({ dyes: d, repeats: +sl.n || 0 });
      }
      if (slots.length) colourways.push({ _id: 'cw:old-' + key, type: 'colourway', name: String(c.name || key), slots: slots.slice(0, 6) });
    }
    const APP = { imm: 'immersion', low: 'low', dip: 'dip', pour: 'pour' };
    for (const [key, r] of Object.entries(data.runs || {})) {
      const pid = 'pass:old-' + key, rid = 'run:old-' + key;
      const pass = { _id: pid, type: 'pass', date: r.day || '', acid: r.acid || '', temp: r.temp || '', tempC: r.tempC ? +r.tempC || '' : '',
        app: APP[r.app] || '', exhaust: r.exh || '', left: Array.isArray(r.left) ? r.left.map(String) : [], water: r.water || '',
        rinse: r.rin || '', notes: '' };
      if (r.type === 'cw') {
        const slots = (r.slots || []).filter(x => x && x.r).map(x => ({ dyes: byName(x.r) || {}, repeats: +x.n || 0 })).filter(x => Object.keys(x.dyes).length);
        Object.assign(pass, { kind: 'colourway', colourway: { name: String(r.cw || r.name || ''), slots } });
      } else {
        const d = Object.keys(r.d || {}).length ? clean(r.d) : (r.rid ? parseRid(r.rid) : byName(r.name) || {});
        let base = r.startRid ? parseRid(r.startRid) : (byName(r.start) || d);
        let tweak = add(d, base, -1);
        if (Object.values(add({}, add(base, d, -1))).some(v => v > 0)) { base = d; tweak = {}; } // lowered dyes: keep the mix as the base
        Object.assign(pass, { kind: r.app === 'speck' ? 'powder' : 'mix', base, tweak });
      }
      passes.push(pass);
      const src = r.src === 'brought' ? 'brought' : 'stock';
      runs.push({ _id: rid, type: 'run', passes: [pid], splitFrom: null, weight: +r.g || 0, source: src, owner: r.owner || '',
        yarn: r.yarn || '', yarnText: r.other || '', skeins: src === 'stock' ? (+r.skeins || 0) : 0, rejected: false,
        notes: r.notes || '', state: 'done', created: r.day || '' });
    }
    for (const [key, x] of Object.entries(data.stock || {})) {
      const code = x.code || key.replace(/^s/, '');
      stock.push({ _id: 'stock:' + code, type: 'stock', code, skeins: Math.max(0, +x.skeins || 0), retain: x.keep !== false });
    }
    let settings = null;
    if (data.settings) {
      const s = data.settings, n = v => (isFinite(+v) && +v > 0 ? +v : undefined);
      const others = String(s.dil || '').split(',').map(x => +x.trim()).filter(x => x > 0);
      settings = { _id: 'settings', type: 'settings', main: n(s.strength), minWeigh: n(s.minWeigh), yarn: n(s.yarn), minMl: n(s.minMl),
        lo: n(s.lo), hi: n(s.hi), maxMl: n(s.maxMl), others: others.length ? others : undefined };
      for (const k in settings) if (settings[k] === undefined) delete settings[k];
    }
    return { recipes, colourways, runs, passes, stock, settings, warnings };
  }

  // ---------- on-screen colour guess (never shown as accurate) ----------
  function mixColour(dyes) {
    const d = clean(dyes); let r = 1, g = 1, b = 1, any = false;
    for (const [no, dos] of Object.entries(d)) {
      const hex = BYNO[no]?.hex; if (!hex) continue; any = true;
      const k = Math.min(2.2, Math.sqrt(dos) * 1.4);
      const c = [1, 3, 5].map(i => 0.12 + 0.88 * parseInt(hex.substr(i, 2), 16) / 255);
      r *= c[0] ** k; g *= c[1] ** k; b *= c[2] ** k;
    }
    if (!any) return '#f4f2ee';
    const h = v => Math.round(Math.min(1, v) * 255).toString(16).padStart(2, '0');
    return '#' + h(r) + h(g) + h(b);
  }

  root.DC = { DEFAULTS, setDyes, get DYES() { return DYES; }, get BYNO() { return BYNO; }, get ORDER() { return ORDER; },
    clean, nameOf, ridOf, parseRid, parseName, add, DOS_UNITS, units, fromUnits, idx,
    dyeG, mlOf, strengths, pickStrength, amount, colourRows, batches,
    colourwayShares, gradientRows, rng, skeinLength, drawSplit, splitExpected,
    passMix, runMix, superwash, toDye, importOld, mixColour };
})(typeof window !== 'undefined' ? window : globalThis);
