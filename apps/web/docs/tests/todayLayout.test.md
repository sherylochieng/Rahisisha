# **apps/web/tests/todayLayout.test.mjs**: keeps the Today page wired in and safe

*(Week 31 Day 1, the "Needs you today" page, web part)*

**RELATED FILES**
- [todayLayout.test.mjs](../../tests/todayLayout.test.mjs): the tests. [today.page.md](../src/app/today.page.md), [NavBadge.md](../src/components/owner/NavBadge.md), [TodayRow.md](../src/components/owner/TodayRow.md), [Sidebar.md](../src/components/owner/Sidebar.md), [MobileNav.md](../src/components/owner/MobileNav.md), [layout.md](../src/app/%28authed%29/layout.md), [dashboard.page.md](../src/app/dashboard.page.md): the files checked.

## WHAT THIS IS
13 text checks (no browser test runner). Whole-line comments are removed first so a sentence in a header cannot fool a check. Run: `cd apps/web && node --test tests/todayLayout.test.mjs`.

## WHY IT EXISTS, WHY IMPORTANT, DANGER
A later edit could drop the menu item, let a failed badge request crash every page, or nest a link in a link. These pin names and words, not looks: check phone and computer by eye.

## HOW TO USE THIS WHEN A TEST FAILS
| # | Test says | Who is hurt | Urgency | Fix first |
|---|---|---|---|---|
| 1 | Today is a ready menu item | owner cannot find the page | high | `NAV_ITEMS` |
| 2 | both menus draw the badge on Today only | phone menu has no count | medium | Sidebar / MobileNav |
| 3 | layout catches the badge request and passes it to both menus | one failed call blocks EVERY page | highest | the `.catch` in `layout.js` |
| 4 | Overview catches its request, shows the line only when needed | the Overview crashes | high | `dashboard/page.js` |
| 5 | Today page is loud (no catch) and a server page | a failure looks like "nothing to do" | high | `today/page.js` |
| 6 | page uses the shared kit | page drifts from Stock | low | page JSX |
| 7 | tiles link to filters and light up | tiles do nothing | high | the `StatTile` line |
| 8 | filter read with parseFilter | bad address breaks page | medium | page top |
| 9 | row is one link, button is a span | taps break on phones | high | `TodayRow.js` |
| 10 | badge and row fetch nothing, no state | menu flashes on every page | medium | remove fetch/state |
| 11 | badge says "waiting" for screen readers, null draws nothing | screen reader users hear "9" only | medium | `NavBadge.js` |
| 12 | cost note says future sales | owner expects past sales to change | medium | the note text |
| 13 | loading placeholder exists | blank screen while loading | low | `loading.js` |

## WHEN SOMETHING GOES WRONG
If you renamed something on purpose, update the word in the test and here. Never loosen a check without reading what it protects.

## IF YOU ONLY READ THIS PART
13 checks that Today is in both menus, safe when its badge request fails, and loud when its own request fails.

---

## UPDATE (Week 31 Day 1): tests 5 and 8 adjusted, 14 to 18 added
*Added or adjusted, nothing removed.* Test 5 now expects `await serverGet(todayApiPath(params))` (still no `.catch`, still a server page). Test 8 expects `parseTodayParams(await searchParams)`. New: 14 the toolbar is a client component that replaces the address and returns to page 1, 15 it uses the shared controls, 16 category and sort only when the lib says so, 17 pills and page numbers on a tile only, 18 the layout and Overview still call plain `/today`.

## UPDATE (Week 31 Day 2, Add costs)
Test 12 now checks the new footnote words ("profit shows, for your next sales and, if you choose, your past ones too") and the `/costs` link. Real life if it fails: the page tells the owner something untrue about what adding a cost does, or the link is gone.

## UPDATE (Week 31 Day 2, Sidebar groups)
Test 3: the two layout regexes now also accept the new `setupNav` prop on `<Sidebar>` and `<MobileNav>` (an optional group). Nothing else changed.
