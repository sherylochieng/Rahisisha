// =============================================================================
// FILE: apps/web/src/lib/shopTabs.js   (Week 30 Day 3, shop profile)
// =============================================================================
//
// RELATED FILES
//   apps/web/docs/src/lib/shopTabs.md                 its guide
//   apps/web/src/lib/shopParams.js                    parseTab, parseSort, shopQuery (the address words)
//   apps/web/src/lib/shopHref.js                      writes /shop/<slug>?... addresses
//   apps/web/src/components/shop/ShopTabs.js          draws the tabs from SHOP_TABS
//   apps/web/src/components/shop/ShopSearchArea.js    draws the sort chips from SORT_CHIPS
//   apps/web/tests/shopTabs.test.mjs                  tests this file
//
// WHY THIS FILE EXISTS: one place for the tab names, the sort chip names and the addresses they link to.
// WHY IMPORTANT: if the tab bar and the page disagreed on a word, a tab would open the wrong content.
// DANGER: a changed key without changing parseTab/parseSort makes the tab fall back to the Shop tab.
// WHAT IT SOLVES: Real life: the signs above a shop's door (Shop, About, Contact) and the "cheapest first" button.
// SYSTEM DESIGN: lib layer, pure. Page -> ShopTabs / ShopSearchArea -> THIS -> shopHref. No React, no network.
// SYSTEM DESIGN PRINCIPLE: functional core, single source of truth, DRY.
// RULES: the Shop tab and the newest sort are defaults and never appear in the address; changing a sort or search drops the bookmark.
// HOW TO USE: shopTabHref('aminas', 'about') -> '/shop/aminas?tab=about'
// REUSE IN FUTURE PROJECTS: a salon app's "Services / About / Contact" tabs; a school's "Fees / News / Contact". Change the labels.
// WHEN SOMETHING GOES WRONG: tab shows the wrong page -> parseTab list and SHOP_TABS disagree.
// =============================================================================
import { shopHref } from './shopHref.js';

// The tabs, in order. key = what goes in the address; label = what the shopper reads.
export const SHOP_TABS = [
  { key: 'shop', label: 'Shop' },
  { key: 'about', label: 'About' },
  { key: 'contact', label: 'Contact' },
];

// shopTabHref(slug, tab): the address of one tab. The default tab is the plain shop address.
export function shopTabHref(slug, tab) {
  // (About and Contact page) About and Contact are ONE page. The Contact sign opens the same page
  // and jumps down to the Contact section (#contact). Real life: two signs, one noticeboard.
  if (tab === 'contact') return `${shopHref(slug, { tab: 'about' })}#contact`;
  return shopHref(slug, { tab });
}

// The sort chips under the search bar. key matches the API's sort words.
export const SORT_CHIPS = [
  { key: 'newest', label: 'Newest' },
  { key: 'price_asc', label: 'Price: low to high' },
  { key: 'price_desc', label: 'Price: high to low' },
];

// sortChipHref(slug, sort, { category, q }): the address after tapping a sort chip.
// It keeps the category and the search words, and starts again from the first page (no bookmark).
export function sortChipHref(slug, sort, { category = null, q = null } = {}) {
  return shopHref(slug, { category, q, sort });
}

// categoryChipHref(slug, category, { q, sort }): the address after tapping a category chip.
export function categoryChipHref(slug, category, { q = null, sort = null } = {}) {
  return shopHref(slug, { category, q, sort });
}
