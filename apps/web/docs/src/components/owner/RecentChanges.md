**FILE: apps/web/src/components/owner/RecentChanges.js** (Week 30 Day 5, Batch C1b)

## RELATED FILES
- [apps/web/src/components/owner/RecentChanges.js](../../../../src/components/owner/RecentChanges.js) (the code)
- [stockView.md](../../lib/stockView.md) (`recentView`)
- [stock.page.md](../../app/stock.page.md) (fetches the data)

## WHY THIS FILE EXISTS
You liked the Recent changes card. It is now one bar at the top that says how many changes happened **today** and shows the latest one. Tap it and it opens the list of changes.

## WHY IMPORTANT / DANGER
It answers what just happened to my stock at a glance without taking room from the list. Counting the wrong day would show a wrong number; the day is the Nairobi day (`recentSummary`).

## WHAT IT SOLVES
Recent changes, 4 today, Last: +6 JEZI, 19:11. Tap it to see +6 JEZI (Added by you, 4 Dec, 19:11) and the lines before it.

## SYSTEM DESIGN
Small client component (it only remembers open or closed). `API /stock/recent?limit=20 -> page.js -> RecentChanges`. No fetching here. The words and the count come from lib: `recentView` and `recentSummary`.

## RULES
The whole bar is a button with `aria-expanded`; green for stock up, red for down; shows the up to 20 lines the page fetched; the count says `20+ today` when all 20 lines are from today (there may be more).

## LINE BY LINE
```js
const [open, setOpen] = useState(false);
```
Is the list showing. It starts closed.
```js
const summary = recentSummary(items);
```
`{ todayCount, countText, lastText }`, for example `4 today` and `+6 JEZI, 19:11`.
```js
<button onClick={() => setOpen((was) => !was)} aria-expanded={open}>...</button>
```
The bar. Tapping flips open and closed.
```js
{open && (<div>... rows.map(...) ...</div>)}
```
The list: quantity in green or red, product name, size, the words and note, and the time.

## HOW TO USE
`<RecentChanges items={recent.items} />`

## REUSE IN FUTURE PROJECTS
An activity bar for orders or bookings: same shape, change `recentView`.

## WHEN SOMETHING GOES WRONG
Always None today: no movement has today's Nairobi date; open it to see older lines. Empty list: `/v1/stock/recent` returned nothing.

## IF YOU ONLY READ THIS PART
A bar with a count; tap to see the changes.

---

## UPDATE (Week 30 Day 5, Batch C1c web): the coloured tag

**New related files:** [TagPill.js](../../../../src/components/shared/TagPill.js) (guide [TagPill.md](../shared/TagPill.md)), [stockAdjust.js](../../../../src/lib/stockAdjust.js).

Under the product name each line now shows the coloured `TagPill` and then the note (before it read "Title: note" in grey text). The same tags as History: Added by you, Sold, Reduced: Damaged, Counted 9 had 12, Returned by buyer, First count. The bar, the "N today" pill, the last-change text and the open/close behaviour are unchanged.

---

## UPDATE (6 Dec, shared UI kit v1): the card recipe

The bar now uses `THEME.card` from [theme.js](../../../../src/lib/theme.js) (same white card with a grey outline as every list card). Nothing else changed.
