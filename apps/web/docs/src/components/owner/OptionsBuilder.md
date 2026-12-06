# OptionsBuilder.js: the tap screen for sizes, amounts, colours and stock

**FILE:** `apps/web/src/components/owner/OptionsBuilder.js`   **Added in:** Week 30 Day 3, Batch 4c-4

**RELATED FILES**
- [OptionsBuilder.js](../../../../src/components/owner/OptionsBuilder.js): the code this guide explains.
- [optionsBuilder.js](../../../../src/lib/optionsBuilder.js) ([guide](../../lib/optionsBuilder.md)): every rule and every word.
- [useOptionsBuilder.js](../../../../src/hooks/useOptionsBuilder.js) ([guide](../../hooks/useOptionsBuilder.md)): ticks, rebuild, row edits.
- [useDraftAction.js](../../../../src/hooks/useDraftAction.js) ([guide](../../hooks/useDraftAction.md)): typed boxes and their notes.
- [optionParts.js](../../../../src/components/owner/optionParts.js) ([guide](optionParts.md)): tap box, step heading, status chip.
- [SizesTable.js](../../../../src/components/owner/SizesTable.js) ([guide](SizesTable.md)): the card that shows this screen.
- [formParts.js](../../../../src/components/shared/formParts.js): `inputClass`, `FieldError`.
- [sizesTable.js](../../../../src/lib/sizesTable.js) ([guide](../../lib/sizesTable.md)): state shape, `rowStatus`, `sizesTotal`, `MAX_ROWS`.
- [optionsBuilder.test.mjs](../../../../tests/optionsBuilder.test.mjs) ([guide](../../../tests/optionsBuilder.test.md)): proves the rules this only draws.

## 1. WHY THIS FILE EXISTS
The inside of card 3 when a product has choices. Short numbered steps: **2** what do buyers choose between (Size or amount, Colour, Pattern, Something else), **3+** one shelf for each kind she tapped, **last** how many of each with the price shown clearly. She never names a column or types a combination.

## 2. WHY IMPORTANT
If the card is confusing, owners skip sizes and shop pages stay without choices. Every sentence is plain words. The price part says it out loud: this product costs KES 160; one choice costs more? type it in that row; empty means the product price.

