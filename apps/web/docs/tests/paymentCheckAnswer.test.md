# paymentCheckAnswer.test.mjs: proving the kind answers

**File:** [`apps/web/tests/paymentCheckAnswer.test.mjs`](../../tests/paymentCheckAnswer.test.mjs)

**RELATED FILES**
- [paymentCheckAnswer.test.mjs](../../tests/paymentCheckAnswer.test.mjs) the tests
- [paymentCheckAnswer.js](../../src/lib/paymentCheckAnswer.js) | [guide](../src/lib/paymentCheckAnswer.md) the file under test
- [myOrders.js](../../src/lib/myOrders.js) `classifyOrderStatus`
- [useMyOrders.js](../../src/hooks/useMyOrders.js) | [guide](../src/hooks/useMyOrders.md) depends on `answerData`

## WHAT THIS IS
Ten plain `node --test` tests for the pure rules. No browser, no React.

## HOW TO USE
`cd apps/web && npm test`, or `node --test tests/paymentCheckAnswer.test.mjs`.

## How to use this when a test fails
Read the test name as a sentence, find its row, see who is hurt, fix the urgent ones first.

| Test name | Who is hurt if it fails | Urgency | Look at |
|---|---|---|---|
| answerData opens the envelope and gives the data | every order card stays "waiting" for ever (the old bug) | Urgent | `answerData` |
| answerData gives null for a refusal, an empty reply or junk | a refusal is treated as an order | High | `answerData` |
| a paid payment answers paid | a paid shopper is told nothing | High | `describeCheck` first branch |
| a packed order also answers paid | a packed order looks unpaid | High | `classifyOrderStatus` |
| a failed payment says it did not go through and that she can pay again | a shopper is stuck after a failed payment | High | the `failed` branch |
| not confirmed yet says the payment is safe and never tells her to pay again | double payment | Urgent | the `notYet` text |
| a cancelled order answers gone | a closed order keeps asking | Medium | the `closed` branch |
| too_soon says to wait a few seconds | the shopper keeps tapping | Medium | the `too_soon` line |
| not_found answers gone | an old order loops | Medium | the `not_found` line |
| anything else is offline with a kind sentence | a raw error is shown | High | the last return |

## WHEN SOMETHING GOES WRONG
Imports must end in `.js`. If every test fails, the import path to `myOrders.js` changed.

## REUSE IN FUTURE PROJECTS
Copy for a booking or fee app and change the words. First test: this one.

## IF YOU ONLY READ THIS PART
Ten checks: the envelope is opened, paid is paid, not-yet is safe and never says pay again, and every refusal becomes one kind sentence.
