# productVisibility.js: guide

**FILE:** `apps/web/src/lib/productVisibility.js`   **Added in:** Week 30 Day 5, Product form revamp
**RELATED FILES:** [productVisibility.js](../../../src/lib/productVisibility.js) (the code) · [VisibilitySwitches.js](../../../src/components/owner/VisibilitySwitches.js) · [VisibilitySwitches.md](../components/owner/VisibilitySwitches.md) · [ProductForm.js](../../../src/components/owner/ProductForm.js) · [productSteps.js](../../../src/lib/productSteps.js) · [readyChecklist.js](../../../src/lib/readyChecklist.js) · [products.controller.js](../../../../api/src/controllers/products.controller.js) · [productVisibility.test.mjs](../../../tests/productVisibility.test.mjs) · [productVisibility.test.md](../../tests/productVisibility.test.md)

## 1. WHY THIS FILE EXISTS
"Who can see it" is now two plain switches: "Show on my shop link" and "Show on the marketplace". The database
still stores a status (active, draft, archived) and a marketplace flag. This file is the translation between the
two switches and those stored values, so the rules are written once.

## 2. WHY IMPORTANT
The marketplace only works for products that are ALSO on the shop link. If a switch could turn the marketplace
on while the shop link is off, the product would be saved in a state the Products list does not allow.

## 3. DANGER
1. Switching the marketplace ON must switch the shop link ON. Switching the shop link OFF must switch the
marketplace OFF. Break this and the saved product contradicts the Products list switch.
2. An ARCHIVED product stays archived when the shop link is switched off (archiving was deliberate). Only
switching the shop link ON makes it active again.
3. Pure functions: they return a new object and never change the one passed in.

## 4. WHAT IT SOLVES
Real life: Amina switches "Show on the marketplace" on. The shop link switch turns on by itself and the pill at
the top says Active. She switches the shop link off to hide the dress: the marketplace switch turns off too.

## 5. SYSTEM DESIGN
Layer: lib. Flow: switch tap -> VisibilitySwitches -> switchShop/switchMarketplace -> ProductForm state ->
api.createProduct/updateProduct({ status, listInMarketplace }) -> API -> Postgres products row.
In/out: { status, listInMarketplace } both ways. Must never call the API.
Scale: constant time. The API still re-checks everything (defence in depth).

## 6. SYSTEM DESIGN PRINCIPLE
Single source of truth for a business rule; functional core; defence in depth (form and API both enforce).

## 7. RULES
1. shopIsOn(status) is true only for 'active'.
2. switchShop(on): on -> status 'active'. off -> 'draft' (or stays 'archived'); marketplace becomes false.
3. switchMarketplace(on): on -> status 'active' and listInMarketplace true. off -> only the flag changes.
4. marketplaceNeeds() lists what is still missing (photo, price, category, stock). It never blocks saving: the
owner may switch the marketplace on first and finish later; the checklist and the API show what is missing.

## 8. WHY IT IS USED
VisibilitySwitches, the folded-card summary and the checklist all read these words and rules.

## 9. PRACTICAL EXAMPLE
switchMarketplace({ status: 'draft', listInMarketplace: false }, true)
-> { status: 'active', listInMarketplace: true }

## 10. DECISIONS
- Keep status in the database (not a new column): zero migration, the Products list already reads it.
- Missing marketplace needs only warn: a draft product with no photo yet is normal.

## 11. WHERE USED
VisibilitySwitches.js, ProductForm.js, productSteps.js, readyChecklist.js.

## 12. TRADEOFFS
+ No database change. - "Draft" and "shop link off" are the same thing in the owner's words; archived needs a note.

## 13. HOW TO USE
import { switchShop, switchMarketplace } from '../../lib/productVisibility.js';
const next = switchMarketplace({ status, listInMarketplace }, true);
setStatus(next.status); setListInMarketplace(next.listInMarketplace);

## 14. REUSE IN FUTURE PROJECTS
(a) Farm produce marketplace: "Show on my farm page" and "Show on the county market"; same dependency rule.
(b) Salon app: "Bookable online" implies "Listed on my page". Copy the file, rename the two flags.
Copy checklist: this file + its test. First test: node --test tests/productVisibility.test.mjs.
General: the dependency pattern. Specific to Rahisisha: the words and marketplaceNeeds().

## 15. WHEN SOMETHING GOES WRONG
- Marketplace is on but the shop link is off after saving: a caller changed `status` without switchShop().
- An archived product became a draft: switchShop(false) was given 'archived' but the test "archived stays archived" fails; fix the rule here.

## 16. LINE BY LINE

```js
export function shopIsOn(status) { return status === 'active'; }
```
The shop link switch is on only when the stored status is active. Draft and archived read as off.

```js
export function pillFor(status)
```
The Active (green) or Draft/Archived (grey) badge text and tone. The component picks the Tailwind colour from the tone.

```js
export function describeVisibility({ status, listInMarketplace })
```
The folded-card line. Order matters: archived first, then not active (draft), then active with or without the marketplace.

```js
export function switchShop({ status, listInMarketplace }, on) {
  if (on) return { status: 'active', listInMarketplace };
  return { status: status === 'archived' ? 'archived' : 'draft', listInMarketplace: false };
}
```
Tapping the shop link switch. ON makes it active and leaves the marketplace flag alone. OFF makes it a draft (an archived product stays archived) and ALWAYS clears the marketplace flag, because a hidden product cannot be listed.

```js
export function switchMarketplace({ status, listInMarketplace }, on) {
  if (on) return { status: 'active', listInMarketplace: true };
  return { status, listInMarketplace: false };
}
```
Tapping the marketplace switch. ON forces the shop link on (the marketplace needs it). OFF only removes the listing; the shop link is untouched.

```js
export function marketplaceNeeds({ photosCount, priceOk, categoryId, hasStock })
```
Returns the plain words for what the marketplace still lacks: a photo, a price, a category, some stock. [] means nothing is missing. It only informs; saving is never blocked.

## 17. IF YOU ONLY READ THIS PART
Two switches map to two stored values (status and listInMarketplace). Marketplace on forces the shop link on; shop link off forces the marketplace off. marketplaceNeeds() tells the owner what is missing but never blocks saving.
