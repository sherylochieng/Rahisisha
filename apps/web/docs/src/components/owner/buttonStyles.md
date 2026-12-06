# buttonStyles.js: one stencil for every action button

**FILE:** `apps/web/src/components/owner/buttonStyles.js`   **Added in:** Week 30 Day 3, Products page, step 2a
**RELATED FILES:** [buttonStyles.md](buttonStyles.md) (its guide) · [ProductRow.js](../../../../src/components/owner/ProductRow.js) (six equal buttons) · [StockPanel.js](../../../../src/components/owner/StockPanel.js) (Save stock, Cancel) · [ShopLinkBar.js](../../../../src/components/owner/ShopLinkBar.js) (Copy link, Share on WhatsApp) · [AttentionBox.js](../../../../src/components/owner/AttentionBox.js) (small buttons) · [buttonStyles.test.mjs](../../../../tests/buttonStyles.test.mjs) (tested by) · [tailwind.config.js](../../../../tailwind.config.js) (brand colours; content folders Tailwind scans)

## 1. WHY THIS FILE EXISTS
Every action button on the Products page (Update stock, Edit, Copy link, Share on WhatsApp, View as buyer, Delete, Save stock,
Cancel and the small attention buttons) must be exactly the same size. This file holds that size once.

## 2. WHY IMPORTANT
You asked for equal-size buttons because mixed sizes looked untidy. If each button carried its own classes they would drift again
the next time someone edits one. Here a change to the stencil changes the whole screen.

## 3. DANGER
1. Tailwind builds a class only when it sees the WHOLE word in a file under src/components or src/app. Never build a class from
   pieces like `w-[${n}px]`: it would silently produce no style.
2. A greyed-out button must also be `disabled` or `aria-disabled`; the grey look alone does not stop a tap.

## 4. WHAT IT SOLVES
Real life: Copy link on a hidden product is greyed out at exactly the same 150 x 36 size, so the row never jumps around.

## 5. SYSTEM DESIGN
Layer: component helper (styles only, no React). Flow: ProductRow / StockPanel / ShopLinkBar / AttentionBox -> buttonStyles -> Tailwind.
In: a kind ('neutral' | 'primary' | 'dark' | 'danger' | 'small') and whether it is allowed. Out: a class string. Must never: contain
logic about products. Scale: constants, free. Part of Rahisisha's design system next to the brand colours in tailwind.config.js.

## 6. SYSTEM DESIGN PRINCIPLE
Single source of truth + DRY: one shape, several colours. Separation of concerns: how a button looks is apart from what it does.

## 7. RULES
1. Full-size buttons are 150 x 36 px (`w-[150px] h-9`). 2. The attention box uses the one small size 130 x 32. 3. Not allowed = `off`.
4. Colours come only from the brand colours (orange, navy, white, gray, a red for Delete).

## 8. WHY IT IS USED
ProductRow, StockPanel, ShopLinkBar and AttentionBox import it. The Add product link keeps its old look on purpose (it is a page title action).

## 9. PRACTICAL EXAMPLE
<button className={BTN.dark}>Update stock</button>   <button className={buttonClass('neutral', canShare)}>Copy link</button>

## 10. DECISIONS
- Strings instead of a component: Links, <a>, <span> and <button> all need the same look, and a component would hide which element is used.
- 150 px wide: fits "Share on WhatsApp" on one line with room to spare, and four buttons still wrap neatly on a phone.

## 11. WHERE USED
Step 2b components. Tested by tests/buttonStyles.test.mjs (all full-size kinds share one shape).

## 12. TRADEOFFS
+ One place to restyle. - A new colour needs a new entry (that is the point).

## 13. HOW TO USE
  import { BTN, buttonClass } from './buttonStyles';
  <Link className={BTN.neutral}>Edit</Link>
  <button disabled={!ok} className={buttonClass('primary', ok)}>Save</button>

## 14. REUSE IN FUTURE PROJECTS
(a) A salon booking app: the Book / Reschedule / Cancel buttons of one appointment row. (b) A school fees app: Pay / Receipt / Remind.
Copy the file, change the colours inside BTN, keep SHAPE. Checklist: copy buttonStyles.js and its test; make sure the folder is listed in
tailwind.config.js `content`.

