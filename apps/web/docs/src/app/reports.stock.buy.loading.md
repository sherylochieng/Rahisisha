**FILE: apps/web/src/app/(authed)/reports/stock/buy/loading.js** (Week 31 Day 2, tab C)

RELATED FILES
- [loading.js](../../../src/app/(authed)/reports/stock/buy/loading.js) : the code.
- [reports.stock.buy.page.md](reports.stock.buy.page.md) : the page it stands in for.
- [reports.stock.moved.loading.md](reports.stock.moved.loading.md) : the tab B twin.

## WHY THIS FILE EXISTS
Next.js shows it by itself while the page waits for the API: grey boxes shaped like the tiles, pills and list.

## WHY IMPORTANT / DANGER
Without it the screen is blank while waiting. It never fetches. `role="status"` and sr-only text tell a screen reader it is loading.

## SYSTEM DESIGN
Page layer, a Next.js loading boundary, same shape as the other tabs.

## REUSE IN FUTURE PROJECTS
Copy beside any server page; draw boxes the size of the real cards.

## LINE BY LINE
One wrapper with `animate-pulse`, a hidden sentence, boxes for the title, tab bar, four tiles, pills and the list.

## WHEN SOMETHING GOES WRONG
Boxes stay forever: the API call is slow; look at the API, not here.

## IF YOU ONLY READ THIS PART
Grey boxes while waiting.
