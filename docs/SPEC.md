# Dye calculator spec

Agreed 20 December 2026. "She" is the owner, a hand-dyer. "The old app" is the single-file app this one replaced.

What the dye calculator must do, the rules it must follow and the data it keeps. It says nothing about screens: those are in [DESIGN.md](DESIGN.md). It holds for the web app and the Android app alike.

## Jobs

Six jobs, in roughly the order they happen. Each names where it happens, because that decides how much attention and how many free hands she has.

| Job | Where | What she needs |
| --- | --- | --- |
| Plan a dye run | Workbench, tablet or desktop | For a yarn weight: grams of dye, ml to use and which stock to mix, per dye. Works for one dye (quick DOS), a recipe, a colourway or a gradient. The recipe can be tweaked before dyeing (e.g. C0.5 or JB0.5 for depth). |
| Prepare the colours | Workbench, next to the pot | Measure each dye’s stock into the final colour, ready to pour. Mix fresh stock only when needed: grams of powder into ml of water, never below the smallest weighable amount. A checklist of what’s been mixed, which matters when preparing 7 colours at once. |
| Log a run | At the pot, then after rinsing | Record each pass in a few taps. Add passes later as the yarn develops, and finish a pass later (rinse result). |
| Look up how a colour was made | Anywhere | From a recipe, colourway or yarn: its runs, process and outcome. |
| Manage yarn | Desktop | Skeins per yarn, retained samples, filters by weight, composition, superwash and skein size. Yarn someone brings her doesn’t touch stock. |
| Split a skein | While planning: workbench or desktop | Plan how a skein is divided into colour sections before dyeing: how many colours, how many repeats, and whether sections are all the same length or random lengths within a range (e.g. 6 colours, each section 3–9 m). Shows the metres of every section and the expected grams per colour, so she can weigh the split sections afterwards and check each colour’s share. |

Picking a starting colour isn’t a job here: it happens with the physical swatches.

## Rules

These hold whatever the screens look like.

**Amounts**

1. DOS (depth of shade) is grams of dye per 100 g of dry yarn. Dye g = yarn g × DOS % ÷ 100.
2. Stock strength is grams of dye per 100 ml of water, so ml to use = dye g ÷ strength × 100.
3. Settings (her values): main stock 0.1 %; other strengths 1, 0.5, 0.05 and 0.01 %; smallest weighable amount 0.1 g; comfortable volume 10–100 ml; never under 1 ml; never over 500 ml; default yarn weight 100 g; DOS shown in ‰.
4. Each dye amount uses the strength whose volume lands closest to the comfortable range. Ties and near-ties go to the main stock.
5. A strength is skipped if mixing the smallest weighable amount would need more water than “never over”.
6. Every strength is mixed straight from powder, never by diluting a stronger stock.
7. Stock to mix = max(dye needed, smallest weighable amount) as powder, into powder ÷ strength × 100 ml of water. The same dye at two strengths is two separate batches.
8. Warn when an amount ends up under “never under” or over “never over”.

**Recipes and runs**

9. A recipe is its mix: a set of in-stock dyes, each with a DOS %. Changing any DOS makes a different recipe.
10. The name is always generated, never typed: each dye’s letter code plus its DOS in ‰ (per mille), in the order M, C, Y, the other dyes, then JB, with a space between. This is how her physical swatches are labelled. 1 ‰ is 0.1 %, or 1 g of dye per kg of yarn, which is 100 ml of the main 0.1 % stock per 100 g of yarn. M1 C2 Y4 is 0.1 % Magenta, 0.2 % Turquoise and 0.4 % Sun Yellow. A setting switches between DOS ‰ and DOS %, for names and for every DOS shown or typed: in % the same recipe is M0.1 C0.2 Y0.4. DOS is always stored in %, and stock strengths are always given in %. A typed name is read in the chosen unit. Names with underscores (M100_C200) are from an earlier format in another unit, and are refused.
11. A recipe’s identity is its mix, not its name, so changing the naming format never loses runs.
12. A dye run is the finished dyed yarn, together with every pass in the dye pot that went into it.
13. A pass dyes the yarn with one mix (a solid), with a colourway, or with dry dye powder (speckling). Most runs have one pass. Some have several: the cube was made by dyeing all the magenta shades, cutting the strands apart, dyeing the turquoise shades, then the yellow shades.
14. A run’s colour is the sum of its passes, per dye (assuming each pass exhausted). That sum is a recipe that recreates the colour in one pass: the cube’s 200+ colours each took three passes, but each is remade by mixing three dyes at once. A pass that didn’t exhaust still counts its full recipe, and flags that recipe as not exhausting, with the yarn it was on (superwash or not) and the dyes left, so planning a later run with it shows the warning (it may need more water, urea, or a different yarn).
15. Planning a pass often starts from a recipe and tweaks it from experience, e.g. adding C0.5 or JB0.5 for depth. The pass keeps the base recipe and the tweak.
16. When yarn is split after a pass, each part becomes its own run and shares the passes before the split. Runs that share passes form a lineage. Example: 7 hanks dyed M0.25 C0.25 Y2, split 7 ways, each hank given a few more passes, ending in 6 new colours that make a colourway. Iterations that were tried and rejected stay in the lineage, marked rejected: they didn’t suit this colourway but may be useful later.
17. The end colours of a lineage can be saved together as a colourway. A colourway dyed as planned is not dyed again afterwards, because dyeing over everything makes the result impossible to reproduce.
18. A colourway is up to six recipes on one skein. Each colour’s share of the yarn is its repeats ÷ the total repeats, unless a split plan sets the lengths (rules 23–26).
19. A gradient is a list of DOS steps for one dye, each step dyed on the same weight of yarn; the total adds up every step.

