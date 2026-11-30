**FILE: apps/web/src/lib/chipPicker.js**

## RELATED FILES

- [apps/web/src/lib/chipPicker.js](../../../src/lib/chipPicker.js) (the code this guide explains)
- [apps/web/tests/chipPicker.test.mjs](../../../tests/chipPicker.test.mjs) (tests every rule; guide: [chipPicker.test.md](../../tests/chipPicker.test.md))
- [apps/web/src/components/market/ChipPicker.js](../../../src/components/market/ChipPicker.js) (the client component that uses these rules; guide: [ChipPicker.md](../components/market/ChipPicker.md))
- [apps/web/src/app/(market)/shops/page.js](../../../src/app/%28market%29/shops/page.js) (builds the chip lists, uses `chipClass`)
- [apps/web/src/lib/marketplaceView.js](../../../src/lib/marketplaceView.js) (writes the addresses the chips link to)

## WHY THIS FILE EXISTS

A marketplace grows. Today you have 3 categories and 2 towns; next year you may have 60 categories and 40 towns. A row of 100 chips cannot fit on a phone. This file holds the pure rules that decide which chips show up front, which wait behind a "More" button, and how the search box in that panel narrows the list.

## WHY IMPORTANT

The filters are how a shopper reaches the right shop. If they do not fit on the screen, shoppers stop filtering and leave. Keeping the rules here and not in the component means they are tested without a browser and used the same way for categories, towns and any filter added later.

## DANGER

If `splitChips` forgot the chip the shopper already picked, the page would show "Nairobi" selected nowhere: the shopper would not see why the list is short and could not clear it. If `filterChips` were case sensitive, typing "shoe" would not find "Shoes". Both have a test.

## WHAT IT SOLVES

Real life: 40 towns. The row shows the 6 biggest towns plus "More towns (34)". You tap it, type "kis", and Kisumu is one tap away. If you arrived by a link for Kisumu, Kisumu is in the row even though it is a small town.

## SYSTEM DESIGN

- Architecture: functional core (pure functions, no React, no network) used by a thin client component.
- Layer: lib.
- Flow:

```
shops page (server) -> builds items [{ key, label, href, count }]
   -> ChipPicker (client) -> rankChips -> splitChips -> filterChips -> moreLabel
   -> chips drawn as links -> browser goes to the new address -> the server page renders again
```

- In: arrays of plain objects and strings. Out: new arrays and strings; the input is never changed.
- Must never: import React, fetch data, read the address, or change its input.
- Who depends on it: `ChipPicker.js` and the shops page. A change in the item shape needs both updated.
- Scaling: all work is on one short list, so 10 chips or 500 chips is a few microseconds.
- Bad input: missing counts count as 0, a missing label never crashes, an unknown picked key adds nothing extra.
- Where it sits in Rahisisha: marketplace web layer, next to `marketplaceView.js` (the address rules).

## SYSTEM DESIGN PRINCIPLE

Functional core and imperative shell. DRY: one place for the chip look, the ranking and the search. Progressive disclosure: show the common choices first and hide the long tail behind one button.

## RULES

1. Chips are ranked by count, biggest first, ties by label A to Z, so the order never jumps around.
2. At most `max` chips are shown up front.
3. The chip the shopper picked is ALWAYS shown up front, even if it is small.
4. The "More" panel lists every chip, so the shopper can search the whole list.
5. Searching ignores capital letters and extra spaces.

## DECISIONS

- A dropdown `<select>` for towns: rejected, it cannot show counts nicely or search on phones.
- Asking the server for more chips on demand: rejected, the full list is small (the API sends at most 50 towns) and one request is cheaper than many.
- Always showing everything and scrolling sideways: kept as a helper on phones (the row still scrolls) but not enough alone.

## WHERE USED

`ChipPicker.js` (the component) and `shops/page.js` (`chipClass` for the sort chips).

## TRADEOFFS

Gain: a screen that stays tidy at any size. Cost: one extra tap to reach a small category or town. Change it when you want "popular" chosen by something other than count, for example featured towns.

## HOW TO USE (worked example)

```js
import { rankChips, splitChips, filterChips, moreLabel } from '../lib/chipPicker.js';

const items = rankChips([
  { key: 'nairobi', label: 'Nairobi', href: '/shops?town=nairobi', count: 9 },
  { key: 'kisumu',  label: 'Kisumu',  href: '/shops?town=kisumu',  count: 2 },
  // ...
]);
const { shown, hiddenCount } = splitChips(items, 'kisumu', 6); // 6 chips, Kisumu included
const matches = filterChips(items, ' kis ');                   // [ the Kisumu item ]
moreLabel('towns', hiddenCount);                               // 'More towns (34)'
```

