**FILE: apps/api/tests/isolation/stockValue.cross-tenant.test.js** (Week 31 Day 2)

RELATED FILES: [stockValue.cross-tenant.test.js](../../../tests/isolation/stockValue.cross-tenant.test.js), [stockValue.service.md](../../src/services/stockValue.service.md), [reports.routes.md](../../src/routes/reports.routes.md).

## WHAT THIS IS
Two tests with two shops holding a product with the same name.

## HOW TO USE
`node --experimental-vm-modules node_modules/jest-cli/bin/jest.js tests/isolation/stockValue.cross-tenant.test.js --runInBand`

## How to use this when a test fails
| Test | Real life if it fails | Urgency |
|---|---|---|
| 1 own stock only | A competitor learns your stock and costs | Urgent |
| 2 no cookie is 401 | Signed-out people read stock | Urgent |

Any failure is a data leak: check the `/v1/reports` mount line in app.js, then that the service uses `req.db`.

## WHEN SOMETHING GOES WRONG
Test 1 failing means the query ran without the shop rule.

## IF YOU ONLY READ THIS PART
Two urgent proofs of separation and sign-in.
