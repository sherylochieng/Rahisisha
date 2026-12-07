**FILE: apps/api/tests/isolation/setup.cross-tenant.test.js** (Week 31 Day 2)

RELATED FILES: [setup.cross-tenant.test.js](../../../tests/isolation/setup.cross-tenant.test.js), [setup.service.md](../../src/services/setup.service.md), [setup.routes.md](../../src/routes/setup.routes.md).

## WHAT THIS IS
Four tests with two shops. Run: `node --experimental-vm-modules node_modules/jest-cli/bin/jest.js tests/isolation/setup.cross-tenant.test.js --runInBand`

## How to use this when a test fails
| Test | Real life if it fails | Urgency |
|---|---|---|
| 1 own choice only | A shop sees where another shop's customers pay | Urgent |
| 2 saving does not cross | One shop's till overwrites another's | Urgent |
| 3 tenant id in the body refused | A request can write into another shop | Urgent |
| 4 no cookie is 401 | Signed-out people read or change payment details | Urgent |

Any failure is a leak: check the `/v1/setup` mount line in app.js, then that the service uses `req.db`.

## WHEN SOMETHING GOES WRONG
Test 2 failing means the upsert ran without the shop rule.

## IF YOU ONLY READ THIS PART
Four urgent proofs of separation and sign-in.
