**FILE: apps/web/src/components/shop/ChangeNumberForm.js**

## RELATED FILES

- [apps/web/src/components/shop/ChangeNumberForm.js](../../../../src/components/shop/ChangeNumberForm.js) (the code this guide explains)
- [apps/web/docs/src/components/shop/ChangeNumberForm.md](ChangeNumberForm.md) (its guide, line by line)
- [apps/web/src/components/shop/PaymentStatus.js](../../../../src/components/shop/PaymentStatus.js) (shows this form on the waiting screen and on the failed screen)
- [apps/web/src/components/shop/CheckoutForm.js](../../../../src/components/shop/CheckoutForm.js) (checkPhone and prettyPhone: the ONE phone rule, reused here)
- [apps/web/src/lib/paymentWait.js](../../../../src/lib/paymentWait.js) (describePayError: the kind sentence for every refusal)
- [apps/web/src/lib/checkoutApi.js](../../../../src/lib/checkoutApi.js) (startPayment: the call PaymentStatus makes with the new number)
- [apps/api/src/controllers/checkout.controller.js](../../../../../api/src/controllers/checkout.controller.js) (the till: cleans the number again, refuses a double prompt)

## WHY THIS FILE EXISTS

One small form: "Send the M-Pesa request to a different number". It is the shopper's way out when the prompt never arrives
or the phone has no money. It is used on BOTH the waiting screen and the failed screen, so it lives once, here.

## WHY IMPORTANT

Before this, a shopper with a wrong number could only leave the page. A shopper who leaves does not buy. This form keeps the
same order and the same basket and only changes where the prompt goes.

## DANGER

1. The form never decides that a second prompt is allowed. It asks the parent, which asks the till. The till refuses while the
   first request may still be paid (that refusal protects the shopper from paying twice). The form only DISPLAYS that answer.
2. The number is private. It is never written to the console, the address bar or storage by this form.
3. Disable the button while sending, or a double tap sends two requests.

## WHAT IT SOLVES

Real life: Amina typed 0712 345 67 by mistake. After 20 seconds the screen says "Didn't get the request?" She taps "Send to
a different number", types her real number, taps Send, and the prompt arrives. Same order, same total, no starting over.

## SYSTEM DESIGN

Architecture: thin client component (state for the box and the message only); rules live in lib and in CheckoutForm.
Layer: component.
Flow: shopper types -> checkPhone (clean + check) -> onSend(msisdn) [PaymentStatus.handleSendToNumber]
      -> startPayment(slug, orderId, msisdn) -> API (/pay) -> answer -> describePayError -> one sentence under the box.
In: onSend(msisdn) that returns { ok: true } or { ok: false, error }; optional startOpen. Out: draws a form.
Must never: call the network itself, mark anything paid, or keep the number.
Scaling: purely local; 10,000 shops make no difference. Bad input: checkPhone refuses it before any call is made.
Where it sits in Rahisisha: the buyer checkout, inside PaymentStatus.

## SYSTEM DESIGN PRINCIPLE

Separation of concerns (the form draws and validates; the screen above owns the payment); DRY (one phone rule, one
refusal wording); defence in depth (the form checks the number, the till checks it again and also refuses double prompts).

## RULES

1. The box is hidden behind a button, so it does not crowd a screen where most shoppers just wait.
2. The number is checked with the same rule as the checkout form (checkPhone) before anything is sent.
3. While sending, the button is disabled and says "Sending...".
4. On success the form closes and clears itself (the screen above shows the new waiting state).
5. On refusal the sentence from describePayError stays under the box, in navy for information and red for an error.

## DECISIONS

Alternative: send the number through the old "Use a different number" link (it builds a NEW order). Rejected: a new order
would hold the stock twice. Here the same order is reused.
Alternative: a modal. Rejected: on a phone a plain box under the buttons is easier and cannot get lost behind the keyboard.

## WHERE USED

PaymentStatus.js (WaitingView and FailedView).

## TRADEOFFS

Gain: one form, two screens; no new order. Cost: the number typed here is not saved for next time (CheckoutForm saves the
original one). Change it when: shoppers often use the second number again, then remember it.

## HOW TO USE (worked example)

```js
<ChangeNumberForm
  onSend={async (msisdn) => {
    const r = await startPayment(slug, orderId, msisdn);
    return r.ok ? { ok: true } : { ok: false, error: r.error };
  }}
/>
```

