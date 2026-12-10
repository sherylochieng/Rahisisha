# dashboard/page.js: the owner's home screen (server page)

**FILE:** `apps/web/src/app/(authed)/dashboard/page.js`   **Updated in:** Week 30 Day 3, Batch 4c-3b (this guide did not exist before)

## 1. WHY THIS FILE EXISTS
First screen after login: today's orders, wallet balance, the shop link card and the latest products, all from one call (`GET /v1/dashboard`).

## 2-6. IMPORTANCE, DANGER, SOLVES, PRINCIPLE, RULES
One call fills the page (no waterfall). The money shown is formatted from cents for display only. The shop link is built from the session's slug and the request host, never from visitor input.

## 7. ADDED IN BATCH 4c-3b: NEEDS RESTOCKING
The API now also returns `stockAttention: { low, soldOut }` (products at 1 to 3 in total, and at 0). The page reads it with a safe default (`?? {}` then 0 and 0) and shows a third card, `RestockCard`, linking to Products. The grid is `sm:grid-cols-2 lg:grid-cols-3`: three across on a laptop, two on a tablet, stacked on a phone.

## 8-12. DECISIONS, WHERE USED, TRADEOFFS, HOW TO USE, PIECE BY PIECE
Counting is done by the API in one SQL query, not in the page. Products with no counted stock are not alarms. Nothing was removed: the two original cards, the shop link card, the latest products list and the empty state are as before.

## UPDATE (Week 30 Day 5): the page is now Overview
The home screen is now called Overview (the address is still /dashboard). It shows four number cards (Sales today, Orders waiting for you, Customers, Wallet balance), the Sales this week bars, Messages waiting, the Restock card, Your shop, Best sellers and the shop link card, with Add product and View my shop at the top. The numbers come from the same /v1/dashboard call (new fields added by the API). The Latest products block is kept below. Words and maths live in salesView.js. Nothing was removed.

## UPDATE (Week 30 Day 5, clickable Latest products)
Each row in Latest products is now a link to that product's edit page (/products/<id>/edit) with a faint grey hover and an arrow. The name, price and status tag are the same as before.

## UPDATE (Week 30 Day 5, clickable Latest products)
Each row in Latest products is now a link to the Products list searched for that product (productsHref with q), so the owner sees it where it is listed and can edit it from there. It has a faint grey hover and an arrow. The name, price and status tag are the same as before.

## UPDATE (Week 31 Day 1, Batch C3: profit and best earners)
- **New card:** `<BestEarners profit={profit} />` now sits next to Best sellers in the bottom row ([BestEarners.md](../components/owner/BestEarners.md)).
- **New request:** `const profit = await serverGet(profitPath()).catch(() => null);` asks the API for this month's profit and the best five ([profitView.md](../lib/profitView.md)). The `.catch` matters: if the profit request fails (for example while a new API version deploys), the card says "not available" and the rest of Overview still opens.
- **Layout change:** the shop link card moved to its own row below (before, Best sellers and the shop link card shared the row). Nothing was removed.
- Real life: you open Overview, see what sold most and what earned most side by side.

## UPDATE (Week 31 Day 1, Overview in the shared look, "Option A")
Only the look changed; no card moved and no data changed. The page now uses [PageHeader](../components/shared/PageHeader.md) for the title row, [StatTile](../components/shared/StatTile.md) for the number cards, [SectionCard](../components/shared/SectionCard.md) for Sales this week, Best sellers and Latest products, [TagPill](../components/shared/TagPill.md) for the product status (Active green, Draft grey, Archived amber) and for the blue "This week" and "This month" tags, and [ColumnHeaderBar](../components/shared/ColumnHeaderBar.md) for the grey title bars. Words and colours of the tags come from [overviewView.md](../lib/overviewView.md).
New small tags: "Needs packing" on Orders waiting and "Reply needed" on Messages, only when something waits. "Best sellers this week" is now "Best sellers" with a "This week" tag. `StatCard` and the `STATUS_STYLES` map are no longer used here (the map is kept as a comment in the page). The profit request is still caught, so the page still opens when it fails.
Not done on purpose: the "Needs you today" page. That is a later step, mockup first.
Tests: [overviewLayout.test.md](../../tests/overviewLayout.test.md), [overviewView.test.md](../../tests/overviewView.test.md), [bestEarnersLayout.test.md](../../tests/bestEarnersLayout.test.md).
When something goes wrong: a card missing -> test 2 names it. Numbers navy again -> the old StatCard was pasted back (test 1).

## UPDATE (Week 31 Day 1, the "Needs you today" page)
A blue line now appears under the title when something needs the owner: "9 things need you today  Open Today", linking to [/today](today.page.md). It comes from `needYouLine()` in [todayView.md](../lib/todayView.md), uses the shared blue panel (`THEME.panel`), and is hidden when the count is 0. The request has `.catch(() => null)`, so a failure only hides the line and the Overview still opens (test 4 in [todayLayout.test.md](../../tests/todayLayout.test.md)).

## UPDATE (Week 31 Day 2, Stock report)
A small **Stock report** card was added in the right-hand column, above "Your shop". It opens `/reports/stock` (see [reports.stock.page.md](reports.stock.page.md)). Nothing else on the page changed.

## UPDATE (Week 31 Day 2, Setup checklist)
Overview shows no setup card or button of its own: the thin line from the layout appears above it, and it opens /setup. Overview now uses `<TrackedShopLinkCard />` in place of `<ShopLinkCard />` so a share ticks the checklist. The full card lives on the Set up my shop page. See [setup.page.md](setup.page.md). Nothing removed.

## Week 31 Day 3 additions (How customers buy)

Added an amber line above the blue one: '3 orders are waiting for payment (KES 4,500). Check your M-Pesa.' linking to /orders?filter=waiting. It reads GET /orders/overview and is skipped (null) if that request fails.

## Week 31 Day 4 update

The fourth tile is Money received (this week) for shops with no wallet lines, and still Wallet balance for shops that have wallet lines. Both read from GET /v1/dashboard.

## UPDATE (Week 31 Day 4, Interest and visits)

A row of four small tiles (Visits, WhatsApp taps, Calls, Orders this week) sits under the top tiles, each opening apps/web/src/app/(authed)/reports/interest/page.js. Numbers come from apps/web/src/lib/interestView.js interestOverviewTiles. If the request fails the row is hidden. Nothing was removed.
