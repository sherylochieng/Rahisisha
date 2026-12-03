# sales/page.js: the owner's Sales page

**FILE:** `apps/web/src/app/(authed)/sales/page.js`   **Added in:** Week 30 Day 5

**RELATED FILES**
- [page.js](../../../src/app/%28authed%29/sales/page.js) (the code) and [loading.js](../../../src/app/%28authed%29/sales/loading.js) with guide [sales.loading.md](sales.loading.md)
- [salesView.js](../../../src/lib/salesView.js) (tabs, words, bars) and its guide [salesView.md](../lib/salesView.md)
- [StatCard.js](../../../src/components/owner/StatCard.js), [SalesBars.js](../../../src/components/owner/SalesBars.js), [BestSellers.js](../../../src/components/owner/BestSellers.js)
- [Sidebar.js](../../../src/components/owner/Sidebar.js) (the Sales menu item)
- API: `GET /v1/sales` in `apps/api/src/controllers/sales.controller.js`

## WHY THIS FILE EXISTS
The owner needs one place to answer "how did I sell?" for Today, Last 7 days, Last 30 days or This month.

## WHY IMPORTANT / DANGER
Money numbers. The page counts nothing; it draws what the API says, so it cannot disagree with the Overview. If the API fails, `serverGet` throws and the error page shows; we never draw fake zeros.

## WHAT IT SOLVES
Amina taps Last 30 days: total, compare with the 30 days before, orders, average order, a bar per day, best day, best sellers and what to restock.

## SYSTEM DESIGN
Layer: page (Server Component).
```
browser /sales?period=30d -> page.js (YOU ARE HERE) -> parseSalesParams -> serverGet('/sales?period=30d') -> API -> Postgres RLS
                                                   -> StatCard / SalesBars / BestSellers
```
In: the address. Out: HTML. Never: touch the database or the clock; never trust the period word without `parseSalesParams` (the API checks again).

## SYSTEM DESIGN PRINCIPLE / RULES
Separation of concerns, DRY, defence in depth. Tabs are real links so they can be bookmarked. Only paid, packed, sent and delivered orders count (the API decides). Empty periods show calm words.

## HOW TO USE
Open `/sales`; tap a tab. Default Last 7 days is plain `/sales`; others are `/sales?period=today`, `30d`, `month`.

## REUSE IN FUTURE PROJECTS
Salon: a Bookings report with the same tabs. Farm marketplace: Produce sold. Copy the page, change the endpoint and card words.

## WHEN SOMETHING GOES WRONG
| Symptom | Cause | Where |
| --- | --- | --- |
| All zeros on Today | nothing paid yet today | the Overview card should agree |
| Error page | API down or not signed in | API logs, `serverGet` |
| Tab does nothing | `salesHref` and `PERIOD_TABS` disagree | salesView.js |
| What to do missing | nothing sold out, low or slow (good news) | the API `attention` field |

## LINE BY LINE
`const { period } = parseSalesParams(await searchParams)`: `searchParams` is a Promise in this Next.js, a bad word becomes 7d. `serverGet('/sales?period=...')` fetches with the login cookie. `percentVersusBefore`, `bestDay`, `adviceItems`, `barView` turn the answer into words and bars. The `<nav>` maps `PERIOD_TABS` to `Link` pills (orange when active, `aria-current="page"`, scrolls sideways on a small phone). A 3-column grid holds Total sales, Orders, Average order. Bars take two thirds, Best sellers one third. The What to do box draws only when `advice.length > 0`; each row has a Restock or See products button.

## IF YOU ONLY READ THIS PART
Tabs in the address, numbers from the API, words and bars from salesView. Nothing is counted here.

## UPDATE (Week 30 Day 5, Selling slowly)
The bars card is now full width. Under it, Best sellers and the new Selling slowly card (id selling-slowly, component SlowSellers, rows from slowSellersView) sit side by side. The What to do box now has a thin orange outline and its not-sold button jumps to the Selling slowly card. Nothing was removed.

## UPDATE (Week 30 Day 5, Selling slowly)
The bars card is now full width. Under it, Best sellers and the new Selling slowly card (id selling-slowly, component SlowSellers, rows from slowSellersView) sit side by side. The What to do box now has a thin orange outline and its not-sold button jumps to the Selling slowly card. Nothing was removed.
