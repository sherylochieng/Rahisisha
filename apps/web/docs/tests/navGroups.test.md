**FILE: apps/web/tests/navGroups.test.mjs (Week 31 Day 2)**

RELATED FILES
- [navGroups.test.mjs](../../tests/navGroups.test.mjs) : the code.
- [navGroups.md](../src/lib/navGroups.md) : the file under test.

## WHAT THIS IS
Five tests. They read the real list of pages out of Sidebar.js, so they follow the real menu. Run: `node --test tests/navGroups.test.mjs`

## How to use this when a test fails
| Test | Real life if it fails | Urgency |
|---|---|---|
| 1 every page in exactly one group | A page vanishes from the menu, or shows twice | High |
| 2 groups and order | Owners see headings in a different order than agreed | Low |
| 3 unlisted page goes under More | A new page is hidden until someone fixes the groups | High |
| 4 icons exist | A heading shows three dots | Low |
| 5 real items, not copies | Labels drift between two lists | Medium |

## WHEN SOMETHING GOES WRONG
Test 1 after adding a page: add its href to a group in navGroups.js.

## IF YOU ONLY READ THIS PART
Tests 1 and 3 keep every page reachable.

## UPDATE (Week 31 Day 4, Interest and visits)

Tests 6 and 7 pin activeHref (apps/web/src/lib/navGroups.js). Nothing was removed.

## UPDATE (Week 31 Day 5, owner menu, Settings and page intros)

The item pattern accepts icon, test 2 expects the Help group and Costs in money, new test 8 checks icons and the new pages. Nothing important was removed.
