**FILE: apps/web/src/app/(authed)/customers/loading.js** (Week 31 Day 2)

RELATED FILES
- [loading.js](../../../src/app/(authed)/customers/loading.js) : the code.
- [customers.page.md](customers.page.md) : the page it stands in for.

## WHY THIS FILE EXISTS / WHY IMPORTANT
Next shows it instantly while the page fetches, so a slow phone never shows a blank screen.

## DANGER
Keep it light: no data, no fetching. Match the page's shapes so nothing jumps.

## WHAT IT SOLVES
Grey title, four grey tiles, a grey search bar and table.

## SYSTEM DESIGN
Layer: page (loading boundary). Principle: perceived speed, no logic.

## RULES
`role="status"`, `aria-busy="true"` and a hidden sentence for screen readers.

## HOW TO USE
Nothing to do; Next uses it for /customers.

## REUSE IN FUTURE PROJECTS
Copy beside any page and match its shapes.

## LINE BY LINE
A pulsing wrapper, the hidden "Loading your customers..." sentence, then grey blocks sized like the page (title, four tiles, search, table).

## WHEN SOMETHING GOES WRONG
Layout jumps on load: the grey shapes differ from the page.

## IF YOU ONLY READ THIS PART
Grey placeholders shaped like the page.
