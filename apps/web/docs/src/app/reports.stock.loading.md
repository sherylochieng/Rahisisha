**FILE: apps/web/src/app/(authed)/reports/stock/loading.js** (Week 31 Day 2)

RELATED FILES: [loading.js](../../../src/app/(authed)/reports/stock/loading.js), [reports.stock.page.md](reports.stock.page.md), [sales.loading.md](sales.loading.md).

## WHY THIS FILE EXISTS
Next.js shows it while the Stock report waits for the API: grey boxes where the tiles and table will be.

## WHY IMPORTANT / DANGER
A blank screen looks broken. It never fetches; `role="status"` and sr-only text announce loading.

## WHAT IT SOLVES
A slow phone connection shows boxes instead of white.

## SYSTEM DESIGN
Page layer, a loading boundary (a Next.js convention). Same shape as sales/loading.js.

## HOW TO USE
Nothing to call; it sits beside page.js.

## REUSE IN FUTURE PROJECTS
Copy for any server page; draw boxes the size of the real cards.

## LINE BY LINE
The outer div has `role="status" aria-busy="true" animate-pulse`; a sr-only sentence; a title box, a tab box, four tile boxes, one big box.

## WHEN SOMETHING GOES WRONG
Boxes forever: the API call is slow; look at the API.

## IF YOU ONLY READ THIS PART
Grey boxes while waiting; no logic.
