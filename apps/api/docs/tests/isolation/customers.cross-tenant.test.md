**FILE: apps/api/tests/isolation/customers.cross-tenant.test.js** (Week 31 Day 2)

RELATED FILES: [customers.cross-tenant.test.js](../../../tests/isolation/customers.cross-tenant.test.js), [customers.service.md](../../src/services/customers.service.md), [customers.routes.md](../../src/routes/customers.routes.md).

## WHAT THIS IS
Four tests with two shops that each have a customer called "Secret Buyer".

## HOW TO USE
`node --experimental-vm-modules node_modules/jest-cli/bin/jest.js tests/isolation/customers.cross-tenant.test.js --runInBand`

## How to use this when a test fails
| Test | Real life if it fails | Urgency |
|---|---|---|
| 1 own customers only | A competitor sees who buys from you | Urgent |
| 2 other shop cannot open the page | Knowing an id opens another shop's customer | Urgent |
| 3 phone search stays inside the shop | Phone numbers can be found across shops | Urgent |
| 4 no cookie is 401 | Signed-out people read your customers | Urgent |

Any failure is a data leak: check the `/v1/customers` mount line in app.js, then that the service uses `req.db`.

## WHEN SOMETHING GOES WRONG
Test 1 or 3 failing means the query ran without the shop rule.

## IF YOU ONLY READ THIS PART
Four urgent proofs of separation and sign-in.
