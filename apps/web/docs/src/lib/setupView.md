**FILE: apps/web/src/lib/setupView.js (Week 31 Day 2, Setup checklist: words and rules)**

RELATED FILES
- [setupView.js](../../../src/lib/setupView.js) : the code.
- [setupView.test.md](../../tests/setupView.test.md) : the checks.
- [SetupCard.md](../components/owner/SetupCard.md), [SetupLine.md](../components/owner/SetupLine.md), [PaymentChoiceForm.md](../components/owner/PaymentChoiceForm.md) : draw what this decides.
- [useSavePayment.md](../hooks/useSavePayment.md) : sends the body this builds.
- API twin: [setup.service.md](../../../../api/docs/src/services/setup.service.md), [setupParams.md](../../../../api/docs/src/services/setupParams.md).

## WHY THIS FILE EXISTS
The API says which steps are done. This file decides the words, the links, the progress bar, the number checks and the "Pay to" preview. All pure functions, so plain `node --test` proves them.

## WHY IMPORTANT
The card is the first thing a new owner sees. A wrong "next step" sends them to the wrong page; a wrong preview promises a customer wording that is not true.

## DANGER
`PAY_METHODS` and `PAY_KINDS` must equal the API lists (test 9 compares them). The number rules must equal `setupParams.js`. Never put money or secrets here. This file never ticks a step: only the API does.

## WHAT IT SOLVES
`{ steps: 2 done }` becomes "2 of 4 done", a 50% bar, the payment step flagged next. Till 5123456 for Zawadi Fashions becomes a "Pay to" preview.

## SYSTEM DESIGN
Layer: lib (functional core). `API /v1/setup -> page (server) -> [setupView] -> SetupCard / SetupLine`; `form -> [paymentBody] -> API`. Principles: single source of truth (API decides done), functional core, defence in depth (quick check here, API check, database check), DRY (card and line share one next-step rule).

## RULES
1. Unknown step keys from the API are ignored. 2. A missing, broken or complete setup gives `null` (nothing drawn). 3. Till and paybill are 5 to 7 digits; paybill needs an account name (1 to 30); send money needs a Kenyan mobile. 4. "Automatic M-Pesa" is listed but disabled. 5. The preview is wording only and marks amounts as examples.

## HOW TO USE (worked example)
```js
const card = setupCardView(await serverGet(SETUP_API_PATH));   // null or { title, doneText, percent, steps }
const line = setupLineView(setup);                              // { text, linkText: 'Set up my shop', href: '/setup' } or null
const body = paymentBody({ choice: 'manual', kind: 'till', number: '5123456' });   // { method, kind, number }
```

## REUSE IN FUTURE PROJECTS
1. Salon app: change `STEPS` to add a service, set hours, choose deposits, share the booking link. 2. Farm marketplace: add produce, pick a pickup point. Copy the file and its test; change `STEPS` and the preview words.

## LINE BY LINE
- `STEPS`: key to title, hint, link and button word. Order comes from the API.
- `knownSteps`: keeps only known keys and joins them with their words, so a newer API cannot crash an older page.
- `setupCardView`: counts done steps, `percent = round(done/total*100)`, flags the first undone step `isNext`.
- `setupLineView`: the thin line for every page except /setup, Overview included. It opens the Set up my shop page (`SETUP_PAGE_HREF`, `/setup`), where all steps live.
- `hideSetupLine`: true only on `/setup*` (the full card is there).
- `PAY_CHOICES`, `KIND_CHOICES`, `AUTO_NOTE`: the words of the payment page.
- `paymentDraft` / `toLocal`: the saved choice becomes form values; `254712345678` shows as `0712 345 678`.
- `paymentProblems`: quick checks with the API's rules.
- `paymentBody`: only the fields the choice needs (the API refuses unknown fields).
- `apiProblems`: keeps only the boxes the form has.
- `payPreview`: the customer's "Pay to" card; amount and order are labelled examples.

## WHEN SOMETHING GOES WRONG
Card shows for a finished shop: the API `complete` is false (for example a product was hidden). "2 of 3": the API sent an unknown key. A valid till is refused in the browser: the rule here drifted from the API.

## IF YOU ONLY READ THIS PART
The API decides what is done; this file decides how it is said and what the next tap is.

## UPDATE (Week 31 Day 2, Sidebar groups and contact step)
New `setupNavView(setup)`: `{ text: 'Set up my shop', count: '2 of 4', href: '/setup' }` or `null` when ready; it feeds the sidebar and phone menu button. Step 1 now reads "Add how customers reach you" (hint "A WhatsApp or call number", button "Add contact"), because the API now ticks it for a WhatsApp or a call number.

## UPDATE (Week 31 Day 2, button and steps stay when the shop is ready)
New `setupStepsView(setup)`: the same view as the card but also when everything is done (`complete: true`, title "Your shop is ready", 4 of 4). The Set up my shop page uses it, so a ready shop can still open and change every step. `setupCardView` (Overview card logic, thin line) still returns `null` when complete. `setupNavView` now stays when ready and says `Ready` (`complete: true`); it is `null` only when the setup could not be read. The thin line still hides when the shop is ready.

## Week 31 Day 3 additions (How customers buy)

The payment step now opens `/setup/buying` (How customers buy) instead of `/setup/payment`. The old `/setup/payment` page and its form still exist and still work. One expectation in tests/setupView.test.mjs changed to the new href.
