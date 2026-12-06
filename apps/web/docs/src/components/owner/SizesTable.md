# SizesTable.js: the sizes, colours and stock table (the screen)

**FILE:** `apps/web/src/components/owner/SizesTable.js`   **Added in:** Week 30 Day 3, Batch 4c-3b
**Brain:** `lib/sizesTable.js` (all rules live there)

## 1. WHY THIS FILE EXISTS
This is the table the owner types into: the "this comes in different sizes or colours" switch, the two column names, one row per choice (value, stock, optional price) with a status chip, "Add another", a total, and the single stock box for products without sizes.

## 2. WHY IMPORTANT
Stock is what stops a shop selling what it does not have. If the table is confusing, owners will not fill it, and the shopper-side labels (Few left, Sold out) will lie.

## 3. DANGER
- It is **controlled**: it never keeps its own copy. If you add local state here it will disagree with the form and the saved data.
- Each row's React `key` is the row's own `key`, not its position. Using the index makes typing jump between rows after a Remove.
- Never show the exact stock number to shoppers; this screen is owner-only.

## 4. WHAT IT SOLVES
One screen for three cases: sizes only, sizes plus colours, no sizes at all (one stock number).

## 5. SYSTEM DESIGN PRINCIPLE
Controlled presentational component over a pure rules library. **Responsive CSS grid**: on a laptop a real table row, on a phone each row becomes a small stacked card (labels appear above boxes; on `md` and up they are screen-reader-only).

## 6. RULES
Switch ON starts with one blank row. Switch OFF keeps the rows in memory (turning it back on restores them) but saves as plain stock. Second column appears only when its name is filled. "Add another" stops at 30 rows. Each row has a Remove button.

## 7. PRACTICAL EXAMPLE
Dress in S/M/L: switch on, type S 4, Add another, M 2, L 0. Chips say "In stock", "Only 2 left", "Sold out". Total line: "6 items in total".

## 8. DECISIONS
Chips use the **same words buyers see** (`rowStatus`), so the owner learns what shoppers will read. Wording: "Buyers see 'In stock', 'Only 2 left' or 'Sold out'. They never see your exact numbers." Updating automatically after M-Pesa payments is shown as "coming soon" (Batch 5).

## 9. WHERE USED
`ProductForm.js` card 3.

## 10. TRADEOFFS
Two layouts from one grid via CSS means slightly dense class strings; chosen over duplicate phone/laptop markup.

## 11. HOW TO USE
`<SizesTable sizes={sizes} onChange={setSizes} errors={sizeErrors} disabled={loading} />`

## 12. PIECE BY PIECE
- `Cell`: one labelled input with its error line. Inputs have real labels like "Size, row 1" so screen readers and tests can find them.
- The switch is a `role="switch"` button with `aria-checked`.
- Column names: first required when on, second optional ("Only sizes? Leave this empty.").
- `updateRow`, `addRow`, `removeRow`: build a new table object and call `onChange` (never mutate).
- Footer: total from `sizesTotal`; plain-stock box when the switch is off.

---

## ADDED (Week 30 Day 3, Batch 4c-4): the card now leads to a tap screen

**RELATED FILES (added):** [OptionsBuilder.js](../../../../src/components/owner/OptionsBuilder.js) ([guide](OptionsBuilder.md)), [optionParts.js](../../../../src/components/owner/optionParts.js) ([guide](optionParts.md)), [useOptionsBuilder.js](../../../../src/hooks/useOptionsBuilder.js) ([guide](../../hooks/useOptionsBuilder.md)), [optionsBuilder.js](../../../../src/lib/optionsBuilder.js) ([guide](../../lib/optionsBuilder.md)).

**What changed, in plain words**
1. The card now starts with an orange guide box ("Add your stock here") and **step 1: How do you sell this product?** Two big boxes, "One kind only" and "Different choices", replace the small on/off switch. They do the same job (`chooseKind` -> `switchTo`, or the old `toggle()` for old products).
2. When the product has choices and the saved names can be shown as taps (`builder` is not null), the card shows `<OptionsBuilder/>` (steps 2 and on). Otherwise it shows the OLD typed table, unchanged, so an older product with unusual column names never loses a row.
3. New optional prop `productPrice` (the Price box text from `ProductForm`), so the screen can say what buyers will pay.
4. The status chip is now the shared `StatusChip` (the colours are written once in `optionParts.js`).

**What was removed or adjusted, and why**
- The local `CHIP_TONES` table: moved to `optionParts.js` (one definition for both screens).
- The switch markup: replaced by the two step-1 boxes (same job, same `toggle()` for the old table).
- The `{on ? (` branch: now `{on && builder !== null ? (<OptionsBuilder/>) : on ? (...old table...)}`; the old table text is unchanged.
- The function signature gained `productPrice = ''`.

**WHEN SOMETHING GOES WRONG (added)**
- A product opens in the old typed table: its saved names are not Size/Amount, Colour, Pattern, and one custom name in that order. Safe fallback (see the optionsBuilder guide, rule 6).
- Tapping "Different choices" shows no rows: correct, nothing is ticked yet (no blank row on purpose).

**Piece by piece (added):** `chooseKind(want)` = the two big boxes of step 1; `builder` = the ticks for the tap screen, or `null` = use the old table; `switchTo` (from the hook) = false means "use the old switch".

---

## UPDATE (Week 30 Day 5, Product form revamp): first question starts unanswered (logic unchanged)

**RELATED FILES (added):** [SizeNudge.js](../../../../src/components/owner/SizeNudge.js) · [stockNudge.js](../../../../src/lib/stockNudge.js) · [ProductForm.js](../../../../src/components/owner/ProductForm.js)

The four questions, the tap screen (OptionsBuilder), the typed table and every rule in `lib/sizesTable.js` are **unchanged**. Added, all optional with safe defaults: `answered` (default true; while false neither big card is highlighted and nothing below shows), `onAnswer`, `answerError`, `nudgeOpen`, `onNudgeYes`. `chooseKind` now first calls `onAnswer()`, so tapping either box counts as answering Question 1. The orange guide box became one short peach line, and a small note under "Items in stock" says leaving it empty means no Sold out and no low-stock warnings.

**When something goes wrong:** the stock card is empty after the two boxes: `answered` is false; tap a box. The sizes question never appears: see `stockNudge.md`. An older screen hides its stock card: it must not pass `answered={false}`; the default is true.


---

## UPDATE (Week 30 Day 5, batch 2): the one first question

For products that use the tap screen (`builder !== null`), SizesTable now shows ONE question: "What do buyers choose from? Tap all that fit." with boxes Size or amount, Colour, Pattern, Something else, and an exclusive "Only one kind" box.
- A kind tap calls `tapKind(kind)`, which calls `onAnswer()` then `tapKindCard` ([optionsBuilder.js](../../../../src/lib/optionsBuilder.js)).
- "Only one kind" calls `chooseKind(false)` (clears the others).
- The size reminder's "No, add sizes" calls `addSizes()` (taps the Size box).
- Old products that need the typed table (`builder === null`) still see the old two big boxes.
- `<OptionsBuilder merged />` hides its own picker.
Nothing was removed; the old block is wrapped in `builder === null`.

When something goes wrong: boxes all look unticked on a new product, this is correct until the owner answers (`answered`). Look at `on={answered && ...}`.

## UPDATE (Week 30 Day 7, Batch C2)
The older typed table (for products that cannot use the tap screen) has a "Cost if different" column after "Price if different". Empty means the product's Cost price box is used. Typing uses `setRowCost` from [costPrice.md](../../lib/costPrice.md) so costs are marked touched. Both column-width lists gained one 110px column.
