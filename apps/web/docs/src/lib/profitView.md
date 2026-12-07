# profitView.js: the words and rules of the Best earners card

**File:** `apps/web/src/lib/profitView.js`
**Guide:** `apps/web/docs/src/lib/profitView.md`
**Added:** Week 31 Day 1 (Batch C3, web part)

**RELATED FILES**
- [profitView.js](../../../src/lib/profitView.js): the code
- [profitView.test.md](../../tests/profitView.test.md): guide to the tests
- [BestEarners.js](../../../src/components/owner/BestEarners.js) and [its guide](../components/owner/BestEarners.md): the card that draws this
- [dashboard.page.md](../app/dashboard.page.md): the Overview page that fetches and passes the answer on
- [salesView.js](../../../src/lib/salesView.js) and [its guide](salesView.md): `kes` and `bestSellerHref`
- [profit.service.md (API)](../../../../api/docs/src/services/profit.service.md): makes the answer this file reads
- [profit.controller.md (API)](../../../../api/docs/src/controllers/profit.controller.md): the route and its checks

## WHY THIS FILE EXISTS
The API sends numbers. The card needs words and decisions: which of four situations is this shop in, what does each row say, is the orange note needed. They live here as pure functions so the card stays a thin shell and every rule can be tested without a browser.

## WHY IMPORTANT
The owner decides what to restock from this card. "KES 0 profit at 0%" for a shop that simply has no costs would be a lie; a loss shown as a gain would be worse.

## DANGER
- The profit is private: owner pages only, never a page buyers see.
- A `null` margin means "nothing to say yet". Never turn it into 0%.
- A missing or broken API answer must degrade quietly, never crash the Overview.

## WHAT IT SOLVES (real life)
Amina opens Overview on the 7th: "Profit KES 42,300, margin 38%, 1. Floral dress KES 14,400 40%". And an orange note: "5 products sold this month have no cost yet, so some sales are left out. Add costs".

## SYSTEM DESIGN
Layer: lib, pure functions. `Owner phone -> dashboard/page.js -> serverGet(profitPath()) -> API GET /v1/sales/profit -> [profitCardView] -> BestEarners.js`. In: the API's data object or null. Out: `{ state, profitText, marginText, rows[], note, message }`. Must never fetch, read the DOM or invent a number. Stateless, so nothing to scale.

## SYSTEM DESIGN PRINCIPLE
Functional core, imperative shell. Single source of truth (the request address lives only in `profitPath`). Graceful degradation. DRY (`kes` and `bestSellerHref` are reused).

## RULES
1. The card always asks for this month and five products.
2. Four states: `unavailable` (no answer), `empty` (no sales yet), `needsCost` (sales but no costs), `ready`.
3. A loss shows as `-KES 600`.
4. A null margin shows as `-`, never `0%`.
5. The orange note shows whenever any sold product has units with no cost, with correct singular or plural words.

## DECISIONS
- The `unavailable` state exists so the Overview still opens if the profit request fails (for example while a new API version deploys).
- Rows link to the Products list searched by name, the same as Best sellers.
- The note links to Products, where a cost is typed under the price when you edit a product.

## TRADEOFFS
Gain: one place for the words. Cost: fixed to "this month". The Sales page table (next batch) will add a period choice.

## LINE BY LINE
```js
export const PROFIT_PERIOD = 'month';
export const PROFIT_LIMIT = 5;
export function profitPath() { return `/sales/profit?period=${PROFIT_PERIOD}&limit=${PROFIT_LIMIT}`; }
```
The request address, written once. `serverGet` adds the API root in front. Real life: change `5` to `3` here and the card, the request and the tests all follow.

```js
export function signedKes(cents) {
  const n = Number.isFinite(cents) ? cents : 0;
  return (n < 0 ? '-' : '') + kes(Math.abs(n));
}
```
Money words for a profit. A non-number becomes 0 so the card never shows `NaN`. A negative gets a minus in front: `-KES 600`.

```js
export function percentText(percent) { return Number.isFinite(percent) ? `${percent}%` : '-'; }
```
`40` gives `40%`, `0` gives `0%` (a real zero), `null` gives `-`.

```js
if (!profit || typeof profit !== 'object' || !Array.isArray(profit.topEarners)) { return { state: 'unavailable', ... } }
```
State 1. Any broken answer (null, text, a number, the wrong shape) becomes the quiet message. It never throws.

```js
const rows = profit.topEarners.map((p, index) => ({ rank: index + 1, name: p.name, profitText: signedKes(p.profitCents), marginText: percentText(p.marginPercent), isLoss: p.profitCents < 0, href: bestSellerHref(p.name) }));
```
One row per earner, already in the API's order (biggest profit first). `isLoss` lets the card colour a loss row. `bestSellerHref` encodes the name for the Products search.

```js
const missing = profit.missingCost?.products ?? 0;
const note = missing > 0 ? { text: `${missing} ${missing === 1 ? 'product' : 'products'} sold this month ${missing === 1 ? 'has' : 'have'} no cost yet, so some sales are left out.`, linkText: 'Add costs', href: '/products' } : null;
```
The orange note, with "1 product ... has" or "5 products ... have".

```js
if (rows.length === 0 && missing === 0) return { ...base, state: 'empty', message: '...' };
if (rows.length === 0) return { ...base, state: 'needsCost', message: '...' };
return { ...base, state: 'ready' };
```
No rows and nothing missing means no sales yet. No rows but something missing means sales exist and none has a cost. Otherwise normal.

## HOW TO USE
```js
import { profitPath, profitCardView } from '../lib/profitView';
const profit = await serverGet(profitPath()).catch(() => null);
const view = profitCardView(profit);
```

## REUSE IN FUTURE PROJECTS
1. Salon booking app: "Top services by profit". Copy this file, rename `topEarners` to `topServices`, keep the four states.
2. Farm produce marketplace: "Top crops by profit". Same file; change the empty-state sentences.
Specific to Rahisisha: KES words, the `/products` link, "this month". General: four states, loss and null-margin rules, graceful failure. Checklist: `profitView.js`, `salesView.js`, the card, `profitView.test.mjs`.

## WHEN SOMETHING GOES WRONG
| Symptom | Likely cause | Where to look | Fix |
|---|---|---|---|
| "Profit is not available right now" | the request failed or you are signed out | API deploy, sign-in | check Render, sign in again |
| `-` instead of a margin | no sold product has a cost | Products, edit, Cost price | add costs, make a sale |
| A row has a minus | the product sells below its cost | price and cost | check both |
| Card missing | the Overview does not draw it | `bestEarnersLayout.test.mjs` | restore the card |

## IF YOU ONLY READ THIS PART
Four states, a loss gets a minus, a null margin is a dash, and a failed request becomes a quiet message. The address is written only in `profitPath`.
