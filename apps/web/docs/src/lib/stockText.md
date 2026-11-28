# stockText.js: turns a stock label into the words a shopper reads

**FILE:** `apps/web/src/lib/stockText.js`
**Added in:** Week 30 Day 3, Batch 4c-4a

## 1. WHY THIS FILE EXISTS
The API never sends a stock number to strangers. It sends a **label**: `in_stock`, `low` or `sold_out` (plus `left`, the number remaining, only for a single size that is low). Shoppers read **words**. This file is the one place that turns the label into words.

## 2. WHY IMPORTANT
The same wording shows up in many places (badge on the photo, size chips, later the owner's Products list, the product page, checkout messages). If each wrote its own words, one would say "Sold out" and another "Out of stock". One file means one change applies everywhere (DRY).

## 3. DANGER
1. It only knows labels. It must never print a raw stock number. The only number it can show is `left`, and only when the label is `low`.
2. It returns `null` for `in_stock` on purpose: a tag on every product would drown out the important ones.
3. An unknown label returns `null` (nothing shown) instead of a wrong word.
4. `Object.hasOwn` is used so a label like `"constructor"` or `"__proto__"` cannot match inherited object keys.

## 4. INPUT AND OUTPUT
| Call | Result |
|---|---|
| `stockText('low', 3)` | `{ text: 'Only 3 left', tone: 'low' }` |
| `stockText('low', null)` | `{ text: 'Few left', tone: 'low' }` |
| `stockText('low', 0)` | `{ text: 'Few left', tone: 'low' }` ("Only 0 left" would be wrong: that is sold out) |
| `stockText('low', '3')` | `{ text: 'Few left', tone: 'low' }` (a string is not a number from our API) |
| `stockText('sold_out')` | `{ text: 'Sold out', tone: 'out' }` |
| `stockText('in_stock')` | `null` |
| `stockText('constructor')` | `null` |

## 5. LINE BY LINE
- `const TEXT = { sold_out: {...} }`: a plain table for fixed wordings. A future label (for example `preorder`) is one extra line.
- `if (label === 'low')`: the only label that can carry a number. Real life: an assistant says "only 3 left" when she can count them and "few left" when she cannot.
- `Number.isInteger(left) && left >= 1`: accepts only whole numbers from 1. Rejects `null`, `undefined`, `2.5`, `"3"`, `0` and negatives.
- `Object.hasOwn(TEXT, label)`: safe lookup, then `return TEXT[label]`.
- Final `return null`: normal or unknown, show nothing.

## 6. DECISIONS
| Decision | Rejected | Why |
|---|---|---|
| "Few left" for a product-level low label | "Only N left" with a product total | The API gives the number per size, not per product. A total would mislead |
| Return a `tone` name | Return CSS classes | Wording and looks stay separate: a rebrand touches components, a wording change touches only this file |
| Pure function | A React component | Trivial to test, usable in any component |

## 7. HOW TO TEST BY HAND
In Node, import the file and call it with the table in section 4. All 9 cases were run in the sandbox and passed. There is no web test runner in the project yet.

## 8. REUSE IN OTHER PROJECTS
Any app that hides precise numbers from the public (seats left, appointment slots, rooms) can copy this: label in, words out, one place.

## 9. RELATED FILES
`components/shared/StockBadge.js` (the tag), `components/shop/SizeChips.js` (the chips), API `utils/stockLabel.js` and `services/storefrontOptions.service.js` (where labels come from).

---

## ADDED IN BATCH 4c-3b (Week 30 Day 3): OWNER WORDS AND THE LOW-STOCK LINE

- `LOW_STOCK_AT = 3`: the web copy of the API's `utils/stockLabel.js` line. Keep them equal (a test checks the web side).
- `labelForStock(stock)`: number in, label out (`<= 0` sold_out, `1..3` low, above 3 in_stock). Used for the live row chips and preview.
- `ownerStockText(label, left)`: like `stockText` but never silent: the owner always gets a word, including "In stock" with tone `ok`. Shoppers get nothing for in-stock (calm shop window); owners want confirmation.
- `stockText` itself is unchanged, so every 4c-4a screen behaves as before.
