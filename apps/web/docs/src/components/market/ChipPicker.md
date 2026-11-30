**FILE: apps/web/src/components/market/ChipPicker.js**

## RELATED FILES

- [apps/web/src/components/market/ChipPicker.js](../../../../src/components/market/ChipPicker.js) (the code this guide explains)
- [apps/web/src/lib/chipPicker.js](../../../../src/lib/chipPicker.js) (the rules it uses; guide: [chipPicker.md](../../lib/chipPicker.md))
- [apps/web/tests/chipPicker.test.mjs](../../../../tests/chipPicker.test.mjs) (tests those rules)
- [apps/web/src/app/(market)/shops/page.js](../../../../src/app/%28market%29/shops/page.js) (uses it twice: categories and towns)

## WHY THIS FILE EXISTS

One row of filter chips that stays tidy however many choices exist. It shows the busiest few (always including the one you picked), and a "More ..." button opens a small panel with a search box and the full list.

## WHY IMPORTANT

With 60 categories and 40 towns, a plain chip row fills a phone screen and pushes the shops out of sight. This is the difference between a marketplace that works at 3 shops and one that works at 3,000.

## DANGER

Every chip is a normal link, so the address stays the state. If this file turned chips into buttons that only change React state, shared links and the Back button would stop working. Keep them links. It must stay a small client component: only "is the panel open" and "what was typed" live here.

## WHAT IT SOLVES

Real life: a shopper on a phone taps "More towns (34)", types "kis", taps "Kisumu (3)" and the page reloads showing only Kisumu shops. The panel closes by itself.

## SYSTEM DESIGN

- Architecture: server page plus a small client island. Layer: component (client).
- Flow:

```
shops page (server) -> builds items with finished hrefs -> <ChipPicker> -> chips are <Link>s
   -> browser goes to the new address -> the server page renders again with the new filter
```

- In: `items`, `selectedKey`, `max`, `noun`, `allChip`, `showCount`. Out: markup. It must never fetch data or build addresses (the page does, so one place knows the address rules).
- Scaling: it draws at most `max` chips plus the panel list (the API sends at most 50 towns; the category list is short), so cost does not grow with the number of shops.
- Where it sits: market components, next to `SearchBar.js` and `ShopCard.js`.

## SYSTEM DESIGN PRINCIPLE

Progressive disclosure, URL as state, DRY (one component for categories, towns and any later filter), functional core (the rules live in `lib/chipPicker.js`).

## RULES

1. The row never shows more than `max` chips plus the "More" button.
2. The picked chip is always in the row.
3. The panel lists everything and filters as you type.
4. Tapping a chip closes the panel; Escape closes it too.
5. The panel opens BELOW the row, not inside it, because the row scrolls sideways and would clip it.

## DECISIONS

- The HTML `<details>` element (no JavaScript): rejected, we also need the search box and closing on tap.
- A custom hook (`useChipSearch`): not needed. The only state is two `useState` values and the rules are already pure functions. A hook would add a file with nothing to share.

## WHERE USED

`shops/page.js`, for `category` and `town`.

## TRADEOFFS

Gain: tidy at any size, links still shareable. Cost: a little JavaScript on the shops page. Change it when you want a full-screen sheet on phones: swap the panel markup, keep the props.

## HOW TO USE (worked example)

```jsx
<ChipPicker
  noun="towns"
  selectedKey={params.town}
  max={6}
  allChip={{ label: 'Anywhere', href: here({ town: '' }), icon: 'ti-map-pin' }}
  items={[{ key: 'nairobi', label: 'Nairobi', href: '/shops?town=nairobi', count: 3 }]}
/>
```

Add `showCount={false}` when the count should rank the chips but not be shown (categories do this, because their number is products, not shops).

## REUSE IN FUTURE PROJECTS

- Salon booking app: `<ChipPicker noun="branches" items={branchItems} />` with addresses like `/book?branch=westlands`.
- School fees tracker: classes as chips on the fee list.
- Rahisisha-specific: the chip colours. General: everything else.
- Copy checklist: this file, `lib/chipPicker.js` and its test, the Tailwind brand colours. First test to run: "the picked chip is always shown".
- Snippet for another project:

```jsx
<ChipPicker noun="crops" selectedKey={crop} items={crops.map((c) => ({ key: c.slug, label: c.name, href: `/market?crop=${c.slug}`, count: c.farms }))} />
```

## LINE BY LINE

```js
'use client';
```
This file keeps state in the browser, so it is a client component. The shops page around it stays a server component.

```js
const [open, setOpen] = useState(false);
const [text, setText] = useState('');
```
`open` says whether the panel shows. `text` is what was typed in the panel's search box. Neither is in the address: they are only about this screen.

```js
const ranked = rankChips(items);
const { shown, hiddenCount } = splitChips(ranked, selectedKey, max);
const matches = filterChips(ranked, text);
const picked = String(selectedKey || '').toLowerCase();
```
Rank once, choose the row, and work out the panel list. `picked` is the lowercase picked key so chips can be compared in any letter case.

```js
function close() { setOpen(false); setText(''); }
```
Closes the panel and clears the search word. Used after tapping a chip and on Escape.

```js
function chip(item) { ... <Link key href onClick={close} className={chipClass(on)}> ... }
```
Draws one chip as a normal link. `on` is true for the picked chip so it turns orange. The count is written in brackets only when `showCount` is true and the item has one, so `Nairobi (3)`.

```js
if (items.length === 0) return null;
```
Nothing to choose from: draw nothing, so the page has no empty row.

The row: an optional `allChip` ("Anywhere" or "All", orange when nothing is picked), the `shown` chips, then the dashed "More ..." button when `hiddenCount > 0`. `aria-expanded` tells screen readers whether the panel is open. The row is `overflow-x-auto`, so on a very small phone even the few chips can scroll sideways.

The panel (only while `open`): a labelled search box (`autoFocus`, so you can type at once), and a list with `max-h-56 overflow-y-auto` so 50 choices scroll inside the panel and never push the shops far down. If nothing matches, it says "Nothing matches" with the word. `onKeyDown` on the panel closes it when you press Escape.

## WHEN SOMETHING GOES WRONG

- Symptom: the "More" button never appears. Cause: `max` is bigger than the number of items, which is correct, nothing is hidden.
- Symptom: you tap a chip in the panel, the page changes but the panel stays open. Cause: the `onClick={close}` on the link was removed.
- Symptom: the picked chip is not highlighted. Cause: `item.key` and `selectedKey` differ in spelling or case.
- Symptom: a chip shows `(0)` or a wrong number for towns. Cause: the town list came from an API call without the search words; check `toTownsApiQuery` in the page.

## IF YOU ONLY READ THIS PART

Give `ChipPicker` a list of `{ key, label, href, count }` and the picked key. It shows the busiest few and a "More" panel with search. Chips are plain links, so the address stays the state.
