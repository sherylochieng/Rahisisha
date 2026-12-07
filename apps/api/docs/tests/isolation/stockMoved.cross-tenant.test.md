**FILE: apps/api/tests/isolation/stockMoved.cross-tenant.test.js** (Week 31 Day 2)

RELATED FILES: [stockMoved.cross-tenant.test.js](../../../tests/isolation/stockMoved.cross-tenant.test.js), [stockMoved.service.md](../../src/services/stockMoved.service.md), [reports.routes.md](../../src/routes/reports.routes.md).

## WHAT THIS IS
Two tests with two shops that both sold a product called "Secret dress".

## HOW TO USE
`node --experimental-vm-modules node_modules/jest-cli/bin/jest.js tests/isolation/stockMoved.cross-tenant.test.js --runInBand`

## How to use this when a test fails
| Test | Real life if it fails | Urgency |
|---|---|---|
| 1 own movements only | A competitor learns how much you sell | Urgent |
| 2 no cookie is 401 | Signed-out people read your stock book | Urgent |

Any failure is a data leak: check the `/v1/reports` mount line in app.js, then that the service uses `req.db`.

## WHEN SOMETHING GOES WRONG
Test 1 failing means the query ran without the shop rule.

## IF YOU ONLY READ THIS PART
Two urgent proofs of separation and sign-in.
