**FILE: apps/web/tests/customersView.test.mjs** (Week 31 Day 2)

RELATED FILES: [customersView.test.mjs](../../tests/customersView.test.mjs), [customersView.md](../src/lib/customersView.md).

## WHAT THIS IS
Nine plain tests of the Customers rules. Run: `node --test tests/customersView.test.mjs`

## How to use this when a test fails
| Test | Real life if it fails | Urgency |
|---|---|---|
| 1 address words | A typed address breaks the page | Medium |
| 2 addresses | Links lose your filter or search, or the API call is wrong | Medium |
| 3 tiles | The big numbers or their filters are wrong | High |
| 4 rows | Names, money or dates read wrongly | High |
| 5 the message | A message to a real customer is wrong or carries money | Urgent |
| 6 WhatsApp link | A broken button, or a button for a bad number | High |
| 7 customer page | Stats or order history are wrong | High |
| 8 equals the API | A tile silently shows everyone, or tag and tile disagree | Urgent |
| 9 empty words | The wrong reason is shown | Low |

Fix order: 8, 5, 3, 4.

## WHEN SOMETHING GOES WRONG
Test 8 fails after someone edited customersParams.js: change the same words or day limits in customersView.js.

## IF YOU ONLY READ THIS PART
Tests 5 and 8 protect customers and the numbers.

## UPDATE (Week 31 Day 2, WhatsApp message builder)
Five tests added. Test 10 (urgent): the message carries shop name, last order and link. Test 11 (urgent): each part switches off and money never appears. Test 12 (high): each row has its own WhatsApp link. Test 13 (urgent): the last order named is a real sale, never an unpaid cart or a cancelled order. Test 14 (high): the customer page gives the message box its data, and none when there is no number.
