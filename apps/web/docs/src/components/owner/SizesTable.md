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
