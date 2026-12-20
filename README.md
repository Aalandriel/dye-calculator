# Dye calculator

A calculator and dye log for hand-dyeing yarn with acid dyes: grams of dye and ml of stock for a recipe, colourway or gradient at any yarn weight, skein splits, and a record of every dye run and pass.

It is a static web app with no server. Your data stays in your own browser (PouchDB) and can be exported and imported as one plain JSON file. Sync with your own CouchDB server can be switched on later.

## Run it

Open it from its GitHub Pages address, or serve this folder with any static file server (for example `python3 -m http.server`) and open `http://localhost:8000`.

## Contents

- `js/engine.js`: the dye maths, recipe names, skein splits and the importer for the old app's export. No DOM.
- `js/store.js`: storage (PouchDB), export and import.
- `data/ref.json`: reference data: a starter set of acid dyes, cube recipes, built-in colourways and the CWC yarn list (no prices).
- `vendor/`: PouchDB 9.0.0 (Apache 2.0), shipped here so the app never loads code from another site.

## Licence

GNU GPL 3.0, see `LICENSE`. PouchDB in `vendor/` is Apache 2.0, which is compatible with GPL 3.0.
