**FILE: apps/web/tests/customersLayout.test.mjs** (Week 31 Day 2)

RELATED FILES: [customersLayout.test.mjs](../../tests/customersLayout.test.mjs), [customers.page.md](../src/app/customers.page.md), [customers.id.page.md](../src/app/customers.id.page.md).

## WHAT THIS IS
Nine checks that read the source (comment lines dropped) for rules a pure function cannot prove. Run: `node --test tests/customersLayout.test.mjs`

## How to use this when a test fails
| Test | Real life if it fails | Urgency |
|---|---|---|
| 1 loud errors | A failing API shows a calm empty list | Urgent |
| 2 Not found | A bad id crashes instead of Not found | High |
| 3 server and client | A page became client-side and heavy | Medium |
| 4 one link per row | Invalid HTML, broken taps on phones | High |
| 5 page 1 on change | A search lands on a missing page | Medium |
| 6 menu | Customers vanished from the menu or moved | Medium |
| 7 WhatsApp link | The button opens unsafely or shows with no link | High |
| 8 tiles and grid | Tiles stop filtering, columns misalign | Medium |
| 9 loading | A blank screen on slow phones | Low |

## WHEN SOMETHING GOES WRONG
Test 6 fails: check NAV_ITEMS in Sidebar.js (Orders, Customers, Wallet order).

## IF YOU ONLY READ THIS PART
Tests 1, 4 and 7 matter most.

## UPDATE (Week 31 Day 2, WhatsApp message builder)
Test 4 changed: a row now has ONE page link plus ONE separate WhatsApp link that must not be inside it and must sit above it (`relative z-10`). Test 7 changed: the button now lives in CustomerMessageBuilder and must open in a new tab with `noopener noreferrer`. Test 10 added (urgent): both pages must take the shop name and link from `ownerShop`, which reads the signed-in session and never the address bar.

## UPDATE (Week 31 Day 2, clickable-looking rows)
Test 4 now also checks that every row has the aria-hidden arrow, the orange hover outline and the underlined name on hover. Real life if it fails: rows look dead and owners do not realise they can tap them (especially on phones). Urgency: low.
