# mobileNav.js

**FILE: apps/web/src/lib/mobileNav.js** 

This guide is generated from the file's own header and the comment above every piece of code, so the two always agree. If you change the code, change its comments and re-read this guide.

## RELATED FILES

- [src/lib/mobileNav.js](../../../src/lib/mobileNav.js) : the code itself.
- [apps/web/docs/src/lib/mobileNav.md](mobileNav.md) : .. the guide for this file
- [apps/web/tests/mobileNav.test.mjs](../../../tests/mobileNav.test.mjs) : .. tests every rule here
- [apps/web/src/lib/navGroups.js](../../../src/lib/navGroups.js) : .. groupedNav and activeHref, reused (not copied)
- [apps/web/src/components/owner/Sidebar.js](../../../src/components/owner/Sidebar.js) : .. NAV_ITEMS, the one list of pages
- [apps/web/src/components/owner/MobileBottomBar.js](../../../src/components/owner/MobileBottomBar.js) : .. draws the bar and the More button
- [apps/web/src/components/owner/MoreSheet.js](../../../src/components/owner/MoreSheet.js) : .. draws the sheet from moreGroups

## WHY THIS FILE EXISTS

The phone menu needs three decisions that are not about drawing: which four pages live on the bottom bar, which page is lit, and which pages go under More. This file makes those decisions as plain functions, so they can be tested without a phone.

## WHY IMPORTANT

If the bar and the More sheet each kept their own list, a page could appear twice or in neither. Here the bar list is the only thing written down; More is everything else.

## DANGER

If a bar address does not exist in NAV_ITEMS the bar silently shows fewer than four tabs. If More forgot to skip the bar items, the same page would appear twice. A page lit on the bar AND More at once would confuse the owner.

## WHAT IT SOLVES

Real life: on /reports/interest nothing on the bar is lit but More is, so the owner knows the page is inside More. On /orders/123 the Orders tab is lit.

## SYSTEM DESIGN PRINCIPLE

Single source of truth (BAR_HREFS is the only place the bar is chosen). Functional core, thin components. DRY: groupedNav and activeHref are reused from navGroups.

## SYSTEM DESIGN

Layer: lib (pure functions, no React, no browser).
  Flow: NAV_ITEMS -> [mobileNav] -> MobileBottomBar and MoreSheet.
  In: the items list, the page address. Out: lists and one true/false. Never throws; bad input gives empty lists.
  Scaling: a list of about 20 items.

## RULES

- The bar is Overview, Orders, Products, Payments, in that order.
  - More holds every other page, grouped like the sidebar.
  - A page is lit on the bar only when it is the best match; otherwise More is lit.
  - Not-ready pages never go on the bar.

## WHY IT IS USED

Both phone components read it; the layout tests read it too.

## PRACTICAL EXAMPLE

barItems(NAV_ITEMS).map(i => i.label) -> ['Overview','Orders','Products','Payments']

## DECISIONS

The bar is a plain list of addresses, not a flag on each menu item, so changing the bar is a one-line edit. Today moved into More because Overview already answers 'how is my day'.

## WHERE USED

MobileBottomBar.js and MoreSheet.js.

## TRADEOFFS

Gain: one place to change the bar. Cost: the bar's short labels come from the menu labels, so a long label would not fit; keep them short.

## HOW TO USE

const tabs = barItems(NAV_ITEMS); const groups = moreGroups(NAV_ITEMS); const lit = barActiveHref(pathname, NAV_ITEMS); const moreLit = isMoreActive(pathname, NAV_ITEMS);

## REUSE IN FUTURE PROJECTS

1. Salon booking app: same bottom bar with Today, Bookings, Clients, Payments and More; change the hrefs list only.
  2. School fee tracker: Overview, Students, Fees, Receipts and More.
  Copy checklist: the files named in RELATED FILES, Tailwind classes only (no extra packages), the NavIcon names you use. First test to run: the matching tests/*.test.mjs.
  Rahisisha-specific: the menu items and brand colours. General: the idea of four daily tabs plus a More sheet.

## WHEN SOMETHING GOES WRONG

Symptom: only three tabs. Cause: an address in BAR_HREFS is not in NAV_ITEMS or is not ready. Where: this file's BAR_HREFS and Sidebar.js NAV_ITEMS. Fix: make them match.
  Symptom: a page appears in More AND on the bar. Cause: moreGroups not used. Fix: build More only from moreGroups.

## EXPLAINED PIECE BY PIECE

BAR_HREFS names the four tabs. barItems finds them in the menu list. moreGroups removes them and groups the rest like the sidebar. barActiveHref says which tab is lit. isMoreActive says when More is lit.

## LINE BY LINE

Each block below is the real code. The plain-words explanation is the comment that sits above it in the file.

```js
import { groupedNav, activeHref } from './navGroups.js';
```

Plain words: this block is explained by the comments written inside it (see the code above).

```js
export const BAR_HREFS = Object.freeze(['/dashboard', '/orders', '/products', '/payments']);
```

The four pages that live on the bottom bar, in order. This is the ONLY place the bar is chosen. Real life: change '/payments' to '/customers' here and the bar and the More sheet both follow.

```js
export function barItems(items) {
  const list = Array.isArray(items) ? items : [];
  return BAR_HREFS.map((href) => list.find((i) => i.href === href && i.ready)).filter(Boolean);
}
```

barItems(items) -> the menu items for the bar, in BAR_HREFS order. A missing or not-ready page is skipped.

```js
export function moreGroups(items, groups) {
  const list = Array.isArray(items) ? items : [];
  const rest = list.filter((i) => !BAR_HREFS.includes(i.href));
  return groups ? groupedNav(rest, groups) : groupedNav(rest);
}
```

moreGroups(items, groups?) -> the sidebar's groups WITHOUT the pages already on the bar. Empty groups are dropped by groupedNav. Real life: "Your day" shows only Today because Overview is on the bar.

```js
export function barActiveHref(pathname, items) {
  const best = activeHref(pathname, items);
  return best && BAR_HREFS.includes(best) ? best : null;
}
```

barActiveHref(pathname, items) -> the bar address that is lit, or null when the page is not one of the four. It asks activeHref for the single best match over ALL pages first, so /reports/interest never lights a bar tab.

```js
export function isMoreActive(pathname, items) {
  const best = activeHref(pathname, items);
  return Boolean(best) && !BAR_HREFS.includes(best);
}
```

isMoreActive(pathname, items) -> true when the page is a real menu page that is not on the bar, so More is lit.

## WHEN SOMETHING GOES WRONG / WHEN A TEST FAILS

Symptom: only three tabs. Cause: an address in BAR_HREFS is not in NAV_ITEMS or is not ready. Where: this file's BAR_HREFS and Sidebar.js NAV_ITEMS. Fix: make them match.
  Symptom: a page appears in More AND on the bar. Cause: moreGroups not used. Fix: build More only from moreGroups.

## If you only read this part

- **Why This File Exists:**   The phone menu needs three decisions that are not about drawing: which four pages live on the bottom bar, which page is lit, and which pages go under More. This file makes those decisions as plain functions, so they can be tested without a phone.
- **What It Solves:**   Real life: on /reports/interest nothing on the bar is lit but More is, so the owner knows the page is inside More. On /orders/123 the Orders tab is lit.
- **How To Use:**   const tabs = barItems(NAV_ITEMS); const groups = moreGroups(NAV_ITEMS); const lit = barActiveHref(pathname, NAV_ITEMS); const moreLit = isMoreActive(pathname, NAV_ITEMS);
