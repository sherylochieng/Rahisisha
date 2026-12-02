# receiptCode.test.mjs: proving the receipt-code rules

**File:** [`apps/web/tests/receiptCode.test.mjs`](../../tests/receiptCode.test.mjs)

**RELATED FILES**
- [receiptCode.test.mjs](../../tests/receiptCode.test.mjs) the tests
- [receiptCode.js](../../src/lib/receiptCode.js) | [guide](../src/lib/receiptCode.md) the file under test
- [useReceiptCode.js](../../src/hooks/useReceiptCode.js) | [guide](../src/hooks/useReceiptCode.md) uses these rules
- [ReceiptCodeBox.js](../../src/components/shop/ReceiptCodeBox.js) | [guide](../src/components/shop/ReceiptCodeBox.md) draws them

## WHAT THIS IS
Eight plain `node --test` tests for the pure rules. No browser, no React.

## HOW TO USE
`cd apps/web && npm test` (or `node --test tests/receiptCode.test.mjs`).

## How to use this when a test fails
Read the test name as a sentence, find its row, see who is affected, fix the urgent ones first.

| Test name | Who is hurt if it fails | Urgency | Look at |
|---|---|---|---|
| the page tries once by itself after 20 seconds | the code appears late or too early | Medium | `RECEIPT_AUTO_TRY_SECONDS` |
| a real code is kept and written in capitals | the shopper's proof is altered | High | `cleanReceipt` |
| anything that is not a code is treated as no code | junk shown as a payment code | High | the pattern in `cleanReceipt` |
| with a real code the look is always code | the code is hidden | High | first line of `receiptView` |
| no code and nothing asked yet shows the pill | the shopper has no way to ask | High | last line of `receiptView` |
| while asking shows looking | a tap feels dead | Low | the `looking` line |
| after a tap that found nothing shows the sms line | a button loop, or an empty page | High | the `gaveUp` line |
| a junk value counts as no code | junk accepted | High | `cleanReceipt` |

## WHEN SOMETHING GOES WRONG
- Import errors: imports must end in `.js`.
- All tests fail: the path in the import is wrong or the lib file was renamed.

## REUSE IN FUTURE PROJECTS
Copy and change the sample codes for a booking or fee app. First test: this one.

## IF YOU ONLY READ THIS PART
Eight checks that a real code is always shown, junk never is, the pill is the default, and a failed tap ends in a calm line, not a button.
