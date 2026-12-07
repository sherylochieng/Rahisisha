**FILE: apps/api/tests/customers.happy-path.test.js** (Week 31 Day 2)

RELATED FILES: [customers.happy-path.test.js](../../tests/customers.happy-path.test.js), [customers.service.md](../src/services/customers.service.md), [customers.controller.md](../src/controllers/customers.controller.md).

## WHAT THIS IS
Thirteen tests on a real database.

## THE DATA (shop Customers)
Wanjiru Kamau: 3 paid orders (90, 20 and 2 days ago), KES 4,500, repeat. Achieng Otieno: 2 orders (100 and 80 days ago), KES 4,000, repeat and gone quiet. Faith Njeri: 1 delivered order 3 days ago plus an unpaid cart and a cancelled order that must not count, new. Mercy Atieno: 1 order 70 days ago, gone quiet. Ghost (only an unpaid cart) and Chatter (no orders) are not listed. Totals: all 4, new 1, repeat 2, quiet 2.

## HOW TO USE
`node --experimental-vm-modules node_modules/jest-cli/bin/jest.js tests/customers.happy-path.test.js --runInBand`

## How to use this when a test fails
| Test | Real life if it fails | Urgency |
|---|---|---|
| 1 who is listed | The wrong people appear as customers | Urgent |
| 2 orders and spent | Wrong money per customer | Urgent |
| 3 tile numbers | The big numbers are wrong | High |
| 4 flags | The wrong people are in Gone quiet | High |
| 5 filters | A tile shows the wrong list | Medium |
| 6 sorts | The wrong customer is on top | Low |
| 7 search | You cannot find a customer, or totals change when you search | Medium |
| 8 unknown words, page past the end | An error instead of a calm page | Low |
| 9 empty shop | New shops see an error | Medium |
| 10 customer page | Stats or order history are wrong | High |
| 11 unpaid and cancelled | An unpaid cart counts as a purchase | Urgent |
| 12 never paid | A chat-only customer breaks the page | Medium |
| 13 bad id | A database error instead of a 404 | Medium |

Fix order: 2, 1, 11, 4 in customers.service.js.

## WHEN SOMETHING GOES WRONG
Test 4 fails if the day limits or the Nairobi date rule changed.

## IF YOU ONLY READ THIS PART
Tests 1, 2 and 11 prove only real, paid orders make a customer.

## UPDATE (Week 31 Day 2, WhatsApp message builder)
Test 10 added: "each list item carries the last paid order". Real life if it fails: a message to a customer names an order they never paid for (an unpaid cart or a cancelled order) or the wrong one. Urgency: high. Wanjiru's last order must be the packed Gamma bag, and Faith's unpaid and cancelled orders must not be chosen.
