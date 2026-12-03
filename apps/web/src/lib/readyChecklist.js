// =============================================================================
// FILE: apps/web/src/lib/readyChecklist.js   (Week 30 Day 5, Product form revamp)
// =============================================================================
//
// RELATED FILES
//   apps/web/docs/src/lib/readyChecklist.md ....... its guide
//   apps/web/src/components/owner/ReadyChecklist.js .. draws the list this builds
//   apps/web/src/components/owner/ProductForm.js ..... step 5 feeds it and jumps to `fixStep`
//   apps/web/src/lib/productVisibility.js ............ marketplaceNeeds() and shopIsOn()
//   apps/web/src/lib/productSteps.js ................. the tracker uses stepProblems() for the same facts
//   apps/web/tests/readyChecklist.test.mjs ........... its tests (docs/tests/readyChecklist.test.md)
//
// WHY THIS FILE EXISTS
//   Step 5 "Check and add" shows a "Ready to add?" list: photo, name and price, category, stock, visibility. Each line is
//   either a tick or an orange warning with a button that jumps back to the step that fixes it. This builds that list.
//
// WHY IMPORTANT
//   A product can be saved without a photo or category, but it will not show on the marketplace. The checklist is where
//   the owner learns that BEFORE pressing Add, not after wondering why nobody sees it.
//
// DANGER
//   1. The list only WARNS. It never blocks saving (name and price are blocked by validateAbout, not here).
//   2. fixStep must be a real step number (1 to 4) or the Fix button does nothing.
//   3. "Needed for the marketplace" is only said when it is true: a missing photo is only a problem for the marketplace.
//
// WHAT IT SOLVES
//   Real life: Amina reaches step 5. The list shows "Photo: No photo yet (needed for the marketplace) [Add one]". She taps
//   it, lands on step 1, adds a photo, and comes back to a full set of ticks.
//
// SYSTEM DESIGN
//   Layer: lib. Flow: ProductForm values -> readyChecklist() -> ReadyChecklist component. Out: { items, issues, line }.
//   Must never fetch or change state. Scale: five items.
//
// SYSTEM DESIGN PRINCIPLE
//   Functional core; single source of truth for "what is missing"; progressive disclosure (warn at the end, not nag throughout).
//
// RULES
//   1. Five items in this order: photo, name and price, category, stock, visibility.
//   2. Each item: { key, label, note, ok, fixStep }.
//   3. Stock is ok only when Question 1 was answered, no nudge is pending, the sizes are valid and something is counted.
//   4. Visibility is ok when the shop link is on and, if the marketplace is on, nothing is missing for it.
//   5. issues = number of items that are not ok.
//
// WHY IT IS USED
//   Without it the owner would learn about missing marketplace needs only from the Products list later.
//
// PRACTICAL EXAMPLE
//   readyChecklist({ photosCount: 0, ... }).items[0] -> { key: 'photo', ok: false, note: 'No photo yet (needed for the marketplace)', fixStep: 1 }
//
// DECISIONS
//   - Warn, do not block: unfinished products are normal (drafts).
//   - Notes are one short line each so they fit beside the Fix button on a phone.
//
// WHERE USED
//   ProductForm.js (step 5) through ReadyChecklist.js.
//
// TRADEOFFS
//   + One list for every kind of missing piece. - The order is fixed; a new item means a code change here.
//
// HOW TO USE
//   const { items, issues, line } = readyChecklist({ photosCount, nameOk, priceOk, categoryId, stockAnswered, nudgeIsPending, sizesOk, hasStock, shopOn, marketplaceOn });
//
// REUSE IN FUTURE PROJECTS
//   (a) Salon app: "Ready to publish?" with service, price, hours, photo. (b) Farm marketplace: produce, unit, price, pickup point.
//   Copy this file, change the five items, keep { key, label, note, ok, fixStep }.
//   Copy checklist: this file + ReadyChecklist.js + test. First test: node --test tests/readyChecklist.test.mjs.
//
// WHEN SOMETHING GOES WRONG
//   - A tick shows though the photo is missing: photosCount passed in was not the live photos.length.
//   - The Fix button jumps to the wrong card: check fixStep numbers against the five cards.
// =============================================================================
// EXPLAINED PIECE BY PIECE
//   items = THE FIVE LINES.  issues = HOW MANY ARE ORANGE.  line = THE SENTENCE UNDER "READY TO ADD?".
// =============================================================================

import { marketplaceNeeds } from './productVisibility.js';

export function readyChecklist({
  photosCount = 0,
  nameOk = false,
  priceOk = false,
  categoryId = '',
  categoryName = '',
  stockAnswered = false,
  nudgeIsPending = false,
  sizesOk = true,
  hasStock = false,
  shopOn = true,
  marketplaceOn = false,
}) {
  const needs = marketplaceNeeds({ photosCount, priceOk, categoryId, hasStock });

  const stockOk = stockAnswered && !nudgeIsPending && sizesOk && hasStock;
  let stockNote = 'Counted';
  if (!stockAnswered) stockNote = 'Answer the first question in Add stock';
  else if (nudgeIsPending) stockNote = 'Confirm whether it has sizes';
  else if (!sizesOk) stockNote = 'Some sizes need fixing';
  else if (!hasStock) stockNote = 'Not counted (buyers will not see Sold out)';

  const visibleOk = shopOn && (!marketplaceOn || needs.length === 0);
  let visibleNote = marketplaceOn ? 'Shop link and marketplace' : 'Shop link only';
  if (!shopOn) visibleNote = 'Draft, only you can see it';
  else if (marketplaceOn && needs.length > 0) visibleNote = `Marketplace still needs ${needs.join(', ')}`;

  const items = [
    { key: 'photo', label: 'Photo', ok: photosCount > 0, note: photosCount > 0 ? `${photosCount} added` : 'No photo yet (needed for the marketplace)', fixStep: 1 },
    { key: 'about', label: 'Name and price', ok: nameOk && priceOk, note: nameOk && priceOk ? 'Filled in' : 'Name or price is missing', fixStep: 2 },
    { key: 'category', label: 'Category', ok: Boolean(categoryId), note: categoryId ? categoryName || 'Chosen' : 'Not chosen (needed for the marketplace)', fixStep: 2 },
    { key: 'stock', label: 'Sizes and stock', ok: stockOk, note: stockNote, fixStep: 3 },
    { key: 'visibility', label: 'Who can see it', ok: visibleOk, note: visibleNote, fixStep: 4 },
  ];

  const issues = items.filter((i) => !i.ok).length;
  const line = issues === 0 ? 'Everything is in place.' : `${issues} ${issues === 1 ? 'thing' : 'things'} to look at. You can still add it.`;
  return { items, issues, line };
}
