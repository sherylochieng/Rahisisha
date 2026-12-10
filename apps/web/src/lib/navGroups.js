/**
 * FILE: apps/web/src/lib/navGroups.js   (Week 31 Day 2, Sidebar: menu items grouped under headings with icons)
 *
 * RELATED FILES:
 *  - apps/web/docs/src/lib/navGroups.md : the guide for this file.
 *  - apps/web/tests/navGroups.test.mjs : tests the grouping rules.
 *  - apps/web/src/components/owner/Sidebar.js : owns NAV_ITEMS (the flat list) and draws the groups.
 *  - apps/web/src/components/owner/NavIcon.js : draws the icon named here.
 *  - apps/web/src/components/owner/MobileNav.js : still uses the flat NAV_ITEMS on phones.
 *
 * WHY THIS FILE EXISTS: the menu grew to 13 items. Grouping them under friendly headings (Your day, Sell to customers, ...) makes it easier to scan.
 *      This file only says WHICH item sits in WHICH group; NAV_ITEMS stays the one list of pages.
 * WHY IMPORTANT: a page that is in NAV_ITEMS but in no group would vanish from the menu. groupedNav puts such a page in a last "More" group, so nothing is lost.
 * DANGER: hrefs here must match NAV_ITEMS exactly. Never copy labels or links here (DRY): groups hold only hrefs.
 * WHAT IT SOLVES: 13 flat links become six headed groups; adding a new page never hides it.
 * SYSTEM DESIGN: layer = lib (functional core). Flow: Sidebar -> [groupedNav(NAV_ITEMS, NAV_GROUPS)] -> groups with their items -> drawn with NavIcon.
 * SYSTEM DESIGN PRINCIPLE: single source of truth (one list of pages), functional core, fail safe (unlisted pages still show), DRY.
 * RULES: 1) every href appears in at most one group. 2) group order is the menu order. 3) an item missing from every group goes to "More". 4) empty groups are dropped.
 * HOW TO USE: const groups = groupedNav(NAV_ITEMS);   // [{ id, label, icon, items: [{ label, href, ready }] }]
 * REUSE IN FUTURE PROJECTS: 1) Salon app: groups Bookings, Clients, Money. 2) Farm marketplace: Produce, Buyers, Money. Copy the file and its test; change NAV_GROUPS.
 * WHEN SOMETHING GOES WRONG: a page appears under "More" -> its href is not listed in any group. A group is missing -> all its hrefs are absent from NAV_ITEMS.
 *
 * UPDATE (Week 31 Day 4, Interest and visits):
 *      Group 'grow' now lists /reports and /reports/interest. New function activeHref(pathname, items): the one menu line that best matches the page (longest address wins). Tested in apps/web/tests/navGroups.test.mjs tests 6 and 7. Nothing was removed.
 *
 * UPDATE (Week 31 Day 5, owner menu, Settings and page intros):
 *      Money group now lists /sales, /payments, /costs; shop group lists /setup, /shop-profile, /setup/buying, /settings; new group Help with /guide. Nothing was removed.
 */

// -----------------------------------------------------------------------------
// NAV_GROUPS: the headings, the icon name for each (see NavIcon.js) and the page links under each.
// Real life: "Track your money" holds Sales and Payments (the wallet ledger now lives inside Payments).
// -----------------------------------------------------------------------------
export const NAV_GROUPS = [
  { id: 'day', label: 'Your day', icon: 'sun', hrefs: ['/dashboard', '/today'] },
  { id: 'sell', label: 'Sell to customers', icon: 'bag', hrefs: ['/orders', '/inbox', '/customers'] },
  { id: 'products', label: 'Your products', icon: 'box', hrefs: ['/products', '/stock'] },
  { id: 'money', label: 'Track your money', icon: 'cash', hrefs: ['/sales', '/payments', '/costs'] },   // (Week 31 Day 5) Costs joins: it feeds the profit shown in Sales
  { id: 'grow', label: 'Grow your business', icon: 'trend', hrefs: ['/reports', '/reports/interest'] },
  { id: 'shop', label: 'My shop', icon: 'store', hrefs: ['/setup', '/shop-profile', '/setup/buying', '/settings'] },   // (Week 31 Day 5) Setup joins
  // (Week 31 Day 5) Help: the Guide page, how to use Rahisisha
  { id: 'help', label: 'Help', icon: 'book', hrefs: ['/guide'] },
];

// -----------------------------------------------------------------------------
// groupedNav: join the groups with the real items.
// Why: the group list holds only links, so a label or "ready" flag is never written twice.
// -----------------------------------------------------------------------------
export function groupedNav(items, groups = NAV_GROUPS) {
  const list = Array.isArray(items) ? items : [];
  const byHref = new Map(list.map((i) => [i.href, i]));
  const used = new Set();
  const out = [];
  for (const g of groups) {
    const found = [];
    for (const href of g.hrefs) {
      const item = byHref.get(href);
      if (item && !used.has(href)) { found.push(item); used.add(href); }
    }
    if (found.length > 0) out.push({ id: g.id, label: g.label, icon: g.icon, items: found });
  }
  // Safety net: a page nobody grouped still shows, under "More".
  const rest = list.filter((i) => !used.has(i.href));
  if (rest.length > 0) out.push({ id: 'more', label: 'More', icon: 'dots', items: rest });
  return out;
}

// (Week 31 Day 4, Interest and visits) activeHref(pathname, items) -> the href of the ONE menu line that matches this page best, or null.
// A line matches when the page is exactly its address or sits under it. When several match, the longest address wins.
// Real life: on /reports/interest both Reports (/reports) and Interest and visits (/reports/interest) match; the longer one wins,
// so only Interest and visits is lit. On /reports/stock only Reports matches, so Reports is lit.
export function activeHref(pathname, items) {
  const list = Array.isArray(items) ? items : [];
  let best = null;
  for (const item of list) {
    const h = item && item.href;
    if (typeof h !== 'string' || typeof pathname !== 'string') continue;
    if (pathname === h || pathname.startsWith(h + '/')) {
      if (best === null || h.length > best.length) best = h;
    }
  }
  return best;
}
