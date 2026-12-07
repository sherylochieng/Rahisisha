**FILE: apps/api/tests/isolation/stockBuy.cross-tenant.test.js** (Week 31 Day 2)

RELATED FILES: [stockBuy.cross-tenant.test.js](../../../tests/isolation/stockBuy.cross-tenant.test.js), [stockBuy.service.md](../../src/services/stockBuy.service.md), [reports.routes.md](../../src/routes/reports.routes.md).

## WHAT THIS IS
Two tests with two shops that both sold out of a product called "Secret dress".

## HOW TO USE
`node --experimental-vm-modules node_modules/jest-cli/bin/jest.js tests/isolation/stockBuy.cross-tenant.test.js --runInBand`

## How to use this when a test fails
| Test | Real life if it fails | Urgency |
|---|---|---|
| 1 own list only | A competitor sees what you reorder | Urgent |
| 2 no cookie is 401 | Signed-out people read your list | Urgent |

Any failure is a data leak: check the `/v1/reports` mount line in app.js, then that the service uses `req.db`.

## WHEN SOMETHING GOES WRONG
Test 1 failing means the query ran without the shop rule.

## IF YOU ONLY READ THIS PART
Two urgent proofs of separation and sign-in.