## REUSE IN FUTURE PROJECTS

Example 1, a salon deposit page: the same "send the prompt to another phone" box when the client pays for a friend.
Example 2, a school fees app: a parent pays from another parent's M-Pesa. Copy this file and CheckoutForm's checkPhone
(or move checkPhone to a lib file), keep onSend as the only link to the network.
Rahisisha specific: the M-Pesa wording and the Kenyan number rule. General: the open/send/refuse pattern.
Copy checklist: this file, paymentWait.js (describePayError), the phone rule. First test: type "123" and see the refusal
without any network call.

## WHEN SOMETHING GOES WRONG

Symptom: nothing happens when I tap Send. Cause: the number failed the check (a red line shows), or the button is still in
"Sending...". Symptom: it says "still active". Cause: that is the till protecting you; wait a minute or tap "I've paid,
check my payment". Symptom: the form stays open after success. Cause: onSend did not return { ok: true }.

## LINE BY LINE

```js
'use client';
```
Tells Next.js this file runs in the browser (it uses clicks and typing). Without it the build would complain about `useState` in a server file.

```js
import { checkPhone } from './CheckoutForm';
import { describePayError } from '../../lib/paymentWait';
```
`checkPhone` is the ONE phone rule of the checkout (cleans spaces, accepts 07.., 01.., 254..), so the shopper gets the same rule everywhere. `describePayError` is the one place that words the till's refusals.

```js
const [open, setOpen] = useState(startOpen);
const [number, setNumber] = useState('');
const [sending, setSending] = useState(false);
const [note, setNote] = useState(null);
```
Four things the form remembers: is the box open (it starts closed so the screen stays calm), what was typed, is a request on its way (blocks a double tap), and the sentence under the box.

```js
async function handleSubmit(event) {
  event.preventDefault();
  if (sending) return;
```
`preventDefault` stops the browser reloading the page when the form is submitted (a reload would lose the payment screen). `if (sending) return` ignores a second tap while the first is still going.

```js
  const checked = checkPhone(number);
  if (!checked.ok) { setNote({ kind: 'error', text: checked.message }); return; }
```
A typo is caught before any call is made. Real life: the cashier reads the number back before pressing the button.

```js
  setSending(true); setNote(null);
  const result = await onSend(checked.msisdn);
  setSending(false);
```
`onSend` is supplied by `PaymentStatus` (it calls `startPayment` with the cleaned number, like 254712345678). The form never calls the network itself; it only waits for `{ ok }` or `{ ok:false, error }`.

```js
  if (result && result.ok) { setOpen(false); setNumber(''); return; }
  setNote(describePayError(result && result.error));
```
Success: close and clear (the screen above now shows "waiting" for the new number). Refusal: keep the box open and show the kind sentence, so the shopper can wait, fix the number, or tap "check my payment".

```jsx
if (!open) { return (<button ...>Send to a different number</button>); }
```
Closed state: one calm outlined navy button, big enough for a thumb (h-12).

```jsx
<form onSubmit={handleSubmit} noValidate> ... <input type="tel" inputMode="tel" ...> ...
```
`type="tel"` and `inputMode="tel"` open the number pad on phones. `noValidate` lets our own rule (checkPhone) speak instead of the browser's pop-ups. `maxLength={20}` stops absurd input. `disabled={sending}` freezes the box during the call.

```jsx
{note && (<p role={note.kind === 'error' ? 'alert' : 'status'} ...>{note.text}</p>)}
```
The sentence: red for an error, navy for information. `role` makes screen readers read it out.

The orange "Send request" button uses the same style as the other main buttons of the screen; "Cancel" is a quiet link that closes the box.

## WHEN SOMETHING GOES WRONG, RECAP

Tapping Send does nothing: the number failed the check (a red line shows) or the button is on "Sending...". "Still active": the till protects you from paying twice, wait a minute or tap "I've paid, check my payment". Form stays open after success: onSend did not return { ok: true }.

## IF YOU ONLY READ THIS PART

- One form, used on the waiting screen and on the failed screen.
- It checks the number, asks the screen above to send, and shows the till's answer in kind words.
- It never decides a second prompt is allowed: the till does, and may answer "still active".
- Same order, same basket: only the phone that gets the prompt changes.
