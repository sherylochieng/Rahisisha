**FILE: apps/web/src/components/owner/SetupCard.js (Week 31 Day 2, "Get your shop ready" card)**

RELATED FILES
- [SetupCard.js](../../../../src/components/owner/SetupCard.js) : the code.
- [setupView.md](../../lib/setupView.md) : builds the `card` it draws.
- [dashboard.page.md](../../app/dashboard.page.md) : Overview does NOT show it (only the thin line, which opens /setup).
- [setup.page.md](../../app/setup.page.md) : shows it on /setup.
- [setupLayout.test.md](../../../tests/setupLayout.test.md) : checks it.

## WHY THIS FILE EXISTS
One card that shows progress, the four steps and the next action. It lives on the "Set up my shop" page (/setup) only; Overview shows only the thin line.

## WHY IMPORTANT / DANGER
It only draws. It never decides what is done. `card` null means nothing is drawn, so a finished shop sees no card.

## WHAT IT SOLVES
"Get your shop ready, 2 of 4 done" with a bar, ticks and one orange button on the next step.

## SYSTEM DESIGN
Layer: component (server, no state). `page -> setupCardView(api) -> [SetupCard]`. Principles: thin component, shared look (SectionCard, TagPill), accessible.

## RULES
No `'use client'`. Only the next step gets the orange button. Done steps show a tick and the word "Done" (not colour alone). The bar has `role="progressbar"` with values.

## HOW TO USE
```js
const card = setupCardView(setup);
<SetupCard card={card} />   // draws nothing when card is null
```

## REUSE IN FUTURE PROJECTS
Salon app "Get your salon ready"; farm marketplace "Get your stall ready". Copy the file and the lib.

## LINE BY LINE
`if (!card) return null`. `SectionCard` with a blue `TagPill` of `doneText`. The bar: an outer grey track with aria values and an inner orange fill of `width: percent%`. Each step: a round tick (hidden from screen readers), the title (struck through when done), the hint or "Done", and a link button for steps not done.

## WHEN SOMETHING GOES WRONG
Bar stuck at 0: the API says nothing is done. A step will not tick: setup.service.md lists what each step needs (active product with photo and stock, and so on).

## IF YOU ONLY READ THIS PART
Draws what the lib decides; null draws nothing.

## UPDATE (Week 31 Day 2)
Done steps now show a quiet "Change" link (same address as the step), so a ready shop can still edit its contact, products, payment or share link. The title reads "Your shop is ready" when everything is done.
