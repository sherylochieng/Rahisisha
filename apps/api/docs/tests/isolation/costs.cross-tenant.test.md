**FILE: apps/api/tests/isolation/costs.cross-tenant.test.js** (Week 31 Day 2)

RELATED FILES: [costs.cross-tenant.test.js](../../../tests/isolation/costs.cross-tenant.test.js), [costs.service.md](../../src/services/costs.service.md), [costs.routes.md](../../src/routes/costs.routes.md).

## WHAT THIS IS
Three tests with two shops that both sold a product called "Secret dress".

## HOW TO USE
`node --experimental-vm-modules node_modules/jest-cli/bin/jest.js tests/isolation/costs.cross-tenant.test.js --runInBand`

## How to use this when a test fails
| Test | Real life if it fails | Urgency |
|---|---|---|
| 1 own list only | A competitor sees which products you sold without costs | Urgent |
| 2 backfill stays in the shop | Another shop's costs change because of a same-name product | Urgent |
| 3 no cookie gives 401 | Signed-out people read or change costs | Urgent |

Any failure is a data leak: check the `/v1/costs` mount line in app.js, then that the service uses `req.db`.

## WHEN SOMETHING GOES WRONG
Test 2 failing means the UPDATE ran on a connection without the shop rule.

## IF YOU ONLY READ THIS PART
Three urgent proofs that shops are separated and sign-in is required.
