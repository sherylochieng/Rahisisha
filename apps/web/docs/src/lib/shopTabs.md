**FILE: apps/web/src/lib/shopTabs.js**

## RELATED FILES

- [apps/web/src/lib/shopTabs.js](../../../src/lib/shopTabs.js) the file itself
- [apps/web/docs/src/lib/shopTabs.md](shopTabs.md) its guide
- [apps/web/src/lib/shopParams.js](../../../src/lib/shopParams.js) parseTab, parseSort, shopQuery (the address words)
- [apps/web/src/lib/shopHref.js](../../../src/lib/shopHref.js) writes /shop/<slug>?... addresses
- [apps/web/src/components/shop/ShopTabs.js](../../../src/components/shop/ShopTabs.js) draws the tabs from SHOP_TABS
- [apps/web/src/components/shop/ShopSearchArea.js](../../../src/components/shop/ShopSearchArea.js) draws the sort chips from SORT_CHIPS
- [apps/web/tests/shopTabs.test.mjs](../../../tests/shopTabs.test.mjs) tests this file

## WHY THIS FILE EXISTS

one place for the tab names, the sort chip names and the addresses they link to.

## WHY IMPORTANT

if the tab bar and the page disagreed on a word, a tab would open the wrong content.

## DANGER

a changed key without changing parseTab/parseSort makes the tab fall back to the Shop tab.

## WHAT IT SOLVES

Real life: the signs above a shop's door (Shop, About, Contact) and the "cheapest first" button.

## SYSTEM DESIGN

lib layer, pure. Page -> ShopTabs / ShopSearchArea -> THIS -> shopHref. No React, no network.

## SYSTEM DESIGN PRINCIPLE

functional core, single source of truth, DRY.

## RULES

the Shop tab and the newest sort are defaults and never appear in the address; changing a sort or search drops the bookmark.

## HOW TO USE (worked example)

```js
shopTabHref('aminas', 'about') -> '/shop/aminas?tab=about'
```

## REUSE IN FUTURE PROJECTS

a salon app's "Services / About / Contact" tabs; a school's "Fees / News / Contact". Change the labels. Copy the file (and its test), rename the words, run the test first.

## LINE BY LINE

```js
import { shopHref } from './shopHref.js';
```
Plain code: the lines above do the work described by the nearest comment; see the header sections of this guide for the reasons.

```js
export const SHOP_TABS = [
  { key: 'shop', label: 'Shop' },
  { key: 'about', label: 'About' },
  { key: 'contact', label: 'Contact' },
];
```
The tabs, in order. key = what goes in the address; label = what the shopper reads.

```js
export function shopTabHref(slug, tab) {
  return shopHref(slug, { tab });
}
```
shopTabHref(slug, tab): the address of one tab. The default tab is the plain shop address.

```js
export const SORT_CHIPS = [
  { key: 'newest', label: 'Newest' },
  { key: 'price_asc', label: 'Price: low to high' },
  { key: 'price_desc', label: 'Price: high to low' },
];
```
The sort chips under the search bar. key matches the API's sort words.

```js
export function sortChipHref(slug, sort, { category = null, q = null } = {}) {
  return shopHref(slug, { category, q, sort });
}
```
sortChipHref(slug, sort, { category, q }): the address after tapping a sort chip. It keeps the category and the search words, and starts again from the first page (no bookmark).

```js
export function categoryChipHref(slug, category, { q = null, sort = null } = {}) {
  return shopHref(slug, { category, q, sort });
}
```
categoryChipHref(slug, category, { q, sort }): the address after tapping a category chip.

## WHEN SOMETHING GOES WRONG

tab shows the wrong page -> parseTab list and SHOP_TABS disagree.

## IF YOU ONLY READ THIS PART

if the tab bar and the page disagreed on a word, a tab would open the wrong content.

Use it like this: `shopTabHref('aminas', 'about') -> '/shop/aminas?tab=about'`

## ADDED (About and Contact page)

`shopTabHref(slug, 'contact')` now returns the About page address with `#contact` (`/shop/<slug>?tab=about#contact`): About and Contact are one page and the Contact sign jumps to its section. The tab list is unchanged (Shop, About, Contact).
