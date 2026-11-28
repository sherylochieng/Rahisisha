# productFields.js: the product form's fixed facts and its two basic checks

**FILE:** `apps/web/src/lib/productFields.js`   **Added in:** Week 30 Day 3, Batch 4c-3b

## 1. WHY THIS FILE EXISTS
The Add/Edit form needs a few things that are not screens: the five phone steps, the three status choices, and the check for the "About the product" box (name and price). They sit here so the form file stays about layout.

## 2. WHY IMPORTANT
The phone wizard needs to know which step holds which error (to jump back to the step with the problem). Having `STEPS` and `validateAbout` together makes that a lookup, not guesswork.

## 3. DANGER
`MAX_PRICE_CENTS` (2,147,483,647) is the largest number the database column can hold; `MAX_NAME_LENGTH` (200) matches the API. Change either side alone and saves fail with a confusing 400.

## 4. WHAT IT SOLVES
One list of steps and one list of statuses used by the form, the progress bar and the review step.

## 5. SYSTEM DESIGN PRINCIPLE
Data as constants, checks as pure functions (testable without a browser), screens only render.

## 6. RULES
- Name: required, up to 200 letters. Price: required, a positive amount in shillings that fits the limit.
- Steps (in order): Photo, About the product, Sizes and stock, Who can see it, Check and add.
- Statuses: `active` "Active (buyers can see it)", `draft` "Draft (only you can see it)", `archived` "Archived (hidden, but kept)".

## 7. PRACTICAL EXAMPLE
She leaves the name blank on step 2 and taps Next on a phone: `validateAbout` returns `{name: 'Enter the product name.'}`, the form stays on step 2 and shows the message.

## 8. DECISIONS
Five phone steps (approved in the mockup) instead of one long page; on a laptop every card shows at once. Status words explain themselves so nobody has to guess what "archived" does.

## 9. WHERE USED
`components/owner/ProductForm.js`. Tests: last two tests in `tests/sizesTable.test.mjs`.

## 10. TRADEOFFS
The checks repeat what the API enforces. Accepted: instant feedback in the form, API stays the final guard.

## 11. HOW TO USE
`const problems = validateAbout({ name, price }); if (Object.keys(problems).length) { ...show them... }`

## 12. PIECE BY PIECE
`STEPS` (id, title per step) drives the progress bar "Step N of 5" and Back/Next. `STATUS_OPTIONS` fills the Status dropdown. `validateAbout` returns an object of messages keyed by box name (empty object = fine).
