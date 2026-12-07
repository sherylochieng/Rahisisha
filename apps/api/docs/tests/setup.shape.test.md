**FILE: apps/api/tests/setup.shape.test.js** (Week 31 Day 2)

RELATED FILES: [setup.shape.test.js](../../tests/setup.shape.test.js), [setup.service.md](../src/services/setup.service.md).

## WHAT THIS IS
Five pure tests of how a profile row becomes the four steps. Run: `node --experimental-vm-modules node_modules/jest-cli/bin/jest.js tests/setup.shape.test.js --runInBand`

## How to use this when a test fails
| Test | Real life if it fails | Urgency |
|---|---|---|
| 1 new shop | A brand-new shop gets an error instead of four undone steps | High |
| 2 each step's reason | A step ticks for the wrong reason | High |
| 3 complete | The card disappears too early or never | Medium |
| 4 payment returned | The payment page forgets what you chose | Medium |
| 5 unknown method | A bad old row ticks the payment step | Low |

## WHEN SOMETHING GOES WRONG
Test 2: check `shapeSetup` for the step that ticks wrongly.

## IF YOU ONLY READ THIS PART
Test 2 keeps each tick honest.

## UPDATE (Week 31 Day 2)
Test 2 also proves a call number alone ticks `profile`.
