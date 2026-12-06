# **apps/web/src/lib/stockAdjust.js**: the rules of the Update stock panel

*(Week 30 Day 5, Batch C1c web)*

**RELATED FILES**
- [apps/web/src/lib/stockAdjust.js](../../../src/lib/stockAdjust.js): the code this guide explains.
- [apps/web/tests/stockAdjust.test.mjs](../../../tests/stockAdjust.test.mjs): the 9 tests that pin it; guide: [stockAdjust.test.md](../../tests/stockAdjust.test.md).
- [apps/web/src/lib/stockView.js](../../../src/lib/stockView.js): `historyView()` calls `movementTag()`; guide: [stockView.md](./stockView.md).
- [apps/web/src/hooks/useUpdateStock.js](../../../src/hooks/useUpdateStock.js): the hook that calls these rules; guide: [useUpdateStock.md](../hooks/useUpdateStock.md).
- [apps/web/src/components/owner/UpdateStockPanel.js](../../../src/components/owner/UpdateStockPanel.js): draws the words; guide: [UpdateStockPanel.md](../components/owner/UpdateStockPanel.md).
- [apps/web/src/components/shared/TagPill.js](../../../src/components/shared/TagPill.js): draws the `{ text, tone }` that `movementTag` returns; guide: [TagPill.md](../components/shared/TagPill.md).
- [apps/web/src/lib/quickStock.js](../../../src/lib/quickStock.js) (`cleanTyped`) and [apps/web/src/lib/sizesTable.js](../../../src/lib/sizesTable.js) (`MAX_STOCK`).
- [apps/api/src/services/stockMovements.service.js](../../../../api/src/services/stockMovements.service.js): the API's own reason words and the final check.

## WHY THIS FILE EXISTS
The Update stock panel has three jobs: Add, Reduce and Count. Their words, their number checks, the preview ("Total stock now: 12 → after adding: 22") and the coloured tag on every History line are all plain rules. They sit here, with no React, so one test file can pin them and no component repeats them.

## WHY IMPORTANT
It is the owner's safety net. It stops "reduce by 5" when only 3 are left before the API is called, and it makes History readable at a glance.

## DANGER
- If `checkQuantityForTab` lets a bad number through, you see a red API error instead of a friendly sentence (the API still protects the data).
- If `REDUCE_REASONS` here differs from the API's list, picking a reason answers 400 and Reduce stock looks broken for everyone.
- If `movementTag` mislabels a line, you read "Sold" for something you reduced by hand.

## WHAT IT SOLVES (real life)
You have 3 handbags and type 5 on the Reduce tab. The box says: *You only have 3, so you cannot reduce by 5*. The grey preview stays quiet. Nothing is sent.

## SYSTEM DESIGN
- Architecture: functional core / imperative shell. Layer: **lib (pure)**.
- Flow: `Owner phone -> UpdateStockPanel -> useUpdateStock -> [stockAdjust.js] -> api.reduceStock -> POST /v1/stock/variants/:id/reduce -> controller -> service -> Postgres`.
- In: a tab name, typed text, the current stock, or one history line from the API. Out: plain objects. It must never touch React, `fetch` or the DOM.
- Who depends on it: the hook, `stockView.historyView`, the panel. If an output shape changes, those three change.
- 1 shop vs 10,000 shops: no cost, pure functions. Bad input: empty, letters, `undefined` and `NaN` are all handled.
- Place in Rahisisha: the web twin of the API's stock rules. The browser checks to be kind; the API checks to be safe (defence in depth).

## SYSTEM DESIGN PRINCIPLE
Functional core / imperative shell, single source of truth for the words (one `TAB_WORDS` table), DRY (one tab table, not three copies), defence in depth.

## RULES
- Add: 1 to 100,000 at a time, and the new total may not pass 100,000.
- Reduce: 1 or more, never more than you have now.
- Count: 0 to 100,000. 0 is allowed ("I looked and there are none").
- The preview is silent while the box is empty.

## DECISIONS
One `TAB_WORDS` table instead of if/else in the component: a fourth tab is one new row. The tag comes from the API's own `type` and `reason`, not from guessing the note text. The one exception is the old "First stock count" line, because migration 042 could not backfill it (row level security stops a migration from updating shop rows).

## WHERE USED
`useUpdateStock.js`, `UpdateStockPanel.js`, `stockView.js` (`historyView`), the tests.

## TRADEOFFS
The reason list is copied from the API instead of fetched. Test 2 reads the API file and fails if a word is missing, so they cannot drift quietly.

## HOW TO USE
```js
import { checkQuantityForTab, stockPreview, movementTag } from '../lib/stockAdjust';
checkQuantityForTab('reduce', '5', 3);   // { ok: false, message: 'You only have 3, so you cannot reduce by 5' }
stockPreview('add', 12, '10');           // { nowText: 'Total stock now: 12', afterText: 'after adding: 22', valid: true, ... }
movementTag({ type: 'adjustment', reason: 'damaged', quantity: -2 }); // { text: 'Reduced: Damaged', tone: 'red' }
```

