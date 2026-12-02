# receiptCode.js: which look the M-Pesa code gets

**File:** [`apps/web/src/lib/receiptCode.js`](../../../src/lib/receiptCode.js)

**RELATED FILES**
- [receiptCode.js](../../../src/lib/receiptCode.js) the code itself
- [receiptCode.test.mjs](../../../tests/receiptCode.test.mjs) | [test guide](../../tests/receiptCode.test.md)
- [useReceiptCode.js](../../../src/hooks/useReceiptCode.js) | [guide](../hooks/useReceiptCode.md) uses the phase words and the 20 seconds
- [ReceiptCodeBox.js](../../../src/components/shop/ReceiptCodeBox.js) | [guide](../components/shop/ReceiptCodeBox.md) draws the looks
- [PaymentStatus.js](../../../src/components/shop/PaymentStatus.js) | [guide](../components/shop/PaymentStatus.md) the receipt page
- [receiptBackfill.service.js](../../../../api/src/services/receiptBackfill.service.js) the server fix that saves a late code

## WHY THIS FILE EXISTS
The receipt page can have the M-Pesa code or not have it yet. "Is this a real code?" and "which look do we show?" are decided here as plain functions a test can check without a browser.

## WHY IMPORTANT
A wrong rule shows an empty box, a button that never goes away, or a made-up value as a payment code.

## DANGER
1. It only decides what to draw. Only the server decides that money was paid.
2. `cleanReceipt` is a safety filter: anything that is not 6 to 20 letters and numbers is "no code".
3. After a failed tap the look is `sms` with **no button**. A second button there is a loop with no exit.

## WHAT IT SOLVES (real life)
The shopper's screen confirms payment at 15 seconds. The code is not saved yet, so the page shows a thin "Get my M-Pesa code" pill. When the code arrives the pill becomes the dashed orange code box. If it never arrives, one calm line says the code is in the M-Pesa SMS.

## SYSTEM DESIGN
```
server order status -> useReceiptCode -> receiptView(receipt, phase) -> ReceiptCodeBox draws code | pill | looking | sms
```
Functional core (pure), layer: lib. In: a text or null and a phase word. Out: a clean code or a look word. Never touches the network, storage or React. 1 shop or 10,000 shops cost the same. Bad input becomes "no code".

## SYSTEM DESIGN PRINCIPLE
Functional core and imperative shell; single source of truth (the 20 seconds live here); graceful degradation; defence in depth (the server validates the code as well).

## RULES
1. A real code is 6 to 20 letters and numbers.
2. With a real code the look is always `code`.
3. No code and nothing asked: `pill`. While asking: `looking`. After the shopper's own tap found nothing: `sms`.
4. The page asks once by itself after 20 seconds.

## DECISIONS
Four looks, not five: no "Try again" look. The silent auto try never changes the look to `looking`, so the page does not flicker for a shopper who did nothing.

## TRADEOFFS
Easy to test and to reword. The phase words (`idle`, `looking`, `gaveUp`) are a small convention to remember.

## HOW TO USE
```js
import { receiptView, cleanReceipt, RECEIPT_AUTO_TRY_SECONDS } from '../../lib/receiptCode';
const look = receiptView(serverReceipt, phase);   // 'code' | 'pill' | 'looking' | 'sms'
```

## REUSE IN FUTURE PROJECTS
1. **Booking app with deposits:** a booking reference that arrives after confirmation. Change the pattern in `cleanReceipt`, keep the four looks.
2. **School fee tracker:** the bank's transaction code. Same.
Rahisisha-specific: the M-Pesa code shape and 20 seconds. General: "show it if we have it, one quiet way to ask, one calm fallback". Copy this file, its test, the hook and the box. First test: `receiptCode.test.mjs`.

## LINE BY LINE
```js
export const RECEIPT_AUTO_TRY_SECONDS = 20;
```
How long the page waits before it asks the server once by itself. Real life: a callback usually lands within seconds, so 20 catches most without a tap.

```js
export function cleanReceipt(value) {
  if (typeof value !== 'string') return '';
  const text = value.trim();
  return /^[A-Za-z0-9]{6,20}$/.test(text) ? text.toUpperCase() : '';
}
```
Argument: anything the server sent. Not text: no code. Trim spaces, then accept only 6 to 20 letters and numbers (the server's own rule) and show it in capitals. Real life: `' qgh7xyz123 '` becomes `QGH7XYZ123`; `'<b>X</b>'` becomes nothing.

```js
export function receiptView(receipt, phase) {
  if (cleanReceipt(receipt)) return 'code';
  if (phase === 'looking') return 'looking';
  if (phase === 'gaveUp') return 'sms';
  return 'pill';
}
```
Arguments: the server's receipt and the phase. Order matters: a real code always wins. Then the two special phases. Anything else (including `idle` and missing) is the quiet pill.

## WHEN SOMETHING GOES WRONG
| Symptom | Cause | Where to look | Fix |
|---|---|---|---|
| A fine-looking code is not shown | `cleanReceipt` refused it (spaces, symbols, wrong length) | the server's `payment.receipt` | fix the server value |
| Pill stays after a tap | phase did not reach `gaveUp` | the hook | see the hook guide |
| A test fails | see the test guide | `tests/receiptCode.test.mjs` | read the row for that test |

## IF YOU ONLY READ THIS PART
Code if we have a clean one; otherwise a thin pill; while asking, "getting"; after a failed tap, one calm SMS line. No button after that.
