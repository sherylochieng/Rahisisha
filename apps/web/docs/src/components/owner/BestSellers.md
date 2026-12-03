# BestSellers.js: the ranked "Best sellers" list

**FILE:** `apps/web/src/components/owner/BestSellers.js`   **Added in:** Week 30 Day 5

**RELATED FILES**
- [BestSellers.js](../../../../src/components/owner/BestSellers.js) (the code)
- [dashboard/page.js](../../../../src/app/%28authed%29/dashboard/page.js) (without money) and [sales/page.js](../../../../src/app/%28authed%29/sales/page.js) (with money)
- [salesView.js](../../../../src/lib/salesView.js) (`kes`)
- API: `readSales` in `apps/api/src/services/salesStats.service.js` (the ranking is done there)

## WHY THIS FILE EXISTS / WHY IMPORTANT
Two pages show the same ranking, one with money and one without. One component with a `showMoney` switch keeps them the same (DRY).

## DANGER
The order comes from the API (most sold first). This component never sorts, so if the API order changes the list changes. Items are keyed by `name`; two products with the same name in one list would clash (the API groups by name, so this cannot happen today).

## WHAT IT SOLVES
"1 Kitenge dress, 3 sold" so Amina knows what to restock first.

## SYSTEM DESIGN
Layer: component. `API -> page.js -> BestSellers -> ol`. In: `items [{name, sold, salesCents}]`, `showMoney`, `emptyText`. Out: a numbered list. Never: sort or sum.

## SYSTEM DESIGN PRINCIPLE / RULES
Thin shell. Empty list shows a calm sentence ("Nothing sold in this period yet."). Long names are truncated, the sold count never wraps.

## HOW TO USE
```jsx
<BestSellers items={sales.bestSellers} showMoney />
```

## REUSE IN FUTURE PROJECTS
Salon: most booked services. Farm marketplace: top produce. Rename the fields (`name`, `sold`) to match your API and keep the markup.

## WHEN SOMETHING GOES WRONG
Always empty: the API sent no `bestSellers` (page defaults to `[]`). Money missing: `showMoney` not passed. Wrong order: look at the API query, not here.

## LINE BY LINE
`items.length === 0` shows the empty sentence. `<ol className="divide-y ...">` is a numbered list with thin lines. The peach circle shows `index + 1`. The name is `flex-1 truncate`. The right side shows `{sold} sold` and, when `showMoney`, ` · KES x` from `kes(item.salesCents)`.

## IF YOU ONLY READ THIS PART
Draws a ranked list; the API decides the order.

## UPDATE (Week 30 Day 5)
Each row is now a link (bestSellerHref in salesView.js) to the Products list searched for that product's name, with a faint grey hover. Best sellers are counted by the name saved on the order, not by a product id, so a product renamed or deleted since the sale may show an empty search. The numbers, order and look are unchanged.
