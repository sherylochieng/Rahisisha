# ReceiptCodeBox.js: the M-Pesa code on the receipt page

**File:** [`apps/web/src/components/shop/ReceiptCodeBox.js`](../../../../src/components/shop/ReceiptCodeBox.js)

**RELATED FILES**
- [ReceiptCodeBox.js](../../../../src/components/shop/ReceiptCodeBox.js) the component
- [useReceiptCode.js](../../../../src/hooks/useReceiptCode.js) | [guide](../../hooks/useReceiptCode.md) keeps the code and asks the server
- [receiptCode.js](../../../../src/lib/receiptCode.js) | [guide](../../lib/receiptCode.md) decides the look
- [receiptCode.test.mjs](../../../../tests/receiptCode.test.mjs) tests the rules it draws
- [PaymentStatus.js](../../../../src/components/shop/PaymentStatus.js) | [guide](PaymentStatus.md) PaidView holds it in the top card

## WHY THIS FILE EXISTS
It draws the M-Pesa code in four looks: the dashed orange code box, a thin "Get my M-Pesa code" pill, a quiet "Getting your code…" line, and one calm line saying the code is in the M-Pesa SMS.

## WHY IMPORTANT
The code is the shopper's proof of payment. The page must show it when we have it and never leave the shopper stuck when we do not.

## DANGER
1. Never add a button to the calm line.
2. The calm line must stay true: M-Pesa always sends an SMS.
3. It draws only a cleaned code, never a raw server value.

## WHAT IT SOLVES (real life)
Payment confirmed, code not saved yet: a small orange pill. One tap and the code appears, or one calm sentence says where else the code is.

## SYSTEM DESIGN
```
PaidView -> ReceiptCodeBox -> useReceiptCode -> API
```
Layer: component, thin shell. In: `slug`, `orderId`, `receipt`. Out: markup. It never decides the look or calls the API itself.

## SYSTEM DESIGN PRINCIPLE
Separation of concerns; a presentational component over a hook and a pure rule file.

## RULES
`'use client'`; `role="status"` on quiet lines for screen readers; brand colours only; small and quiet by design.

## DECISIONS
Four looks in one component because they share one spot and one hook. The pill is thin orange outline: seen, but far smaller than the code box.

## TRADEOFFS
One place for every look. The wording is fixed here, so change it here only.

## HOW TO USE
```jsx
<ReceiptCodeBox slug={slug} orderId={order.orderId} receipt={order.payment?.receipt} />
```

## REUSE IN FUTURE PROJECTS
1. **Booking app:** a "booking reference" box with the same four looks; change labels and the hook's fetch.
2. **School fee tracker:** a "Bank code" box with the same calm line.
Copy checklist: this file, the hook, `receiptCode.js`, the test. First test: `receiptCode.test.mjs`.

## LINE BY LINE
```jsx
const { code, view, tap } = useReceiptCode(slug, orderId, receipt);
```
The hook gives the code, the look word and the tap handler.

```jsx
if (view === 'code') return (<div className="... border-dashed border-brand-orange ..."> ... {code} ... </div>);
```
Look 1: the dashed orange box with label, code in a mono font and the screenshot hint. Real life: the slip pinned up.

```jsx
if (view === 'looking') return (<p role="status" ...><i className="ti ti-loader-2 animate-spin" />Getting your code…</p>);
```
Look 3: quiet and no button, while the server is asked.

```jsx
if (view === 'sms') return (<p role="status" ...>Your payment is safe. Your M-Pesa code is in the SMS from M-Pesa. The shop can see your order is paid.</p>);
```
Look 4: one calm line, no button, so there is no loop.

```jsx
return (<button type="button" onClick={tap} ...><i className="ti ti-refresh" />Get my M-Pesa code</button>);
```
Look 2 (the default when the code is missing): the thin orange pill. One tap calls the hook's `tap`.

## WHEN SOMETHING GOES WRONG
| Symptom | Cause | Where to look | Fix |
|---|---|---|---|
| Box empty | the page did not pass `slug`, `orderId` and `receipt` | PaidView in PaymentStatus.js | pass all three |
| Icons missing | Tabler font not loaded | the layout | the same fix as other `ti` icons |

## IF YOU ONLY READ THIS PART
Code box if we have it, a thin pill if not, "getting" while asking, one calm SMS line if still nothing.
