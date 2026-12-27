# Dye calculator product brief

What the app is for and who it serves. Read it before any design change. "She" is the owner.

## Platform

Two apps with the same rules and data: a web app (the desktop version) and a native Android app (phone and tablet).

## Users

The owner, a hand-dyer of yarn (acid dyes), is the main and for now the only user. She uses it to plan dyes and skein splits, prepare colours, log dye runs and keep track of her yarn stock. She sometimes dyes yarn that others bring her. If it proves valuable she may turn it into a real app for other dyers later (undecided).

## Product Purpose

It replaces a spreadsheet with a calculator that does the fiddly maths: grams of dye and ml of stock for a recipe, colourway or gradient at any yarn weight. It picks a stock strength so each amount lands in a comfortable 10–100 ml where it can, and never under 1 ml. It also remembers what happened at the dye pot, so a colour can be repeated or deliberately shifted next time. Success means she can stand at the pot, read the amounts at a glance, and later find out how a colour was made.

## Positioning

It’s built around her own method. She has a physical 6×6×6 “cube” of dyed swatches from three primaries (643 Magenta, 624 Turquoise, 601 Sun Yellow) that she uses as starting points. Each recipe is named by its dyes and DOS in mg per 100 g of yarn, which is also ml of 0.1 % stock per 100 g (M100_C400_Y200 = 0.1 / 0.4 / 0.2 %). A recipe *is* its dye mix: change the DOS and it becomes a new recipe.

## Operating Context

- Devices: phone, tablet and Windows desktop, all of them. She uses the phone or tablet next to the dye pot (hands may be wet or gloved), the tablet at the workbench, and the desktop for planning and stock.
- She works from dye powder mixed into stock at 0.1 g/100 ml. But will mix stronger solutions for large quantities of yarn or when a high DOS is needed. The smallest amount she can weigh is 0.1 g. Comfortable volumes are 10–100 ml; 1–500 ml is acceptable. Avoid serial dilutions (mixing 1% stock, then diluting to .1%).
- A dye run is the finished yarn plus every pass in the pot that made it. Each pass records its recipe and any tweak with other in-stock dyes (or dry powder for speckling). Runs also record the yarn and weight (1 g for a swatch), whose yarn it is (her stock or brought to her), and process notes:
  - acid: in the soak water, in the pot with the dye, or after adding the dye
  - temperature: cold start, lukewarm, or warm (50–85 °C)
  - application method
  - whether the dye exhausted, which dyes were left and the colour of the water
  - rinse bleeding
- A dye run is one of three kinds: a single colour (a recipe as it is), a succession (a recipe shifted with extra in-stock dyes over several passes, so the result becomes a new recipe), or a colourway (several recipes on one skein). Colourways are not shifted after dyeing, because that means overdyeing everything and the result can’t be reproduced.
- Yarn stock comes from CWC (Chester Wool Company). One skein of each yarn is retained as a reference sample unless she turns that off for the yarn.
- She keeps physical swatches on small card bobbins, each labelled with a code and colour name.

## Capabilities and Constraints

- No vendor lock-in and no subscription, for her or anyone she shares it with. Everything works offline and exports as plain JSON. Sync goes through a CouchDB she runs herself. The data model is in [SPEC.md](SPEC.md).
- Brand-agnostic: acid dyes in general. Her Jacquard dyes are only the starter data.
- Terms she uses:
  - DOS (depth of shade, g of dye per 100 g of yarn)
  - stock, dilution, exhaust, recipe, colourway, dye run, pass, split, lineage
  - Primary color: a dye that only contains a single pigment (e.g. Sun Yellow only contains pigment Yel 49).
  - In-stock dyes: every dye she has, pure or mixed (e.g. 639 Jet Black is a mix). Each has a letter code used in recipe names (M, C, Y, JB, BB, …), and any of them can shift a recipe.
- Undecided: nothing at the moment. Yarn that isn’t from CWC stays free text on a run; swatch photos are added in a batch first, then one at a time.

## Brand Commitments

- Language: English. Decimals use a point (0.5 %).
- She prefers light mode and neutral colours.
- Readable type and a clear information hierarchy matter more than look and feel.
- A slight nod to physical objects is welcome, e.g. a dye run card that hints at an old library or filing-card deck.
- Future: photos of real swatches (on card bobbins) will replace the flat colour squares, so swatch slots must be able to hold an image.

## Evidence on Hand

- `data/ref.json` was built from her dye workbook, her yarn workbook and the supplier's July 2026 price list. Those files hold prices and stock counts, so they stay out of this repository.
- There are no real swatch photos yet. The swatch colours in the app are on-screen guesses; don’t present them as accurate.

## Product Principles

1. The numbers come first: the amounts to weigh and pour must be readable at arm’s length, at a glance.
2. Her method, her words: cube recipes, letter codes and DOS naming. Never generic dye-calculator language.
3. Capture process, not a diary: quick taps over typing, with free text only for what doesn’t fit.
4. Her data is hers: it’s always exportable as plain JSON, with no lock-in.
5. It must work equally well on phone, tablet and desktop.

## Accessibility & Inclusion

Hands may be wet or gloved at the dye pot, so use large touch targets. Readable type, and keep good contrast in light mode.
