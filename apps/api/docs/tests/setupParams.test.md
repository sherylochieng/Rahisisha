**FILE: apps/api/tests/setupParams.test.js** (Week 31 Day 2)

RELATED FILES: [setupParams.test.js](../../tests/setupParams.test.js), [setupParams.md](../src/services/setupParams.md).

## WHAT THIS IS
Seven pure tests of the payment checks. Run: `node --experimental-vm-modules node_modules/jest-cli/bin/jest.js tests/setupParams.test.js --runInBand`

## How to use this when a test fails
| Test | Real life if it fails | Urgency |
|---|---|---|
| 1 whatsapp stores nothing else | An old till lingers after choosing WhatsApp | Medium |
| 2 till and paybill digits | Customers are told to pay a number that cannot be a till | Urgent |
| 3 paybill account name | A paybill customer does not know what to type | High |
| 4 phone number form | Send-money numbers are stored in different forms or accept non-Kenyan numbers | High |
| 5 unknown words | A made-up method or a typo field is saved | High |
| 6 odd input | A broken form crashes the server | Medium |
| 7 word lists | Web and API disagree on the choices | High |

## WHEN SOMETHING GOES WRONG
Test 2 failing after a regex edit: the pattern is too loose or too strict; tills are 5 to 7 digits.

## IF YOU ONLY READ THIS PART
Test 2 protects the number customers pay.
