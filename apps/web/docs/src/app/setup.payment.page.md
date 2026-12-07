**FILE: apps/web/src/app/%28authed%29/setup/payment/page.js (Week 31 Day 2, step 3 page)**

RELATED FILES
- [page.js](../../../src/app/%28authed%29/setup/payment/page.js) : the code.
- [PaymentChoiceForm.md](../components/owner/PaymentChoiceForm.md) : the form.
- [setupView.md](../lib/setupView.md), [ownerShop.md](../lib/ownerShop.md) : helpers.
- [setup.payment.loading.md](setup.payment.loading.md), [setup.page.md](setup.page.md) : neighbours.

## WHY THIS FILE EXISTS
Loads what the shop saved before (so the form starts filled in) and the shop's name (for the preview).

## WHY IMPORTANT / DANGER
Step 3 decides where customers send money. The shop name comes from the session (`ownerShop`), never the address bar. Errors are loud.

## WHAT IT SOLVES
Zawadi Fashions opens the page, sees last week's choice and can change it.

## SYSTEM DESIGN
Layer: page (server). `browser -> [payment/page] -> serverGet('/setup') -> PaymentChoiceForm (client)`. Principle: server loads, client edits.

## RULES
No `'use client'`. `setup.payment` may be null: the form starts on WhatsApp.

## HOW TO USE
Open `/setup/payment` while signed in.

## REUSE IN FUTURE PROJECTS
Any settings sub-page: load on the server, hand to a client form.

## LINE BY LINE
Fetch setup and shop; draw the header with a Back to setup link; draw the form with `initialPayment` and `shopName`.

## WHEN SOMETHING GOES WRONG
Error page: `/v1/setup` failed (migration 044 missing?).

## IF YOU ONLY READ THIS PART
Load saved choice, hand it to the form.
