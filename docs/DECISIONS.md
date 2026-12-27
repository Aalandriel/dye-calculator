# Decisions

What the owner has decided, and how the code settled points the spec leaves open. Change the first list only with her.

## Hers

- No Excel version; the apps replace the workbook.
- The app must not depend on a Claude account or any subscription, for her or for people she shares it with. The web app is static files on GitHub Pages.
- This repository is public, under GPL 3.0. Dyes, recipes, colourways and the yarn list may be in it. Prices, her skein counts and anything about people may not.
- Recipe names give the DOS in ‰, as on her physical swatches: M1 C2 Y4. They are generated, never typed as free text. A setting switches names and DOS between ‰ and % (27 December 2026; before that, names used thousandths of a percent).
- The web app comes first, on phone and tablet too. The native Android app is parked until she is happy with the web app, and then follows its design (27 December 2026).
- When it comes, the app for phone and tablet is native, not the web page in a wrapper (27 December 2026).
- Data moves between devices through CouchDB on her Windows PC, over her own Wi-Fi. Every device works offline and catches up later. A rented server could replace the PC without changing the apps.
- The Android app is installed directly from this repository's Releases page, not through Google Play.
- She tests on her phone over USB and makes small code edits herself, so the code must stay readable and the project must open in Android Studio on Windows.
- Yarn that isn't on the supplier's list is free text on a run. Swatch photos come later: a batch first, then one at a time.

Assumed, not confirmed by her: the web app stays as the desktop version once the Android app is there.

## Settled in the code

- **Strength pick**: closest to 10–100 ml. Ties go to the strength closest to the main one. The main stock wins if it is within 25 % of the best.
- **Balanced random split**: whole rounds only, so every colour gets the same number of sections and an equal total. Draws are repeatable from a saved seed.
- **Identity**: a recipe's id is its sorted `dye:DOS` pairs, so `recipe:601:0.2,624:0.4`.
- **Split run**: the parent becomes finished with `splitInto`; each part is a new run with `splitFrom {run, part, of}` and shares the earlier passes by reference.
- **"Mixed" ticks** in Prepare belong to the device and don't sync. `poured` ticks are on the run and do.
- **Importing** the same file twice replaces records and never duplicates them.

## Documents

One JSON document per record, the same in both apps. `js/store.js` and `js/app.js` are the reference.

| `_id` | Holds |
| --- | --- |
| `recipe:<id>` | `dyes` |
| `cw:<id>`, type `colourway` | `name`, `slots [{dyes, repeats}]` |
| `run:<id>` | `plan` (`kind`: mix, colourway, gradient or powder), `passes` (ids), `splitFrom`, `splitInto`, `weight`, `source`, `owner`, `yarn`, `yarnText`, `skeins`, `prepare`, `poured`, `finished`, `rejected`, `notes` |
| `pass:<id>` | `kind`, `base`, `tweak` or `colourway`, `date`, `acid`, `temp`, `tempC`, `app`, `exhaust`, `left`, `water`, `rinse`, `notes` |
| `stock:<yarn code>` | `skeins`, `retain` |
| `settings` | the values in rule 3; `dosUnit` is `permille` (the default) or `percent` |

The export file is `{app: "dye-calculator-2", format: 1, docs: [...]}`.