## 3. DANGER
1. Drawing and editing only. Rules and words live in `lib/optionsBuilder.js`; never copy one here.
2. No copy of the table: typed words and notes live in `useDraftAction`; ticks and rebuilt rows live in `useOptionsBuilder` (which reads and writes the parent's `sizes`).
3. Rows are keyed by `row.key`, never by position.
4. `How many` counts PACKS (20 next to 1 L = twenty bottles); the screen says so when amounts are used. Owner-only: shoppers never see exact numbers.
5. Colour is never the only signal (chips have words, taps have ticks).

## 4. WHAT IT SOLVES
Mama Njeri taps Size, Colour, Pattern; S, L; Blue; Floral, Plain. Four rows appear. She types 2 in L Blue Floral, 180 as its price, removes a row she does not stock, and presses Add product.

## 5. SYSTEM DESIGN
**Layer:** component (owner area), a controlled dumb view.
```
Owner taps -> OptionsBuilder -> useOptionsBuilder / useDraftAction -> lib/optionsBuilder.js
 -> onChange(sizes) -> ProductForm state -> lib/sizesTable.js (validateSizes, sizesToBody) -> API -> Postgres
```
**In:** `sizes`, `errors`, `productPrice` (text, KES), `disabled`. **Out:** `onChange(nextSizes)`. **Never:** call the API or change what `sizesToBody` sends. **Depended on by:** SizesTable only. **Scale:** one browser, at most 30 rows drawn.

## 6. SYSTEM DESIGN PRINCIPLE
Dumb view over smart logic; single source of truth (`sizes.rows`); DRY (look from `optionParts`, words from the lib, behaviour from the hooks); accessibility.

## 7. RULES
1. Size or amount starts on; any kind can be switched on or off. 2. A kind with nothing ticked adds no rows. 3. Something else needs a name first (quick names or her own, at most 11 letters). 4. More than 30 rows shows a clear message (the form also blocks saving). 5. "Same number for every row" accepts whole numbers only. 6. Each row shows: the choice, How many, Different price, Buyers pay, what buyers see, Remove row.

## 8. PRACTICAL EXAMPLE
```jsx
<OptionsBuilder sizes={sizes} onChange={setSizes} errors={sizeErrors} productPrice="160" disabled={loading} />
```

## 9. DECISIONS
Tap boxes with the meaning under them instead of dropdowns (faster on a phone, she sees every choice). One row per combination because she wants a price on any row; rejected: size groups with one price per size. The price rule sits in a bordered box above the rows, not in a tooltip.

## 10. WHERE USED / TRADEOFFS
`SizesTable.js` (card 3 of `ProductForm.js`). + Very guided. - Longer than the old table for a one-choice product (tap only Size).

## 11. HOW TO USE
Keep `sizes` in state in the parent; render the component; save with `sizesToBody(sizes)`. This component does not save.

## 12. REUSE IN FUTURE PROJECTS
- **Salon booking app:** tap "Service length" and "Stylist", tick values, get one price row per pair. Swap the kind names in the lib; this file barely changes.
- **School fee tracker:** tap "Class" and "Term", get a fee row per pair.
Copy this file, the two hooks, `optionParts.js`, `optionsBuilder.js` and the test; change the vocab and the KES wording.

## 13. WHEN SOMETHING GOES WRONG
| Symptom | Cause | Fix |
|---|---|---|
| No rows appear | A kind is on but nothing is ticked, or "Something else" has no name | Tick a value / name it |
| A number jumps to another row | Missing or duplicate `row.key` | Rows must come from `newRow()` / `applyBuilder` |
| "Buyers pay KES ?" | `productPrice` empty or not a price | Pass the Price box text from ProductForm |
| Save refused: 30 rows | Too many ticks | Untick values (the screen counts) |
| Pressing Enter in a typed box saves the whole product | `preventDefault` missing on Enter | The typed boxes call it; keep that |

---

## LINE BY LINE
**Imports.** `formParts` gives the shared input look and error line. `MAX_ROWS`, `rowStatus`, `sizesTotal` come from `lib/sizesTable.js` (the status words are the SAME words buyers see). From `lib/optionsBuilder.js` come pure helpers and words. The two hooks and `optionParts` do the wiring and the drawing.

**`KindBox` (one shelf).**
```js
const shelf = shelfFor(builder, kind);
```
The title, quick values, prompt and placeholder come from the lib, so no word is written twice.
```js
const own = picked.filter((p) => !shelf.vocab.some(([label]) => label === p));
```
Words she typed that are not quick values still show as ticked taps ("Your own"), so she can untick them.
```js
const typed = useDraftAction((text) => { const result = addValue(builder, kind, text); if (result.added) onBuilder(result.builder); return { ok: result.added, note: result.note }; });
```
"Type it and press Add": the lib decides (cleaning, duplicates), the hook remembers the typing. The Enter key calls `submit` and `preventDefault()` so it never submits the product form.
For `size` it also draws "What kind of size?" (Clothing sizes / Amounts). For `other` it draws the name taps (Flavour, Scent, Material, Type) and a name box (`maxLength` = `MAX_OTHER_NAME`).

**`RowCard` (one choice).**
```js
const price = rowPrice(row, productPrice);
```
Her own price wins, empty means the product price. The card shows `Buyers pay KES 180` in orange with `different price`, or `same as product`. It notes "same as the product price, so you can leave it empty" and "very different ... check for an extra zero" as hints that never block saving. The title is the first choice; the rest are small tags (`Blue`, `Floral`). Stock and price inputs have real labels (`How many L Blue Floral`) and show their own error line.

**`OptionsBuilder` (the whole body).**
```js
const { builder, change, setRow, removeRow, fillAll } = useOptionsBuilder(sizes, onChange);
```
`builder` is never null here because SizesTable only renders this screen when it is not.
Step 2 draws the four `ChoiceCard`s from `KIND_CARDS`. Steps 3 and on draw one `KindBox` per kind that is on, numbered in order. The last step shows the price explainer, the packs note (only when amounts are ticked), the 30-row warning, the "same number" helper, the row cards, the general error line, the total (`sizesTotal`) and the reminder that buyers never see exact numbers.

## If you only read this part
Tap what it comes in, tap the values, fill in how many and any different price. All rules are in `lib/optionsBuilder.js`; this file only draws. Old products with odd column names never reach this screen (SizesTable keeps the old table for them).


---

## UPDATE (Week 30 Day 5, batch 2): `merged` prop

New prop `merged` (default false). When true the first picker is hidden, because [SizesTable.js](../../../../src/components/owner/SizesTable.js) now shows the one first question. Shelf steps are renumbered, and the long price explanation sits in a "What does this mean?" `<details>` with a short "Buyers pay KES X for each" line. The "Not in the list? Type it: [input] [Add]" row is unchanged. Without `merged` the component behaves as before.


---

## UPDATE (Week 30 Day 5, smaller sizes)

The page looked too large, so sizes were reduced in this file only (colours, logic and layout unchanged): titles `text-lg` to `text-base`, extra-bold to bold, 2px borders to 1px, card padding `p-5` to `p-4`, and buttons `min-h` 44/48 down to 38/40 (bottom bar buttons are `text-sm`). If something looks too small again, raise it back in this one file; nothing else depends on these numbers.

## UPDATE (Week 30 Day 7, Batch C2)
Every size row (`RowCard`) now has a "Different cost (KES)" box after "Different price". Empty means the product's Cost price box is used, and that value shows as the grey hint. The row grid gained one 160px column. Typing goes through `setRow`, which marks costs as touched. See [costPrice.md](../../lib/costPrice.md) and [CostPriceBox.md](CostPriceBox.md).
