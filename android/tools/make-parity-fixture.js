// Runs the web app's own engine over many cases and saves the answers, so the
// Kotlin port can be checked against them. Run from anywhere: node make-parity-fixture.js
'use strict';
const fs = require('fs'), path = require('path');
const repo = path.join(__dirname, '../..');
require(path.join(repo, 'js/engine.js'));
const DC = globalThis.DC, ref = JSON.parse(fs.readFileSync(path.join(repo, 'data/ref.json')));
DC.setDyes(ref.dyes);

const S = DC.DEFAULTS, R = DC.rng(20261227);
const pick = a => a[Math.floor(R() * a.length)], between = (a, b) => a + R() * (b - a);
const inStock = ref.dyes.filter(d => d.stock).map(d => d.no);
const mixes = [...ref.recipes];
for (let i = 0; i < 150; i++) {
  const m = {};
  for (let k = 0; k < 1 + Math.floor(R() * 4); k++) m[pick(inStock)] = +between(0.0005, 4).toFixed(pick([1, 2, 3, 4]));
  mixes.push(m);
}
const settings = [S, { ...S, main: 0.5, others: [1, 0.1] }, { ...S, minWeigh: 0.01, lo: 5, hi: 50, maxMl: 250 }];
const out = {
  settings,
  recipes: mixes.map(m => ({ mix: m, id: DC.ridOf(m), colour: DC.mixColour(m), names: Object.fromEntries(Object.keys(DC.DOS_UNITS).map(unit => {
    const name = DC.nameOf(m, unit);
    return [unit, { name, parsed: DC.ridOf(DC.parseName(name, unit) || {}) }];
  })) })),
  typed: ['m1 c2 y4', ' M0,5  JB.5 ', 'K1', 'M1', 'M0 C1', 'M100_C400', 'M1_C2', 'M1C2', 'M', 'M1.2.3', 'M1.', '5', 'XX1', '1_1', ''].map(text => {
    const mix = DC.parseName(text, 'permille');
    return { text, id: mix && DC.ridOf(mix) };
  }),
  sums: Array.from({ length: 60 }, () => { const p = [pick(mixes), pick(mixes), pick(mixes)]; return { passes: p, id: DC.ridOf(DC.runMix(p.map(base => ({ kind: 'mix', base })))) }; }),
  amounts: Array.from({ length: 400 }, () => {
    const si = Math.floor(R() * settings.length), mix = pick(mixes), yarn = pick([1, 5, 20, 50, 100, 250, 1000, 3000]);
    const rows = DC.colourRows(mix, yarn, settings[si]);
    return { si, mix, yarn, rows, batches: DC.batches(rows, settings[si]) };
  }),
  gradients: [1, 20, 100].map(yarn => ({ no: '624', steps: [0.8, 0.4, 0, 0.1, 0.025], yarn, ...pickTotals(DC.gradientRows('624', [0.8, 0.4, 0, 0.1, 0.025], yarn, S)) })),
  colourways: ref.colourways.map(c => ({ slots: c.slots, g: DC.colourwayShares(c.slots, 100).map(x => x.g) })),
  splits: Array.from({ length: 120 }, (_, i) => {
    const p = { skeinG: pick([20, 50, 100]), mPer100: pick([70, 225, 400, 800]), colours: 1 + Math.floor(R() * 7), mode: i % 4 ? 'random' : 'equal',
      repeats: 1 + Math.floor(R() * 6), min: pick([1, 3, 5]), max: pick([6, 9, 14]), balance: i % 2 === 0, seed: 1 + Math.floor(R() * 2147483646) };
    p.sections = DC.drawSplit(p);
    return { ...p, grams: DC.splitExpected(p).grams };
  }),
  superwash: [...new Set(ref.yarns.map(y => y[4]))].map(t => ({ t, sw: DC.superwash(t) }))
};
function pickTotals(g) { return { total: g.total, totalYarn: g.yarn }; }
fs.writeFileSync(path.join(repo, 'android/core/src/test/resources/parity.json'), JSON.stringify(out));
