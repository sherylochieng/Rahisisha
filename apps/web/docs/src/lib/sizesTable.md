# sizesTable.js: the sizes table's brain (no screen, just rules)

**FILE:** `apps/web/src/lib/sizesTable.js`
**Added in:** Week 30 Day 3, Batch 4c-3b
**Tests:** `apps/web/tests/sizesTable.test.mjs` (27 tests, guide in `docs/tests/sizesTable.test.md`)

## 1. WHY THIS FILE EXISTS
The owner's "Sizes, colours and stock" card is a small spreadsheet. Everything that is *thinking* (what a blank row means, what is allowed, what the API wants, how to put server complaints on the right row) lives here as plain functions. The screen file `SizesTable.js` only draws boxes and calls these functions.
Real life: the stock clerk's rule book is kept in a drawer, not painted on the shop wall. You can read and change the rules without touching the shop front.

## 2. WHY IMPORTANT
The same rules are needed in four places: when the form opens (API data into table rows), while she types (live "Only 2 left" notes), before saving (checks) and when saving (table into the body the API accepts). One file means one copy of each rule (DRY), and because it has no React in it, `node --test` can test it in milliseconds.

## 3. DANGER
- The limits here (30 rows, stock 0 to 100,000, names up to 30 letters) **must match the API's zod rules**. If they drift, the form says "fine" and the API says "no".
- `LOW_STOCK_AT` is not here: it lives in `stockText.js` and must match the API's `utils/stockLabel.js`.
- Row `key` is only for React and is **never sent** to the API (a test locks this).
- Existing rows must keep their `id` and `updatedAt`. Lose them and the API treats the row as new (old row deleted, history lost) or refuses the save as stale.

## 4. WHAT IT SOLVES
Turns the messy human thing (blank boxes, "S", "s ", "4", "") into either a clean body for `PUT /v1/products/:id/variants` or a short list of problems tied to exact boxes.

## 5. SYSTEM DESIGN PRINCIPLE
**Functional core, imperative shell.** Pure functions (same input, same output, no network, no screen) in the middle; the component and `api.js` are the thin shell around them. This is why 27 tests could be written with no browser.

## 6. RULES (the table's laws)
1. Switch OFF + blank number = **stock not tracked** (send no rows). A product with no rows counts as in stock.
2. Switch OFF + a number = one value-less row (the "plain" product), reusing the old row's id and updatedAt if one existed.
3. Switch ON = first column name required; **second column name optional** (blank = second column off, its values are not sent and not required).
4. Every row needs a value for each named column; stock is a whole number 0 to 100,000; price is optional (blank = "same as the product").
5. The same choice twice (capitals ignored) is refused, and the complaint lands on the **later** row.
6. At most 30 rows. At least one row when the switch is on.

## 7. PRACTICAL EXAMPLE
Mama Njeri adds a dress in sizes S and M, 4 and 2 in stock. State: `{hasOptions:true, option1Name:'Size', option2Name:'', rows:[{S,'4'},{M,'2'}]}`. `sizesToBody` gives `{option1Name:'Size', option2Name:null, variants:[{option1Value:'S', stock:4}, {option1Value:'M', stock:2}]}`. `previewStockNote` says "Only 2 left in M" for the live preview.

## 8. DECISIONS
- **Second column name starts empty** (the box shows the hint "Colour or print"). Found in sandbox form testing: when it started filled, a sizes-only shop got "Enter the Colour or print" on every row and had to clear a box first. Sizes-only is the common case, so it must work with no extra step.
- Stock and price are kept as **text** in state (she is mid-typing); they become numbers only in `sizesToBody`.
- `sameSizes` lets the form skip the sizes call when nothing changed (a name-only edit makes one request, not two).

## 9. WHERE USED
`components/owner/SizesTable.js` (draws it), `components/owner/ProductForm.js` (state, validation, saving), `components/owner/ProductPreview.js` via `previewStockNote`.

## 10. TRADEOFFS
Rules exist twice (here and in the API). Chosen on purpose: the form can answer instantly, the API stays the real guard. Swapping two rows' values in one save (S to M and M to S) can look like a duplicate to the API; the owner sees the message and saves in two steps. Rare, documented, not worth a complex fix now.

## 11. HOW TO USE
```js
const sizes = sizesFromApi(variantSet);      // open the form
const { ok, errors } = validateSizes(sizes); // before saving
if (ok) await api.saveVariants(id, sizesToBody(sizes));
```

