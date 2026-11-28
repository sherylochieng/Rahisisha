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
