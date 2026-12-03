# FormCard.js: one numbered card of the Add/Edit product form

**FILE:** `apps/web/src/components/owner/FormCard.js`   **Added in:** Week 30 Day 3, Batch 4c-3b

## 1. WHY THIS FILE EXISTS
The form is six cards (Photo, About, Sizes, Who can see it, Check, and the bottom action card). Each needs the same frame: a number, a title, a tone (plain, orange outline, navy) and "show on phone only when it is my step". That frame is this component.

## 2. WHY IMPORTANT
Without it every card would repeat the same class strings; changing the card look would mean six edits (DRY broken). It also holds the phone rule in one place.

## 3. DANGER
On a phone, hidden cards are still in the page (CSS `hidden`, not removed), so their inputs keep their values while you move between steps. If you switch this to not rendering them, typed text is lost on Back/Next.

## 4. WHAT IT SOLVES
Same look everywhere, and the wizard (one step at a time on a phone, all cards on a laptop) with no JavaScript layout code.

## 5. SYSTEM DESIGN PRINCIPLE
Presentational ("dumb") component: gets props, draws, owns no data. **Responsive by CSS**: one markup, two layouts.

## 6. RULES
`tone` is `plain`, `orange` or `navy`. `showOnPhone` true gives `block`, false gives `hidden lg:block` (hidden on phones, visible from the `lg` laptop width up). Each card gets an id `card-N` so the form can scroll to the first problem.

## 7. PRACTICAL EXAMPLE
Step 3 on a phone: only the Sizes card has `showOnPhone` true. Rotate to a laptop width and all cards appear.

## 8. DECISIONS
Cards 3 (sizes) outlined orange and 4 and 5 navy follow the approved mockup (MainFinalA).

## 9. WHERE USED
`ProductForm.js`.

## 10. TRADEOFFS
Hidden-but-mounted cards cost a little memory; worth it to keep typed values.

## 11. HOW TO USE
`<FormCard number={3} title="Sizes, colours and stock" tone="orange" showOnPhone={step === 3}>...</FormCard>`

## 12. PIECE BY PIECE
Props: `number`, `title`, `tone`, `showOnPhone`, `children`. The tone picks border and header colours from a lookup object; the number sits in a round badge; `children` is whatever the card holds.

---

## UPDATE (Week 30 Day 5, Product form revamp): the folding card

**RELATED FILES (added):** [ProductStepTracker.js](../../../../src/components/owner/ProductStepTracker.js) · [productSteps.js](../../../../src/lib/productSteps.js) · [VisibilitySwitches.js](../../../../src/components/owner/VisibilitySwitches.js)

New optional props: `state` ('current' | 'done' | 'problem' | 'todo'), `summary`, `onOpen`, `headerRight`. With `state`, the card works in **one-step mode** on every screen: the current card is open with an orange outline; the others fold to a single line (peach number, orange tick or red `!`, the title, and the summary on the right) and are one big button that calls `onOpen`. The body is hidden with CSS, never removed, so typed values and errors survive. Without `state` the card behaves exactly as before (tone + `showOnPhone`).

**Line by line:** `CARD_BORDER` picks the outline per state; `TickIcon` is the white check as SVG; `if (state) { ... }` is the new branch and returns early, so the old return below it is untouched; `open ? 'block' : 'hidden'` keeps the children mounted.

**When something goes wrong:** a folded card shows no summary: the form passed `summary=''` (the step is not "done" yet). Tapping a folded card does nothing: `onOpen` was not passed.


---

## UPDATE (Week 30 Day 5, smaller sizes)

The page looked too large, so sizes were reduced in this file only (colours, logic and layout unchanged): titles `text-lg` to `text-base`, extra-bold to bold, 2px borders to 1px, card padding `p-5` to `p-4`, and buttons `min-h` 44/48 down to 38/40 (bottom bar buttons are `text-sm`). If something looks too small again, raise it back in this one file; nothing else depends on these numbers.
