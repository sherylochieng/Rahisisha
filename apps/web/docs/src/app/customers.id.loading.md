**FILE: apps/web/src/app/(authed)/customers/[id]/loading.js** (Week 31 Day 2)

RELATED FILES
- [loading.js](../../../src/app/(authed)/customers/[id]/loading.js) : the code.
- [customers.id.page.md](customers.id.page.md) : the page it stands in for.

## WHY THIS FILE EXISTS / WHY IMPORTANT
Shown instantly while one customer is fetched, so a slow phone never shows a blank screen.

## DANGER
Keep it light: no data, no fetching.

## WHAT IT SOLVES
Grey back link, name, four tiles and an order list.

## SYSTEM DESIGN
Layer: page (loading boundary). Principle: perceived speed, no logic.

## RULES
`role="status"`, `aria-busy="true"` and a hidden sentence.

## HOW TO USE
Nothing to do; Next uses it for /customers/[id].

## REUSE IN FUTURE PROJECTS
Copy beside any detail page.

## LINE BY LINE
Pulsing wrapper, hidden "Loading this customer..." sentence, then grey blocks sized like the page.

## WHEN SOMETHING GOES WRONG
Layout jumps on load: shapes differ from the page.

## IF YOU ONLY READ THIS PART
Grey placeholders shaped like the customer page.
