**FILE: apps/web/src/components/owner/PaymentChoiceForm.js (Week 31 Day 2, choose how customers pay)**

RELATED FILES
- [PaymentChoiceForm.js](../../../../src/components/owner/PaymentChoiceForm.js) : the code.
- [useSavePayment.md](../../hooks/useSavePayment.md) : state and save.
- [setupView.md](../../lib/setupView.md) : choices, words, preview.
- [setup.payment.page.md](../../app/setup.payment.page.md) : the page that loads it.
- [setupLayout.test.md](../../../tests/setupLayout.test.md) : checks it.

## WHY THIS FILE EXISTS
The owner chooses how customers pay: WhatsApp, their own till, paybill or number, or (later) automatic M-Pesa. A live preview shows the customer's "Pay to" card while they type.

## WHY IMPORTANT / DANGER
This decides where a customer's money goes. The preview lets the owner catch a wrong number first. "Automatic M-Pesa" is shown as coming soon and is disabled; it must never be choosable. The amount and order in the preview are examples.

## WHAT IT SOLVES
Zawadi Fashions picks Till, types 5123456, sees "Pay to, Till number 5123456, Zawadi Fashions", taps Save.

## SYSTEM DESIGN
Layer: component (client form). `page -> [PaymentChoiceForm] -> useSavePayment -> PUT /v1/setup/payment`. Principles: thin component, labels tied to boxes, errors beside the box with `aria-describedby`.

## RULES
Radio group of three choices. Boxes only for "My till, paybill or number". A paybill adds an account box. Errors in red under the box. A note about automatic M-Pesa for later.

## HOW TO USE
`<PaymentChoiceForm initialPayment={setup.payment} shopName={tenant.name} />`

## REUSE IN FUTURE PROJECTS
Salon app: deposit payment. Farm marketplace: how buyers pay. Change the choices and the preview words.

## LINE BY LINE
`useSavePayment` supplies `draft`, `problems`, `saved`, `error`, `loading`. `payPreview` builds the right-hand card. The three radios come from `PAY_CHOICES` (disabled ones are greyed). The kind select and number box come from `KIND_CHOICES`. Save is a submit button that shows "Saving..." while loading.

## WHEN SOMETHING GOES WRONG
Save does nothing: a red message is showing. Preview shows "(your number)": the number box is empty.

## IF YOU ONLY READ THIS PART
Pick, type, check the preview, Save.

## Week 31 Day 3 additions

The till / paybill / number boxes were moved, unchanged in behaviour, into the shared `PayDetailsFields.js` (idPrefix "pay" keeps the same ids), so How customers buy can reuse them (DRY). One test in tests/setupLayout.test.mjs (test 6) now checks the shared component for the labels.