## 12. PIECE BY PIECE
| Export | What it does | Real life |
|---|---|---|
| `MAX_ROWS`, `MAX_STOCK`, `MAX_NAME_LENGTH`, `MAX_PRICE_CENTS` | The limits | The sign "max 30 items per shelf" |
| `DEFAULT_OPTION1/2` | Starting column names (`'Size'` and empty) | A new stock sheet with the first column pre-titled |
| `newKey`, `newRow`, `emptySizes` | Make a React key, a blank row, the starting state | A fresh blank page |
| `sizesFromApi(set)` | API snake_case into table state; cents into shillings | Copying the master sheet onto her notebook |
| `sizesToBody(sizes)` | Table state into the API body; shillings into cents, text into numbers | Typing her notebook back into the master sheet |
| `validateSizes(sizes)` | Returns `{ok, errors}` with a message per box | The clerk ticking each line before filing |
| `serverErrorsToSizes(details, sizes)` | Maps API paths like `variants.2.stock` onto row keys | The head office note "line 3, stock" written next to the right line |
| `hasSizeErrors(errors)` | Any complaint at all? | A quick "anything red?" glance |
| `sizesTotal(sizes)` | Sum of real stock numbers | The total at the bottom of the sheet |
| `rowStatus(row)` | The word a buyer will see for that row, or null while typing | The tag on the shelf |
| `previewStockNote(sizes)` | "Sold out" / "Only N left in X" / nothing, for the live preview | What the shop window card will say |
| `sameSizes(a, b)` | Did anything change? | Comparing two copies of the sheet |

## 13. TEST BY HAND
`cd apps/web && npm test` (runs `node --test`). Expect 27 passed.

## 14. REUSE
Any editable table that talks to a "replace the whole list" API: keep state as text, convert at the edge, key rows locally, map server paths back to row keys.

---

## ADDED (Week 30 Day 3, Batch 4c-4): a note on what sits on top of this file

Nothing in `lib/sizesTable.js` changed except its header, which now lists the new RELATED FILES. The owner's tap screen builds the SAME `sizes` state this file already understands.

**RELATED FILES (added):** [optionsBuilder.js](../../../src/lib/optionsBuilder.js) ([guide](optionsBuilder.md)), [useOptionsBuilder.js](../../../src/hooks/useOptionsBuilder.js) ([guide](../hooks/useOptionsBuilder.md)), [OptionsBuilder.js](../../../src/components/owner/OptionsBuilder.js) ([guide](../components/owner/OptionsBuilder.md)), [optionsBuilder.test.mjs](../../../tests/optionsBuilder.test.mjs) ([guide](../../tests/optionsBuilder.test.md)).

**What to remember**
- Up to four kinds are squeezed into the two columns: the first kind is `option1Name`; the others are joined with `" / "` into `option2Name` (`"Colour / Pattern"`) and `option2Value` (`"Blue / Floral"`). `validateSizes` still checks the 30-letter limit on both.
- `validateSizes`, `sizesToBody`, `serverErrorsToSizes` and `sameSizes` are unchanged and still the only way anything is checked or saved.

## UPDATE (Week 30 Day 7, Batch C2: cost price per size)
New rules for the cost, all in the same state object. See [costPrice.md](costPrice.md) for the shared rules and [costPrice.test.md](../../tests/costPrice.test.md) for the tests.
- **New state fields:** `row.cost` (a size's own cost text, empty means "use the product cost"), `productCost` (the single Cost price box) and `costTouched` (true once the owner typed in any cost box).
- **`sizesFromApi`:** reads `cost_cents` back. The cost most sizes share goes in the product box; a size with a different cost shows its own number; a size with no cost shows empty.
- **`sizesToBody` (`costPart`):** sends `costCents` ONLY when `costTouched`. Not touched means the key is left out, so the API keeps the stored cost and a stock count never rewrites costs. Touched with a blank box sends `null` (clears). A number sends cents.
- **`validateSizes`:** a bad product cost sets `errors.productCost`; a bad size cost sets `errors.rows[key].cost`. Blank is fine.
- **`serverErrorsToSizes`:** `variants.N.costCents` lands on the size's cost box (or the product box for a one-kind product).
- Real life: you open a dress to fix a stock number and press Save. No cost is sent, so last week's costs are untouched.
Nothing existing was removed; two existing lines were adjusted (the plain-product `ok` check now also looks at the cost, and the rows' error mapping knows `costCents`).
