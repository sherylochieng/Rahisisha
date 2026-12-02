# useReceiptCode.js: keeping and fetching the M-Pesa code

**File:** [`apps/web/src/hooks/useReceiptCode.js`](../../../src/hooks/useReceiptCode.js)

**RELATED FILES**
- [useReceiptCode.js](../../../src/hooks/useReceiptCode.js) the hook
- [receiptCode.js](../../../src/lib/receiptCode.js) | [guide](../lib/receiptCode.md) the pure rules
- [receiptCode.test.mjs](../../../tests/receiptCode.test.mjs) tests those rules
- [checkoutApi.js](../../../src/lib/checkoutApi.js) `fetchOrderStatus`, the one call it makes
- [ReceiptCodeBox.js](../../../src/components/shop/ReceiptCodeBox.js) | [guide](../components/shop/ReceiptCodeBox.md) the component that uses it
- [PaymentStatus.js](../../../src/components/shop/PaymentStatus.js) the receipt page
- [checkout.controller.js](../../../../api/src/controllers/checkout.controller.js) the order status it reads
- [receiptBackfill.service.js](../../../../api/src/services/receiptBackfill.service.js) why the code can arrive late

## WHY THIS FILE EXISTS
The receipt page can open before the server has saved the code. The hook keeps the code, asks the server once by itself after 20 seconds, asks again when the shopper taps the pill, and says which look to draw.

## WHY IMPORTANT
Without it the code stays missing until a reload. With it the code appears on its own, and a shopper who needs it has one quiet button.

## DANGER
1. A timer left after the page closes would update a page that is gone, so the effect cleans it.
2. Two asks must never overlap (`busyRef`).
3. It only READS the order. It never marks anything paid.
4. The silent auto try never moves the look to "gave up". Only the shopper's own tap can.

## WHAT IT SOLVES (real life)
Confirmed at 15 seconds, no code yet. At 20 seconds the page asks quietly. The code is there, so the dashed orange box appears. The shopper never tapped.

## SYSTEM DESIGN
```
ReceiptCodeBox -> useReceiptCode -> fetchOrderStatus -> API -> payment_attempts.mpesa_reference
```
Layer: hook. In: slug, order id, the receipt the page already has. Out: `{ code, view, tap }`. One small state and at most two reads per receipt page. A second tap while one is running is ignored.

## SYSTEM DESIGN PRINCIPLE
Separation of concerns (rules in lib, behaviour in hook, drawing in component); DRY; graceful degradation.

## RULES
`'use client'` first; always clean timers; never overlap two asks; the auto try is silent; a tap that finds nothing ends in `gaveUp` (no more buttons).

## DECISIONS
Reads the whole order status (the call the waiting screen already uses) instead of a new endpoint. "Getting your code…" shows for at least 0.8 seconds so the tap feels answered.

## TRADEOFFS
No new API route. It downloads a few hundred bytes for one field, at most twice.

## HOW TO USE
```jsx
const { code, view, tap } = useReceiptCode(slug, order.orderId, order.payment?.receipt);
return view === 'code' ? <b>{code}</b> : <button onClick={tap}>Get my code</button>;
```

## REUSE IN FUTURE PROJECTS
1. **Booking app:** a booking reference that arrives after confirmation; swap `fetchOrderStatus` and the field name.
2. **School fee tracker:** the bank code after a parent pays.
Snippet in another project: `const { code, view, tap } = useReceiptCode('salon-x', bookingId, booking.reference);`
Copy checklist: this hook, `receiptCode.js`, its test. First test: `receiptCode.test.mjs`.

## LINE BY LINE
```js
const [code, setCode] = useState(() => cleanReceipt(serverReceipt));
const [phase, setPhase] = useState('idle');
const busyRef = useRef(false);
const goneRef = useRef(false);
```
`code` is what we hold (clean or empty). `phase` is `idle`, `looking` or `gaveUp`. `busyRef` stops two asks overlapping. `goneRef` says the page closed, so late answers are ignored.

```js
useEffect(() => { const fresh = cleanReceipt(serverReceipt); if (fresh) setCode(fresh); }, [serverReceipt]);
```
If the page got a newer order with the code (the waiting screen refreshed), take it.

```js
const ask = useCallback(async () => {
  if (busyRef.current) return '';
  busyRef.current = true;
  try {
    const r = await fetchOrderStatus(slug, orderId);
    const found = r.ok ? cleanReceipt(r.data?.payment?.receipt) : '';
    if (found && !goneRef.current) setCode(found);
    return found;
  } finally { busyRef.current = false; }
}, [slug, orderId]);
```
Reads the order once. Returns the code found, or `''` when there is none or the network failed. `finally` always frees the lock. Real life: asking the cashier for the slip once.

```js
useEffect(() => { goneRef.current = false; return () => { goneRef.current = true; }; }, []);
```
Flips only when the page really closes.

```js
useEffect(() => {
  if (code) return undefined;
  const id = setTimeout(() => { ask(); }, RECEIPT_AUTO_TRY_SECONDS * 1000);
  return () => clearTimeout(id);
}, [code, ask]);
```
The silent auto try, once, 20 seconds after the page opens, only while the code is missing.

```js
const tap = useCallback(async () => {
  if (busyRef.current || phase === 'looking') return;
  setPhase('looking');
  const [found] = await Promise.all([ask(), new Promise((r) => setTimeout(r, MIN_LOOKING_MS))]);
  if (goneRef.current) return;
  setPhase(found ? 'idle' : 'gaveUp');
}, [ask, phase]);
```
The shopper's tap: shows "looking", asks, waits at least 0.8 seconds, then returns to normal if the code came, or `gaveUp` (the calm line, no buttons) if not.

```js
return { code, view: receiptView(code, phase), tap };
```
What the component needs: the code, the look, and the tap handler.

## WHEN SOMETHING GOES WRONG
| Symptom | Cause | Where to look | Fix |
|---|---|---|---|
| Pill never becomes the code | The API never saved the code (no callback) | Render logs for the POST to `/callbacks/mpesa/<shop>`; `payment_attempts.mpesa_reference` | server side; the shopper has the M-Pesa SMS |
| "Getting your code…" never ends | The network call never answers | browser network tab | check the API |
| Page updates after closing | the cleanup was removed | the two effects | restore them |

## IF YOU ONLY READ THIS PART
It holds the code, asks once by itself at 20 seconds, asks again on a tap, and ends in a calm line with no button if there is still nothing.