## REUSE IN FUTURE PROJECTS
1. **Farm produce marketplace.** Copy the file. Change `REDUCE_REASONS` to Spoiled, Eaten by pests, Sold at the gate, Other. Keep the two functions. Run `node --test tests/stockAdjust.test.mjs` (change test 2's API path or delete the API read).
2. **Salon product shelf.** Same copy; rename "Counted" words if you say "Stock take". Tag tones need no change.
- Rahisisha-specific: the word "shelf", `MAX_STOCK`. General: all the checking and preview logic.
- Copy checklist: this file, its test, `quickStock.cleanTyped`, a `MAX_STOCK` constant. No env variables. First test to run: `stockAdjust.test.mjs`.

## LINE BY LINE
```js
const MAX_TEXT = MAX_STOCK.toLocaleString('en-KE');
```
Writes 100000 as "100,000" for messages. Real life: "The most you can add at once is 100,000".

```js
export const UPDATE_TABS = [ { value: 'add', label: '+ Add stock' }, ... ];
```
The three tabs in order. `value` is for the code, `label` is what you read. The minus is a real minus sign (U+2212) so it lines up with the plus.

```js
export const TAB_WORDS = { add: {...}, reduce: {...}, count: {...} };
```
Every sentence that changes with the tab: the label above the box, the placeholder, the note placeholder, the button word, the preview word ("after adding / reducing / your count"), the message for an empty box and the Count hint. One table means the hook, the panel and the tests read the same words.

```js
export const REDUCE_REASONS = [ damaged, lost, counted_again, returned_to_supplier, other ];
export const DEFAULT_REDUCE_REASON = 'damaged';
```
The five reasons in the "Why?" box. Must match the API. Damaged is the start because it is the most common for a small shop.

```js
export function reasonLabel(value) { ... }
```
Turns `returned_to_supplier` into "Returned to supplier", or `''` for a word we do not know (so `stock_count` is never shown as a reduce reason).

```js
function whole(value) { return Number.isFinite(value) ? value : 0; }
```
Makes `undefined`/`NaN` into 0 so you never see "NaN" on screen.

```js
export function checkQuantityForTab(tab, text, current) { ... }
```
- `cleanTyped(text)` keeps digits only. Empty gives the tab's own "Enter how many..." message.
- Count: any number 0 to 100,000 is fine.
- Add and Reduce: below 1 gives "Enter 1 or more".
- Add: more than 100,000 at once, or a total over 100,000, is refused.
- Reduce: more than you have gives the exact sentence the API also sends.
Returns `{ ok: true, quantity }` or `{ ok: false, message }`.

```js
export function stockPreview(tab, current, text) { ... }
```
Always gives `nowText` ("Total stock now: 12"). When the number is good it also gives `after` and `afterText`. When you typed something bad it gives `problem` (the red sentence). When the box is empty it says nothing. The number after: Add goes up, Reduce goes down, Count is the number you typed.

```js
function isFirstCount(item) { ... }
```
New lines carry `reason: 'first_count'`. Old lines (before migration 042) have no reason but the note "First stock count".

```js
export function movementTag(item = {}) { switch (item.type) { ... } }
```
`import` → green "Added by you". `sale` → indigo "Sold". `return` → amber "Returned by buyer". `release` → grey "Released". `adjustment` → First count (grey), or `stock_count` → blue "Counted 9, had 12" (`stockAfter - quantity` = the number before), or a reduce reason → red "Reduced: Damaged", or grey "Stock corrected" for other old lines. Anything else → grey "Stock changed".

## WHEN SOMETHING GOES WRONG
| Symptom | Likely cause | Where to look | Fix |
|---|---|---|---|
| Reduce answers "That reason is not allowed" | Web and API reason lists differ | `REDUCE_REASONS` here and in the API service | Make them equal; run `stockAdjust.test.mjs` test 2 and the API `stockReasons` test |
| Tag says "Stock corrected" on a Reduce line | The line has no reason (old) or a new word | `movementTag`, `reasonLabel` | Add the word to `REDUCE_REASONS` |
| Preview shows nothing while a number is typed | The number failed the check | `checkQuantityForTab` | Read `preview.problem` |
| "Counted, had" missing | API line has no `stockAfter` | API history item | Check migration 042 is on that database |

## IF YOU ONLY READ THIS PART
Three tabs, one table of words (`TAB_WORDS`), one number check per tab (`checkQuantityForTab`), one preview (`stockPreview`), one tag maker (`movementTag`). Reduce can never go below what you have. The API repeats every check. Keep the reason list equal on web and API.
