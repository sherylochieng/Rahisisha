# RestockCard.js: the dashboard's "Needs restocking" number card

**FILE:** `apps/web/src/components/owner/RestockCard.js`   **Added in:** Week 30 Day 3, Batch 4c-3b

## 1. WHY THIS FILE EXISTS
The third card on the dashboard: how many products are running low and how many are sold out, linking to the Products list.

## 2. WHY IMPORTANT
An owner opens the dashboard first thing. A number there turns "I should check my stock" into one tap.

## 3. DANGER
Numbers come from `GET /v1/dashboard` (`stockAttention: {low, soldOut}`). The page defaults them to 0 if an older API omits them, so this card never crashes; the cost is that it would say "All stocked up" against an old API.

## 4. WHAT IT SOLVES
Early warning before a product sells out.

## 5. SYSTEM DESIGN PRINCIPLE
Small presentational component; the counting is done once in SQL by the API (`countStockAttention`), not in the browser.

## 6. RULES
Both 0: "All stocked up" with the line "Nothing you count is low or sold out." Otherwise small pills such as "2 running low" (amber) and "1 sold out" (red). Whole card is a link to `/products`.

## 7. PRACTICAL EXAMPLE
2 products at 3 or fewer, 1 at zero: the card shows "Needs restocking" with those counts.

## 8. DECISIONS
Products with no counted stock are not counted at all (not tracked means not an alarm).

## 9. WHERE USED
`app/(authed)/dashboard/page.js`.

## 10. TRADEOFFS
Links to the full list rather than a filtered list (a stock filter on Products can come later).

## 11. HOW TO USE
`<RestockCard low={low} soldOut={soldOut} />`

## 12. PIECE BY PIECE
Props `low`, `soldOut` (default 0). A `Link` wraps the card; text switches on `low + soldOut === 0`.
