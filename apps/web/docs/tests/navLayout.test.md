**FILE: apps/web/tests/navLayout.test.mjs (Week 31 Day 2)**

RELATED FILES
- [navLayout.test.mjs](../../tests/navLayout.test.mjs) : the code.
- [Sidebar.md](../src/components/owner/Sidebar.md), [MobileNav.md](../src/components/owner/MobileNav.md), [NavIcon.md](../src/components/owner/NavIcon.md) : what it reads.

## WHAT THIS IS
Seven source-reading tests (comment lines removed). Run: `node --test tests/navLayout.test.mjs`

## How to use this when a test fails
| Test | Real life if it fails | Urgency |
|---|---|---|
| 1 flat list kept, groups drawn from it | The phone menu or older checks break | High |
| 2 Today badge and Soon tag | The count or the Soon tag disappears | Medium |
| 3 setup button conditional | The button shows for ready shops, or never | Medium |
| 4 icons decoration only | Screen readers read icon names | Low |
| 5 labelled nav | Screen reader users cannot jump to the menu | Low |
| 6 layout feeds both menus | Phone and desktop disagree about setup | Medium |
| 7 setupNavView | Wrong count on the button | Low |

## WHEN SOMETHING GOES WRONG
Test 1: someone removed `NAV_ITEMS` from Sidebar.js; the phone menu depends on it.

## IF YOU ONLY READ THIS PART
Test 1 protects the phone menu.

## UPDATE (Week 31 Day 2)
Test 7 now expects `setupNavView` to return `Ready` (not `null`) when the shop is complete, because the button stays.

## UPDATE (Week 31 Day 5, owner menu, Settings and page intros)

Test 4 expects <NavIcon name={item.icon} /> on items and none on headings; test 6 ignores the closed old MobileNav comment. Nothing important was removed.
