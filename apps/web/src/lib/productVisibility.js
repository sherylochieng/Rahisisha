// =============================================================================
// FILE: apps/web/src/lib/productVisibility.js   (Week 30 Day 5, Product form revamp)
// =============================================================================
//
// RELATED FILES
//   apps/web/docs/src/lib/productVisibility.md ... its guide
//   apps/web/src/components/owner/VisibilitySwitches.js .. the two switches that call switchShop / switchMarketplace
//   apps/web/src/components/owner/ProductForm.js .......... owns status + listInMarketplace and saves them
//   apps/web/src/lib/productSteps.js ...................... uses describeVisibility() for the folded card
//   apps/web/src/lib/readyChecklist.js ..................... uses marketplaceNeeds() and shopIsOn()
//   apps/web/src/lib/productsView.js ....................... the Products list uses the same status words
//   apps/api/src/controllers/products.controller.js ....... saves status and listInMarketplace (already supported)
//   apps/web/tests/productVisibility.test.mjs .............. its tests (docs/tests/productVisibility.test.md)
//
// WHY THIS FILE EXISTS
//   "Who can see it" is now two plain switches: "Show on my shop link" and "Show on the marketplace". The database
//   still stores a status (active, draft, archived) and a marketplace flag. This file is the translation between the
//   two switches and those stored values, so the rules are written once.
//
// WHY IMPORTANT
//   The marketplace only works for products that are ALSO on the shop link. If a switch could turn the marketplace
//   on while the shop link is off, the product would be saved in a state the Products list does not allow.
//
// DANGER
//   1. Switching the marketplace ON must switch the shop link ON. Switching the shop link OFF must switch the
//      marketplace OFF. Break this and the saved product contradicts the Products list switch.
//   2. An ARCHIVED product stays archived when the shop link is switched off (archiving was deliberate). Only
//      switching the shop link ON makes it active again.
//   3. Pure functions: they return a new object and never change the one passed in.
//
// WHAT IT SOLVES
//   Real life: Amina switches "Show on the marketplace" on. The shop link switch turns on by itself and the pill at
//   the top says Active. She switches the shop link off to hide the dress: the marketplace switch turns off too.
//
// SYSTEM DESIGN
//   Layer: lib. Flow: switch tap -> VisibilitySwitches -> switchShop/switchMarketplace -> ProductForm state ->
//   api.createProduct/updateProduct({ status, listInMarketplace }) -> API -> Postgres products row.
//   In/out: { status, listInMarketplace } both ways. Must never call the API.
//   Scale: constant time. The API still re-checks everything (defence in depth).
//
// SYSTEM DESIGN PRINCIPLE
//   Single source of truth for a business rule; functional core; defence in depth (form and API both enforce).
//
// RULES
//   1. shopIsOn(status) is true only for 'active'.
//   2. switchShop(on): on -> status 'active'. off -> 'draft' (or stays 'archived'); marketplace becomes false.
//   3. switchMarketplace(on): on -> status 'active' and listInMarketplace true. off -> only the flag changes.
//   4. marketplaceNeeds() lists what is still missing (photo, price, category, stock). It never blocks saving: the
//      owner may switch the marketplace on first and finish later; the checklist and the API show what is missing.
//
// WHY IT IS USED
//   VisibilitySwitches, the folded-card summary and the checklist all read these words and rules.
//
// PRACTICAL EXAMPLE
//   switchMarketplace({ status: 'draft', listInMarketplace: false }, true)
//     -> { status: 'active', listInMarketplace: true }
//
// DECISIONS
//   - Keep status in the database (not a new column): zero migration, the Products list already reads it.
//   - Missing marketplace needs only warn: a draft product with no photo yet is normal.
//
// WHERE USED
//   VisibilitySwitches.js, ProductForm.js, productSteps.js, readyChecklist.js.
//
// TRADEOFFS
//   + No database change. - "Draft" and "shop link off" are the same thing in the owner's words; archived needs a note.
//
// HOW TO USE
//   import { switchShop, switchMarketplace } from '../../lib/productVisibility.js';
//   const next = switchMarketplace({ status, listInMarketplace }, true);
//   setStatus(next.status); setListInMarketplace(next.listInMarketplace);
//
// REUSE IN FUTURE PROJECTS
//   (a) Farm produce marketplace: "Show on my farm page" and "Show on the county market"; same dependency rule.
//   (b) Salon app: "Bookable online" implies "Listed on my page". Copy the file, rename the two flags.
//   Copy checklist: this file + its test. First test: node --test tests/productVisibility.test.mjs.
//   General: the dependency pattern. Specific to Rahisisha: the words and marketplaceNeeds().
//
// WHEN SOMETHING GOES WRONG
//   - Marketplace is on but the shop link is off after saving: a caller changed `status` without switchShop().
//   - An archived product became a draft: switchShop(false) was given 'archived' but the test "archived stays archived" fails; fix the rule here.
// =============================================================================
// EXPLAINED PIECE BY PIECE
//   shopIsOn = "IS THE SHOP LINK SWITCH ON?"   switchShop / switchMarketplace = "WHAT HAPPENS WHEN A SWITCH IS TAPPED"
//   pillFor = "THE ACTIVE / DRAFT BADGE"   describeVisibility = "ONE LINE FOR A FOLDED CARD"
//   marketplaceNeeds = "WHAT THE MARKETPLACE STILL WANTS"
// =============================================================================

export function shopIsOn(status) {
  return status === 'active';
}

// The badge at the top right of the card: Active (green) or Draft / Archived (grey).
export function pillFor(status) {
  if (status === 'active') return { text: 'Active', tone: 'green' };
  if (status === 'archived') return { text: 'Archived', tone: 'grey' };
  return { text: 'Draft', tone: 'grey' };
}

// One short line: what buyers can see.
export function describeVisibility({ status, listInMarketplace }) {
  if (status === 'archived') return 'Archived, hidden but kept';
  if (status !== 'active') return 'Draft, only you can see it';
  return listInMarketplace ? 'Shop link and marketplace' : 'Shop link only';
}

// Shop link switch tapped. Off also removes the marketplace listing.
export function switchShop({ status, listInMarketplace }, on) {
  if (on) return { status: 'active', listInMarketplace };
  return { status: status === 'archived' ? 'archived' : 'draft', listInMarketplace: false };
}

// Marketplace switch tapped. On also switches the shop link on.
export function switchMarketplace({ status, listInMarketplace }, on) {
  if (on) return { status: 'active', listInMarketplace: true };
  return { status, listInMarketplace: false };
}

// What the marketplace still needs, in plain words ([] = nothing missing).
export function marketplaceNeeds({ photosCount, priceOk, categoryId, hasStock }) {
  const missing = [];
  if (!(photosCount > 0)) missing.push('a photo');
  if (!priceOk) missing.push('a price');
  if (!categoryId) missing.push('a category');
  if (!hasStock) missing.push('some stock');
  return missing;
}
