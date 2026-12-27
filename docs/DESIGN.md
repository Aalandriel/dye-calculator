# Design

Agreed with the owner in December 2026, after several mocks. Applies to both apps; Android expresses it through Material 3.

## Structure

Four places, plus a small menu for settings and data. A bottom bar on phones, a top bar on desktop, a rail or top bar on tablets.

- **Runs**: every run in three groups. *To dye* is planned, without dates. *Open* has something still to do: a rinse result, a next pass, parts of a split waiting for their own pass. *Finished* is the rest. Any run can be opened at any time to log, plan, finish, split or reopen. Steps can be hours apart, so nothing forces an order.
- **Prepare**: its own place. Runs ticked in Runs wait here until they go into the pot. First the stock to mix for all of them together, then each run's amounts to pour, each with a tick.
- **Recipes**: the cube, her own recipes and the colourways, each with the runs that used it.
- **Yarn**: stock per yarn.

On a wide screen, Runs and Recipes show the list beside the open item.

## Tried and rejected: don't bring these back

- One run card that flips between plan, pour and log, or separate Plan, Prepare and Log places. Too linear: several runs are in progress at once.
- A studio board with physical stages and planned dye days. "I'm not making a studio planner."
- Prepare tucked under the run list.
- A dashboard of statistics, or dialogs as the main way of working.

## Look

- Light only. White and cool grey with one accent, the purple of the marker on her swatch bobbins. The colours are the variables at the top of `css/app.css`, and `Theme.kt` on Android.
- The system font, with digits of equal width. The amount to pour is the largest thing on the screen, readable at arm's length.
- A swatch is a white card bobbin with a colour window. The window must be able to hold a photo later. Never present screen colours as accurate.
- The owner wants real-object (skeuomorphic) touches, in the spirit of a dye journal: paper, a cloth spine, and swatches that look like yarn wound on a card, not fabric. They must never make the amounts harder to read. The exact look is being worked out in the design canvas (December 2026).
- Runs hint at library catalogue cards, lightly.
- Touch targets at least 48 px, 56 px where she ticks off what she has poured: hands may be wet or gloved. Chips and steppers before typing.
- Motion only shows a change of state, 150 to 200 ms.

## Words

Use hers: DOS, stock, exhaust, recipe, colourway, dye run, pass, split, lineage. English, with a decimal point (0.5 %). DOS is in ‰ unless she switches it to % in Settings; stock strengths are always in %. Warnings say what is wrong in plain words.
