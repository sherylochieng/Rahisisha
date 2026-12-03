# AttentionBox.js: "Needs your attention"

**FILE:** `apps/web/src/components/owner/AttentionBox.js`   **Added in:** Week 30 Day 3, Products page, step 2a
**RELATED FILES:** [AttentionBox.md](AttentionBox.md) (its guide) · [productsView.js](../../../../src/lib/productsView.js) (attentionItems) · [buttonStyles.js](../../../../src/components/owner/buttonStyles.js) (small button) · [page.js](../../../../src/app/%28authed%29/products/page.js) (draws it) · `apps/web/apps/api/src/services/productCounts.service.js` (the numbers)

## 1. WHY THIS FILE EXISTS
Tells you at a glance what needs a decision today: products sold out, low in stock, never counted, or hidden, each with a button that opens that list.

## 2. WHY IMPORTANT
A sold-out product loses sales silently. This box puts the problem in front of you before you scroll.

## 3. DANGER
1. It must draw nothing when all is well, or the page nags.
2. The lines come from attentionItems (lib/productsView.js); never write the sentences here.

## 4. WHAT IT SOLVES
Real life: "2 products are sold out. Buyers see Sold out." with a button that opens exactly those two.

## 5. SYSTEM DESIGN
Layer: component (server-safe, no hooks). Flow: page.js -> GET /products/summary -> AttentionBox -> attentionItems. In: counts. Out: a box or nothing.
Must never: fetch data. Scale: at most 4 lines.

## 6. SYSTEM DESIGN PRINCIPLE
Functional core, thin shell: the lib decides the text, the component draws it.

## 7. RULES
1. Order: sold out, low, not counted, hidden. 2. Buttons are plain links to the filtered list.

## 8. WHY IT IS USED
Top of /products.

## 9. PRACTICAL EXAMPLE
<AttentionBox counts={counts} />

## 10. DECISIONS
- Links, not buttons with state: the filter is in the address, so it also works on refresh and can be shared.

## 11. WHERE USED
app/(authed)/products/page.js.

## 12. TRADEOFFS
+ No client code. - Counts are as fresh as the page load (refreshed after each save).

## 13. HOW TO USE
  <AttentionBox counts={{ soldOut: 2, low: 1, notCounted: 0, hidden: 0 }} />

## 14. REUSE IN FUTURE PROJECTS
(a) A pharmacy: "3 medicines expire this month". (b) A school: "5 fees overdue". Copy the file and write your own attentionItems rules.

## 15. WHEN SOMETHING GOES WRONG
- Box never appears: counts is missing or all zero (check GET /products/summary).
- Wrong sentence: edit ATTENTION in lib/productsView.js, not here.

## 16. LINE BY LINE
```jsx
const items = attentionItems(counts);
if (items.length === 0) return null;
```
Asks the rulebook which lines exist; none means draw nothing.
```jsx
{items.map((item) => (<div key={item.key}> <span>{item.text}</span> <Link href={item.href} className={buttonClass('small')}>{item.button}</Link> </div>))}
```
One row per item: the sentence and a link button to the filtered list (through `anchorHref`, so you land where the pills and search are visible). `key` lets React track each row.

## 17. IF YOU ONLY READ THIS PART
Shows up to four "look at this" lines with a button each, or nothing when all is fine.

## RELATED FILES (added Week 30 Day 5, batch A)
The box counts the problems at the top of the page; the new [ProductAttentionStrip](ProductAttentionStrip.md) puts the same warning on the exact product card, and [ProductsOverviewCards](ProductsOverviewCards.md) gives the four big numbers. This file did not change.
