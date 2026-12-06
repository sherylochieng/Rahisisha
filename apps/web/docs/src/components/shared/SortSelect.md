**FILE: apps/web/src/components/shared/SortSelect.js** (Week 30 Day 5, Batch C1b)

## RELATED FILES
- [apps/web/src/components/shared/SortSelect.js](../../../../src/components/shared/SortSelect.js) (the code)
- [StockToolbar.md](../owner/StockToolbar.md) (uses it)
- [stockView.md](../../lib/stockView.md) (`STOCK_SORTS`)

## WHY THIS FILE EXISTS
Stock and (next) Products both need a sort box with the same look. This one takes its choices as props.

## WHY IMPORTANT / DANGER
One place for the look. Without the hidden label, screen readers would announce an unnamed box.

## WHAT IT SOLVES
Pick Newest first or Name A to Z on any list.

## SYSTEM DESIGN
Controlled component: parent owns `value`, this calls `onChange(value)`. No URL knowledge, so it is reusable.

## RULES
44 px high and rounded like the search box and the category box, so the toolbar lines up. Choices are `[{ value, label }]`; the box shows the choice whose value equals `value`; navy arrow, orange tint.

## LINE BY LINE
```js
const ARROW = "url(\"data:image/svg+xml,...\")";
```
A navy chevron drawn as a background, because `appearance-none` removes the native arrow.
```js
<label className="sr-only" htmlFor={id}>{label}</label>
```
Invisible label for screen readers.
```js
onChange={(event) => onChange(event.target.value)}
```
Hands the parent just the chosen value, not the browser event.

## HOW TO USE
`<SortSelect id="stock-sort" label="Order of the list" value={sort} choices={STOCK_SORTS} onChange={setSort} />`

## REUSE IN FUTURE PROJECTS
Invoices (Newest, Biggest) or bookings (Soonest, Latest): pass your choices. Nothing else changes.

## WHEN SOMETHING GOES WRONG
Always shows the first choice: `value` matches none of the choices (a typo in a sort word).

## IF YOU ONLY READ THIS PART
A dumb, reusable sort box: value in, chosen value out.

---

## UPDATE (6 Dec, shared UI kit v1): moved to shared

This file moved from `components/owner/` to `components/shared/` (with `git mv`, so its history is kept) because other pages will use it. Its code did not change. The Stock page and `StockToolbar` import it from the new place.

## UPDATE (6 Dec, phone fix): phone width

The select is now `min-w-0 flex-1 ... sm:w-[170px] sm:flex-none`: half a line on a phone beside the category picker, 170px from sm up.
