# Design

Agreed with the owner in December 2026, after several mocks. Applies to both apps; Android expresses it through Material 3.

## Structure

Four places, plus a small menu for settings and data. In the web app they are tabs on a cloth spine at the left, or on a cloth band at the bottom of a phone.

- **Runs**: every run in three groups. *To dye* is planned, without dates. *Open* has something still to do: a rinse result, a next pass, parts of a split waiting for their own pass. *Finished* is the rest. Any run can be opened at any time to log, plan, finish, split or reopen. Steps can be hours apart, so nothing forces an order.
- **Prepare**: its own place. Runs ticked in Runs wait here until they go into the pot. First the stock to mix for all of them together, then each run's amounts to pour, each with a tick.
- **Recipes**: every recipe in one list, the cube and the colourways, each with the runs that used it. The list has no categories, because it will grow to hundreds of mixes, mostly of two dyes: it is searched by typing or by tapping dyes, and two dyes show a chart of that pair. Plan a run picks from the same list.
- **Yarn**: stock per yarn.

On a wide screen, Runs and Recipes show the list beside the open item.

## Tried and rejected: don't bring these back

- One run card that flips between plan, pour and log, or separate Plan, Prepare and Log places. Too linear: several runs are in progress at once.
- A studio board with physical stages and planned dye days. "I'm not making a studio planner."
- Prepare tucked under the run list.
- A dashboard of statistics, or dialogs as the main way of working.

## Look

- A dye journal, with real-object (skeuomorphic) touches the owner asked for: a paper page, sheets taped in, a purple cloth spine. They must never make the amounts harder to read.
- Light only. Nine colours, the variables at the top of `css/app.css`. Purple, the marker on her swatch bobbins, is the only accent; red means something is missing or gets deleted. Use what is there before adding a colour, text size or corner size.
- Libre Caslon for headings, Kalam for her notes, the system font for the rest, with digits of equal width. Nothing smaller than 14 px. The amount to pour is the largest thing on the screen, readable at arm's length.
- A swatch is yarn wound on a white card bobbin, not fabric. The yarn must be able to become a photo later. Never present screen colours as accurate. The drawings are in `img/`.
- Nothing opened yet: plain words on the page, no sheet of paper.
- Touch targets at least 44 px (48 on Android), 56 px where she ticks off what she has poured: hands may be wet or gloved. Chips and steppers before typing.
- Motion only shows a change of state, 150 to 200 ms.

## Words

Use hers: DOS, stock, exhaust, recipe, colourway, dye run, pass, split, lineage. English, with a decimal point (0.5 %). DOS is in ‰ unless she switches it to % in Settings; stock strengths are always in %. Warnings say what is wrong in plain words.
