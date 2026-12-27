# Dye calculator

A calculator and dye log for hand-dyeing yarn with acid dyes: grams of dye and ml of stock for a recipe, colourway or gradient at any yarn weight, skein splits, and a record of every dye run and pass.

It is a static web app with no server. Your data stays in your own browser (PouchDB) and can be exported and imported as one plain JSON file. Sync with your own CouchDB server can be switched on later.

## Run it

Open it from its GitHub Pages address, or serve this folder with any static file server (for example `python3 -m http.server`) and open `http://localhost:8000`.

## How it works

- **Runs**: every dye run as To dye, Open or Finished. Plan a run from a recipe (with a tweak), a colourway (optionally split into sections), a gradient, or dry powder. Log passes whenever they happen, add the rinse result later, split the yarn into parts that each get their own next pass.
- **Prepare**: runs you send here wait until they go into the pot. It adds up the stock to mix for all of them, then lists each run's amounts to pour.
- **Recipes**: every recipe in one list, found by typing or by tapping dyes, with a chart for each pair of dyes; the M/C/Y cube; colourways. Each shows the runs that used it.
- **Yarn**: skeins per yarn, with one kept as a sample unless you switch that off.
- **Settings**: stock strengths and volumes, JSON export and import (also reads the old dye calculator's export), optional sync with your own CouchDB.

## Publish on GitHub Pages

Repository Settings > Pages > Build and deployment: Deploy from a branch, branch `main`, folder `/ (root)`. The app then lives at `https://<user>.github.io/dye-calculator/`.

## Contents

- `js/engine.js`: the dye maths, recipe names, skein splits and the importer for the old app's export. No DOM.
- `js/store.js`: storage (PouchDB), export and import.
- `js/app.js`: the screens.
- `css/app.css`, `index.html`, `manifest.webmanifest`, `sw.js`: page, styles, install and offline support.
- `fonts/`: Libre Caslon Text and Kalam, both under the SIL Open Font License (licence texts beside them).
- `img/`: the paper, cloth, bobbin and yarn drawn on the screens.
- `data/ref.json`: reference data: a starter set of acid dyes, cube recipes, built-in colourways and the CWC yarn list (no prices).
- `vendor/`: PouchDB 9.0.0 (Apache 2.0), shipped here so the app never loads code from another site.

## Working on it

`CLAUDE.md` has the rules and commands, for people as well as for Claude Code. `docs/` has the product brief, design, spec, decisions and what comes next. A native Android app is planned for later; its first stage is parked on a branch.

## Licence

GNU GPL 3.0, see `LICENSE`. PouchDB in `vendor/` is Apache 2.0, which is compatible with GPL 3.0.
