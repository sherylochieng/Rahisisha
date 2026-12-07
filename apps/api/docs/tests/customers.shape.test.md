**FILE: apps/api/tests/customers.shape.test.js** (Week 31 Day 2)

RELATED FILES: [customers.shape.test.js](../../tests/customers.shape.test.js), [customers.service.md](../src/services/customers.service.md).

## WHAT THIS IS
Five pure tests of how database rows become the customer list and the customer page.

## HOW TO USE
`node --experimental-vm-modules node_modules/jest-cli/bin/jest.js tests/customers.shape.test.js --runInBand`

## How to use this when a test fails
| Test | Real life if it fails | Urgency |
|---|---|---|
| 1 numbers and dates | The page shows text instead of money and sorts wrongly | High |
| 2 missing name | A customer with no name crashes the list | Medium |
| 3 empty and odd input | A new shop or odd row crashes the page | Medium |
| 4 one customer | The customer page loses their stats or orders | High |
| 5 never paid | A chat-only customer gets an error page | Medium |

## WHEN SOMETHING GOES WRONG
Test 1 first: spent comes from the database as text.

## IF YOU ONLY READ THIS PART
Test 1 keeps money as real numbers.

## UPDATE (Week 31 Day 2, WhatsApp message builder)
Test 6 added: "each customer gets their last order, or null". Real life if it fails: the WhatsApp button on a row names the wrong order or crashes for a customer with none. Urgency: medium. It feeds `withLastOrders` database-like rows and checks the match by customer, the null case, and empty input.
