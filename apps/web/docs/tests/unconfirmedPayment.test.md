# unconfirmedPayment.test.mjs: proving the 5-minute rule

**File:** [`apps/web/tests/unconfirmedPayment.test.mjs`](../../tests/unconfirmedPayment.test.mjs)

**RELATED FILES**
- [unconfirmedPayment.test.mjs](../../tests/unconfirmedPayment.test.mjs) the tests
- [unconfirmedPayment.js](../../src/lib/unconfirmedPayment.js) | [guide](../src/lib/unconfirmedPayment.md) the file under test
- [MyOrdersView.js](../../src/components/market/MyOrdersView.js) | [guide](../src/components/market/MyOrdersView.md) uses the rule

## WHAT THIS IS
Six plain `node --test` tests. No browser, no React.

## HOW TO USE
`cd apps/web && npm test`, or `node --test tests/unconfirmedPayment.test.mjs`.

## How to use this when a test fails
| Test name | Who is hurt if it fails | Urgency | Look at |
|---|---|---|---|
| the wait is five minutes | shoppers wait a different time than promised | Medium | `UNCONFIRMED_AFTER_MINUTES` |
| a waiting order under five minutes is not unconfirmed | a normal slow payment looks broken | High | the `>=` comparison |
| a waiting order at five minutes or more is unconfirmed | a stuck shopper is never helped | Urgent | the `>=` comparison |
| paid and failed orders are never unconfirmed | a paid card is relabelled | Urgent | the state check |
| a missing or broken date is not unconfirmed | the orders page crashes or lies | High | the `isFinite` check |
| an order that starts in the future is not unconfirmed | a wrong phone clock looks stuck | Medium | the subtraction |

## WHEN SOMETHING GOES WRONG
Imports must end in `.js`. If every test fails, the lib path or export name changed.

## REUSE IN FUTURE PROJECTS
Copy for a booking or fee app and change the minutes. First test: this one.

## IF YOU ONLY READ THIS PART
Six checks: 5 minutes, never earlier, only for waiting orders, and bad dates never crash.
