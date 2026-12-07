**FILE: apps/api/tests/setup.happy-path.test.js** (Week 31 Day 2)

RELATED FILES: [setup.happy-path.test.js](../../tests/setup.happy-path.test.js), [setup.service.md](../src/services/setup.service.md), [setup.controller.md](../src/controllers/setup.controller.md).

## WHAT THIS IS
Ten tests on a real database with a fresh shop. Run: `node --experimental-vm-modules node_modules/jest-cli/bin/jest.js tests/setup.happy-path.test.js --runInBand`

## How to use this when a test fails
| Test | Real life if it fails | Urgency |
|---|---|---|
| 1 brand-new shop | New owners see an error | High |
| 2 WhatsApp number ticks profile | Step 1 never ticks | Medium |
| 3 buyable product only | A draft, photo-less, out-of-stock or deleted product wrongly counts as "ready" | High |
| 4 WhatsApp choice keeps the profile | Choosing WhatsApp wipes the shop profile | Urgent |
| 5 till, paybill, number saved | Customers are told the wrong place to pay | Urgent |
| 6 bad choice is a 400 | A bad till is saved or the error is unclear | High |
| 7 database refuses bad rows | A bug can leave "manual" with no number | Medium |
| 8 sharing ticks and stays | Step 4 flickers or the first-share time moves | Low |
| 9 all four is complete | The card never disappears | Medium |
| 10 no profile row yet | Sharing crashes for a new shop | Medium |

Fix order: 4, 5, 3.

## WHEN SOMETHING GOES WRONG
Any failure with "column pay_method does not exist": run migration 044 on the database you are testing.

## IF YOU ONLY READ THIS PART
Tests 4 and 5 protect the profile and the payment details.

## UPDATE (Week 31 Day 2)
New test 11 (second shop): a call number alone ticks the profile step. If it fails, a shop with no WhatsApp can never finish setup.