## REUSE IN FUTURE PROJECTS

- Salon booking app: services and branches as chips. Copy this file and the component, rename the nouns.
- Farm produce marketplace: crops and counties. Same copy, same tests.
- What is Rahisisha-specific: the orange and navy look in `chipClass`. Everything else is general.
- Copy checklist: this file, `chipPicker.test.mjs`, `ChipPicker.js`, the Tailwind colours `brand-orange` and `brand-navy`. First test to run: "the picked chip is always shown".
- Ready-to-paste snippet in another project:

```js
const { shown } = splitChips(branches.map((b) => ({ key: b.id, label: b.name, href: `/book?branch=${b.id}`, count: b.bookings })), picked, 5);
```

## LINE BY LINE

### chipClass(on)

```js
export function chipClass(on) {
  const base = 'inline-flex items-center gap-1 whitespace-nowrap rounded-full border px-3 py-1 text-xs';
  return on ? `${base} border-brand-orange bg-orange-100 text-orange-800`
            : `${base} border-slate-300 bg-white text-brand-navy hover:border-brand-orange`;
}
```

- `base` is the shape every chip shares: a rounded pill, small text, never wrapping onto two lines.
- `on` is true for the picked chip, which becomes orange. Others are white with a grey border that turns orange on hover.
- Why here: the page used to hold this class text itself. The new picker needs the same look, so it moved here (DRY). Real life: change the orange once and every chip on the page follows.

### clean(value)

```js
function clean(value) { return String(value ?? '').trim().toLowerCase(); }
```

- `String(value ?? '')` turns `null`, `undefined` and numbers into text, so nothing crashes.
- `trim().toLowerCase()` makes `'  KIS '` become `'kis'`. Every comparison in the file goes through it, so capital letters and spaces never matter.

### rankChips(items)

```js
export function rankChips(items = []) {
  return [...items].sort((a, b) => { ... });
}
```

- `[...items]` copies the list first, so the caller's array is not reordered (there is a test).
- The sort compares counts (`Number(b.count) || 0`, so a missing count is 0), biggest first. When counts tie it compares the labels A to Z with `localeCompare`, so the order is steady between visits.
- Real life: Nairobi 9, Mombasa 7, ... then the four towns with 1 shop in alphabetical order.

### splitChips(items, selectedKey, max)

- `limit = Math.max(1, Number(max) || 8)`: a bad or missing `max` becomes 8, and it is never below 1.
- If the list already fits (`items.length <= limit`) everything is shown and `hiddenCount` is 0, so no "More" button appears.
- `first` is the first `limit` chips. If the picked key is not among them, `chosen` is looked up in the full list and takes the LAST place in the row (`first.slice(0, limit - 1)` plus `chosen`). If the key matches nothing, the row stays as it is.
- `hiddenCount` is how many chips are not in the row; the button prints it.
- Real life: 10 towns, room for 6, you picked the 8th. The row shows towns 1 to 5 and the 8th; `hiddenCount` is 4.

### filterChips(items, text)

- An empty word returns the whole list. Otherwise it keeps the chips whose cleaned label contains the cleaned word.
- Real life: typing `KIS` keeps Kisumu and Kisii.

### moreLabel(noun, hiddenCount)

- Builds the button words: `moreLabel('towns', 34)` gives `More towns (34)`.

## WHEN SOMETHING GOES WRONG

- Symptom: the picked town is missing from the row. Cause: `selectedKey` does not match `item.key` (case or spelling). Where to look: the page builds `key` as the lowercase town and the address holds the lowercase town. Fix: use the same key on both sides.
- Symptom: typing in the panel finds nothing. Cause: the label is empty or `filterChips` got a non-string. Fix: check the page builds `label`.
- Symptom: chips jump order between visits. Cause: counts are missing so everything ties. Ties fall back to A to Z, so check the API still sends `shop_count`.
- Example: the test "the picked chip is always shown" fails after someone changed `splitChips`; restore the picked-chip branch.

## IF YOU ONLY READ THIS PART

Five small pure functions. `rankChips` sorts, `splitChips` picks the row (always including the picked chip), `filterChips` searches the panel, `moreLabel` writes the button, `chipClass` is the look. Run `cd apps/web && npm test` after touching it.
