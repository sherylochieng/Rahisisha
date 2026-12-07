**FILE: apps/web/src/app/(authed)/reports/stock/moved/loading.js** (Week 31 Day 2, tab B)

RELATED FILES
- [loading.js](../../../src/app/(authed)/reports/stock/moved/loading.js) : the code.
- [reports.stock.moved.page.md](reports.stock.moved.page.md) : the page it stands in for.
- [reports.stock.loading.md](reports.stock.loading.md) : the tab A twin.

## WHY THIS FILE EXISTS
Next.js shows it by itself while the page waits for the API: grey boxes shaped like the tiles, reasons card and table.

## WHY IMPORTANT / DANGER
Without it the screen is blank while waiting. It never fetches. `role="status"` and sr-only text tell a screen reader it is loading.

## SYSTEM DESIGN
Page layer, a Next.js loading boundary, same shape as tab A.

## REUSE IN FUTURE PROJECTS
Copy beside any server page; draw boxes the size of the real cards.

## LINE BY LINE
One wrapper with `animate-pulse`, a hidden sentence, boxes for the title, tab bar, pills, four tiles, the reasons card and the table.

## WHEN SOMETHING GOES WRONG
Boxes stay forever: the API call is slow; look at the API, not here.

## IF YOU ONLY READ THIS PART
Grey boxes while waiting.
