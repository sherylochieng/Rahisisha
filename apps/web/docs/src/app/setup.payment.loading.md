**FILE: apps/web/src/app/%28authed%29/setup/payment/loading.js (Week 31 Day 2, grey boxes for step 3)**

RELATED FILES
- [loading.js](../../../src/app/%28authed%29/setup/payment/loading.js) : the code.
- [setup.payment.page.md](setup.payment.page.md) : the page it stands in for.

## WHY THIS FILE EXISTS
Next shows it at once while the payment page fetches.

## WHY IMPORTANT / DANGER
Keep it light. Match the two columns so nothing jumps.

## WHAT IT SOLVES
A grey form card and a grey preview card.

## SYSTEM DESIGN
Layer: page (loading boundary). Principle: perceived speed; no logic.

## RULES
`role="status"` with a hidden sentence.

## HOW TO USE
Nothing to do; Next uses it for `/setup/payment`.

## REUSE IN FUTURE PROJECTS
Copy beside any two-column page.

## LINE BY LINE
A pulsing wrapper, a title bar and a two-column grid of grey cards.

## WHEN SOMETHING GOES WRONG
Layout jumps on load: shapes differ from the page.

## IF YOU ONLY READ THIS PART
Grey placeholders for the two columns.
