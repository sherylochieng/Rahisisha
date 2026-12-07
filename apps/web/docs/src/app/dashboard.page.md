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