**Yarn**

20. Retain a sample (on by default per yarn): one skein is held back, so skeins to dye = skeins − 1.
21. A run from her stock offers only yarn with skeins to dye, and can take skeins off stock. A run with yarn brought to her offers any yarn, or free text, and never touches stock.
22. Superwash, non-superwash or part superwash is read from the composition text.

**Splits**

23. A split plan divides one skein into colour sections. She chooses the colours, and either equal lengths with a number of repeats, or random lengths between a shortest and longest length in metres.
24. The skein’s length = skein g × the yarn’s m per 100 g ÷ 100. Equal lengths: each section = skein length ÷ (colours × repeats). Random lengths: sections always follow the same colour order (1, 2 … 6, 1, 2 …), which keeps dyeing and handling the threads manageable. Each gets a random length in the range until the skein is used up, the last section trimmed to fit. “Balance totals” (on by default, can be switched off) keeps each colour’s total length about equal. She can draw again until she likes it.
25. Each colour’s expected grams = its total metres ÷ skein length × skein g. Its share of the yarn is that over the skein g, and the dye amounts for that colour use those grams.
26. After splitting she can enter the weighed grams per colour. The app shows them beside the plan, with the difference, and from then on the dye amounts use the weighed grams.

**Data**

27. Everything she enters can be exported as one plain JSON file and imported again. No account, vendor or subscription is required to keep it. The web app stores it in PouchDB in the browser; the Android app stores the same documents on the device. They sync through CouchDB on her desktop.

## Data

Eight kinds of record. Each is one JSON document, so each can sync on its own later.

| Record | Fields | Notes |
| --- | --- | --- |
| Recipe | dyes: {dye number: DOS %} | Name and identity come from the dyes (rules 10–11). Built-in recipes ship with the app; her own are added. The not-exhausting flag (rule 14) is worked out from its passes, not stored. |
| Colourway | name, slots: up to 6 × {recipe, repeats} | Built-in ones ship with the app. Hers have a name she types. |
| Dye run | passes (in order); split from (an earlier run + which part of its yarn, or none); resulting mix (sum of passes); yarn weight g; whose yarn (stock or brought), owner, yarn or free-text yarn; skeins from stock; rejected (tried, not used); notes (including who it was dyed for) | The finished yarn. Runs that share passes form a lineage (rules 12–17). |
| Pass | date; mix, colourway or dry powder (speckling); base recipe + tweak; acid; temperature + °C; application; exhaust, dyes left, water colour; rinse; notes | One time in the dye pot. Belongs to one run, or is shared by the runs split from it. Editable after saving, e.g. to add the rinse result. |
| Split plan | yarn (or skein g + m per 100 g); colours (recipe or colourway slot each); length: equal with repeats, or random with shortest and longest m; sections in order: {colour, m}; weighed g per colour | Made while planning (rules 23–26). A pass that dyes sections uses it. The drawn random lengths are saved, so the plan can be followed and checked later. |
| Yarn stock | yarn code, skeins, retain a sample | Her counts are private: never in this repository. |
| Settings | the values in rule 3 | One per person. |
| Swatch photo | for a recipe: an image | Future. Replaces the on-screen colour guess when present. Added in a batch first, then one at a time. Later maybe a measured colour from an NFC colour-reader pin. |

Process choices on a pass:

- Acid: in the soak water, in the pot with the dye, after adding dye
- Temperature: cold start, lukewarm, warm (50–85 °C)
- Application: immersion, low water, dip, pour, pipette
- Exhausted: fully, partly, not
- Rinse: clear (no colour in the first rinse), slight bleed (some colour, runs clear after soap and rinse), heavy bleed (still colours the water after soap and rinse)

The old app’s export file holds recipes, colourways, runs, stock and settings, and is how data moves into this app. Each old run becomes a run with one pass; a colourway run becomes a run whose pass dyes that colourway.

## Reference data

Shipped inside the app and updated only when a source changes.

| Data | Source | Size |
| --- | --- | --- |
| Jacquard acid dyes: number, name, in stock, pure or mix, Colour Index, wash and light fastness | Jacquard dyes.xlsx, Colors sheet | 48 dyes, 19 in stock |
| Letter codes for in-stock dyes | Y 601, BY 602, BO 604, DO 606, P 608, BG 610, V 614, HF 620, SB 621, SP 622, BB 623, C 624, RB 625, NB 626, T 631, SG 638, JB 639, FY 640, M 643 | 19 |
| Cube recipes from Magenta, Turquoise and Sun Yellow, plus pastels and JB5 | Jacquard dyes.xlsx, dye recipes and DOS (2) sheets | 6×6×6 grid |
| Colourways 1_1 to 7_6 | Jacquard dyes.xlsx, Color ways sheet | 42 |
| CWC yarns: code, name, m per 100 g, skein g, composition, weight | CWC yarns 2026.xlsx plus the July 2026 price list | about 370 |

Swatch colours for dyes and recipes are on-screen guesses until real swatch photos exist.
