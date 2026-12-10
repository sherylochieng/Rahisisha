**FILE: apps/web/src/lib/navGroups.js (Week 31 Day 2, Sidebar groups)**

RELATED FILES
- [navGroups.js](../../../src/lib/navGroups.js) : the code.
- [navGroups.test.md](../../tests/navGroups.test.md) : the checks.
- [Sidebar.md](../components/owner/Sidebar.md) : owns `NAV_ITEMS` and draws the groups.
- [NavIcon.md](../components/owner/NavIcon.md) : draws each icon named here.
- [MobileNav.md](../components/owner/MobileNav.md) : still uses the flat list.

## WHY THIS FILE EXISTS
The menu grew to 13 items. Six headings (Your day, Sell to customers, Your products, Track your money, Grow your business, My shop) make it easier to scan. This file only says which page sits under which heading.

## WHY IMPORTANT
A page in the menu but in no group would vanish. `groupedNav` puts such a page under "More", so nothing is lost.

## DANGER
The hrefs here must match `NAV_ITEMS`. Labels and links are never copied here (DRY): groups hold only hrefs.

## WHAT IT SOLVES
13 flat links become six headed groups; adding a page never hides it.

## SYSTEM DESIGN
Layer: lib (functional core). `Sidebar -> groupedNav(NAV_ITEMS) -> groups -> NavIcon + links`. Principles: single source of truth, fail safe, DRY.

## RULES
Each href in at most one group; group order is menu order; unlisted pages go under More; empty groups are dropped.

## HOW TO USE
```js
const groups = groupedNav(NAV_ITEMS);   // [{ id, label, icon, items }]
```
To add a page: add it to `NAV_ITEMS` in Sidebar.js, then add its href to a group here.

## REUSE IN FUTURE PROJECTS
Salon app: Bookings, Clients, Money. Farm marketplace: Produce, Buyers, Money. Copy the file and test; change `NAV_GROUPS`.

## LINE BY LINE
`NAV_GROUPS` is the list of headings with icon name and hrefs. `groupedNav(items, groups)` builds a map from href to item, walks each group, keeps the items it finds (each once), drops groups with none, and finally puts any unused item under "More".

## WHEN SOMETHING GOES WRONG
A page under More: its href is in no group. A heading missing: none of its hrefs exist in `NAV_ITEMS`.

## IF YOU ONLY READ THIS PART
Groups hold links only; unlisted pages still show.

## Week 31 Day 3 additions (How customers buy)

`/wallet` left the `money` group (Wallet is now a tab inside Payments) and `/setup/buying` joined the `shop` group, so it shows under My shop. One expectation in tests/navGroups.test.mjs changed to ['Sales', 'Payments'].

## UPDATE (Week 31 Day 4, Interest and visits)

Group 'grow' now lists /reports and /reports/interest. New function activeHref(pathname, items): the one menu line that best matches the page (longest address wins). Tested in apps/web/tests/navGroups.test.mjs tests 6 and 7. Nothing was removed.

## UPDATE (Week 31 Day 5, owner menu, Settings and page intros)

Money group now lists /sales, /payments, /costs; shop group lists /setup, /shop-profile, /setup/buying, /settings; new group Help with /guide. Nothing was removed.
