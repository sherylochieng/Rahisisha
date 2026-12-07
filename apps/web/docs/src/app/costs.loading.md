**FILE: apps/web/src/app/(authed)/costs/loading.js** (Week 31 Day 2)

RELATED FILES: [loading.js](../../../src/app/(authed)/costs/loading.js), [costs.page.md](costs.page.md), [sales.loading.md](sales.loading.md).

## WHY THIS FILE EXISTS
Next.js shows it while the Add costs page waits for the API, so you see grey boxes where the list will be.

## WHY IMPORTANT / DANGER
A blank screen looks broken. It never fetches; `role="status"` and sr-only text announce loading.

## WHAT IT SOLVES
A slow phone connection shows boxes instead of white.

## SYSTEM DESIGN
Page layer, a loading boundary (a Next.js convention). Same shape as sales/loading.js; principle: design every state.

## HOW TO USE
Nothing to call; it sits beside page.js.

## REUSE IN FUTURE PROJECTS
Copy for any server page; draw boxes the size of the real card.

## LINE BY LINE
The outer div has `role="status" aria-busy="true" animate-pulse`; a sr-only sentence; a title box; a card with four row-sized boxes.

## WHEN SOMETHING GOES WRONG
Boxes forever: the API call is slow; look at the API, not here.

## IF YOU ONLY READ THIS PART
Grey boxes while waiting; no logic.