## 15. WHEN SOMETHING GOES WRONG
- Buttons have different widths again: someone added a class beside BTN.x; remove it.
- A button has no colour: the class was built from pieces; write the whole word here.
- The test 'every full-size button shares one shape' fails: you changed SHAPE for one kind only.

## 16. LINE BY LINE
```js
const SHAPE = 'box-border inline-flex h-9 w-[150px] items-center justify-center whitespace-nowrap rounded-lg border px-0 text-sm font-semibold transition-colors';
```
`box-border` keeps the border inside the 150 px; `inline-flex ... items-center justify-center` centres the words; `h-9` = 36 px; `w-[150px]` fixed width; `whitespace-nowrap` never wraps the words; `rounded-lg` = 8 px corners (not too round); `px-0` stops padding changing the width.
```js
const OFF = 'cursor-not-allowed border-gray-200 bg-gray-50 text-gray-400';
```
The not-allowed look: pale grey and a "no" cursor.
```js
export const BTN = { neutral, primary, dark, danger, off, small }
```
`neutral` white + grey line; `primary` orange; `dark` navy; `danger` white with a red line and red words; `off` = SHAPE + OFF; `small` is the only different size (130 x 32) for the attention box.
```js
export function buttonClass(kind, enabled = true) { return enabled ? BTN[kind] : BTN.off; }
```
Returns the look you asked for, or the greyed look when `enabled` is false. Real life: the "closed" sign over a till without a cashier.

## 17. IF YOU ONLY READ THIS PART
One stencil for every button: 150 x 36, rounded 8 px. Use `BTN.kind` or `buttonClass(kind, allowed)`. Never add width classes beside it.

## UPDATE (Week 30 Day 5, Batch C1b)
Added three row buttons, 32 px high and as wide as their words: `compact` (white), `compactPrimary` (orange), `compactDark` (navy). Use them with `buttonClass('compactPrimary')`. Used by [StockRow.md](StockRow.md) (Update stock, Count stock, History) and the page's + Add product button. `small` is fixed 130 px and is unchanged.


## UPDATE (Week 30 Day 5, Batch C1b)
Added three row buttons, 32 px high and as wide as their words: `compact` (white), `compactPrimary` (orange), `compactDark` (navy). Use them with `buttonClass('compactPrimary')`. Used by [StockRow.md](StockRow.md) (Update stock, Count stock, History) and the page's + Add product button. `small` is fixed 130 px and is unchanged.


## UPDATE (Week 30 Day 5, Batch C1b)
Added three row buttons: `compact` (white with a grey border) and `compactPrimary` (orange) are both exactly 92 x 36 px, rounded like the Orders buttons, so a row of buttons lines up; `compactDark` is the content-wide navy 40 px button used for + Add product. Use them with `buttonClass('compactPrimary')`. Used by [StockRow.md](StockRow.md). `small` (130 px) is unchanged.


## UPDATE (Week 30 Day 5, Batch C1b)
Added three row buttons: `compact` (white with a grey border) and `compactPrimary` (orange) are both exactly 92 x 36 px, rounded like the Orders buttons, so a row of buttons lines up; `compactDark` is the content-wide navy 40 px button used for + Add product. Use them with `buttonClass('compactPrimary')`. Used by [StockRow.md](StockRow.md). `small` (130 px) is unchanged.

---

## UPDATE (Week 30 Day 5, Batch C1c web): row buttons and a red action

Three kinds were added (nothing removed): `row` and `rowPrimary` (88 wide, 32 tall, 12px bold; the Orders row button size, same as `THEME.rowButton` in [theme.js](../../../../src/lib/theme.js)) and `dangerSolid` (solid red, used for **Reduce stock** in [UpdateStockPanel.js](../../../../src/components/owner/UpdateStockPanel.js)). `compact` and `compactPrimary` stay for other pages. Use: `buttonClass('rowPrimary')`. A disabled `dangerSolid` becomes the normal grey "off" style.

---

## UPDATE (6 Dec, shared UI kit v1): rowActive

Added the kind `rowActive`: 88 x 32, 12px bold, light orange with an orange outline. It is the look of a row button whose panel is open, like a lit pill (`buttonClass(open ? 'rowActive' : 'rowPrimary')`).
