# CancelPaymentButton.js

**FILE: apps/web/src/components/shop/CancelPaymentButton.js** 

This guide is generated from the file's own header and the comment above every piece of code, so the two always agree. If you change the code, change its comments and re-read this guide.

---

## RELATED FILES

- [src/components/shop/CancelPaymentButton.js](../../../../src/components/shop/CancelPaymentButton.js) : the code itself.
- [apps/web/docs/src/components/shop/CancelPaymentButton.md](CancelPaymentButton.md) : the guide for this file
- [apps/web/src/components/shop/PaymentStatus.js](../../../../src/components/shop/PaymentStatus.js) : shows it on the waiting screen and the failed screen
- [apps/web/src/components/shop/CheckoutFlow.js](../../../../src/components/shop/CheckoutFlow.js) : onChangeDetails: forgets the slip and shows the form
- [apps/web/src/components/shop/ChangeNumberForm.js](../../../../src/components/shop/ChangeNumberForm.js) : the "different number" box that sits beside it
- [apps/web/tests/cancelPaymentWiring.test.mjs](../../../../tests/cancelPaymentWiring.test.mjs) : checks both screens use this one button

---

## WHY THIS FILE EXISTS

The waiting screen had "I've paid, check my payment" and "use a different number", but no clear way out. The failed screen had only a small underlined link. A customer who tapped Pay by mistake, or whose phone never got the request, had no obvious Cancel. This file is that button, written once and used on both screens.
  Real life: at the demo you tap Pay, the request is slow, and you want to show the customer can simply cancel and return to the form.

---

## WHY IMPORTANT

A payment screen with no clear exit makes people close the tab, and a closed tab can leave a payment half finished. A clear Cancel keeps them in control.

---

## DANGER

On the waiting screen the M-Pesa request may still be on her phone. If the button went back to the form with no warning, she could pay a moment later and be charged for an order she thinks she cancelled. That is why the waiting screen asks first. If someone removes the confirm step, that risk returns.

---

## WHAT IT SOLVES

Real life: a shopper entered the wrong number and the request goes to a stranger's phone. She taps Cancel and go back, confirms, fixes the number on the form and pays again.

---

## SYSTEM DESIGN PRINCIPLE

Single source of truth, separation of concerns, DRY (one place for each job).

---

## SYSTEM DESIGN

Layer: component (client).

  Flow: Customer -> PaymentStatus (WaitingView or FailedView) -> [CancelPaymentButton] -> onChangeDetails -> CheckoutFlow forgets the slip -> the form.

  Layer: component (client, one small piece of state).

  It takes in: onCancel, confirm, label. It gives out: a button, or the "are you sure?" box.
  It must never call the API, cancel anything on the server, or touch storage.
  It must never fetch private data or change anything.

---

## RULES

1. Waiting screen: confirm is true, so it asks before leaving. Failed screen: confirm is false, one tap.

  2. "Keep waiting" is the first choice in the question.

  3. It never calls the server: it only goes back to the form, as "use another number" already did.

  4. The looks are calm outlines so the orange check button stays the main button.

  5. The words are written here once.

---

## WHY IT IS USED

Used by components/shop/PaymentStatus.js (WaitingView and FailedView).

---

## PRACTICAL EXAMPLE

<CancelPaymentButton onCancel={onChangeDetails} confirm />  // waiting screen
  <CancelPaymentButton onCancel={onChangeDetails} />  // failed screen

---

## DECISIONS

Confirm on waiting but not on failed: only the waiting screen has a live request. A server-side cancel (telling M-Pesa to stop the request) versus going back to the form: M-Pesa has no reliable cancel for a request already on the phone, so the honest and safe choice is to go back and say what may still happen. One shared component versus two buttons: DRY, the same words and look on both screens.

---

## WHERE USED

components/shop/PaymentStatus.js (WaitingView and FailedView).

---

## TRADEOFFS

Gain: a clear exit, one place for the wording. Cost: one extra tap on the waiting screen. Change when: you add a server-side cancel, then call it from onCancel.

---

## HOW TO USE

1. import CancelPaymentButton from './CancelPaymentButton';

  2. Give it the function that returns to the start: <CancelPaymentButton onCancel={goBack} confirm />

  3. Use confirm only while something may still be in progress.
  Copyable example for a booking app: <CancelPaymentButton onCancel={backToCalendar} confirm label="Cancel booking" />

---

## REUSE IN FUTURE PROJECTS

1. Salon booking app: a Cancel on the deposit-waiting screen with the confirm box ('your deposit may still go through').

  2. School fee tracker: a Cancel on the fee payment screen; confirm true while the M-Pesa prompt may still be open.

  Copy checklist: copy this file, change the words, no packages; first test: node --test tests/cancelPaymentWiring.test.mjs. Rahisisha-specific: the wording and brand colours. General: the structure.

---

## WHEN SOMETHING GOES WRONG

Symptom: the button does nothing. Cause: onCancel was not passed. Fix: pass the function that returns to the form.

  Symptom: it asks 'are you sure?' on the failed screen. Cause: confirm was set there. Fix: remove confirm.

  Symptom: she cancelled but the order still shows as paid later. Cause: the M-Pesa request was already paid. Fix: expected, and the confirm text says so; the order appears under My orders.

---

## EXPLAINED PIECE BY PIECE

asking is the only state. Without confirm, one button calls onCancel. With confirm, the first tap opens the question, Keep waiting closes it, and Yes, go back calls onCancel.

'use client';

---

## LINE BY LINE

Each block below is the real code. The plain-words explanation is the comment that sits above it in the file.

```js
import { useState } from 'react';
```

Plain words: this block is explained by the comments written inside it (see the code above).

```js
export default function CancelPaymentButton({ onCancel, confirm = false, label = 'Cancel and go back' }) {
  // asking = the "are you sure?" box is open. It is only ever used when confirm is true.
  const [asking, setAsking] = useState(false);

  // The look of the main button of this component: a calm outlined button, so it never competes with the orange "check my payment" button.
  const outline = 'h-12 w-full rounded-lg border border-gray-300 bg-white text-base font-semibold text-gray-700 transition hover:bg-gray-50 active:scale-95';

  // One tap is enough when nothing can still be charged (the failed screen).
  if (!confirm) {
    return (
      <button type="button" onClick={onCancel} className={outline}>
        {label}
      </button>
    );
  }

  // First tap on the waiting screen: just open the question.
  if (!asking) {
    return (
      <button type="button" onClick={() => setAsking(true)} className={outline}>
        {label}
      </button>
    );
  }

  // The question. role="alertdialog" tells a screen reader that it needs an answer. "Keep waiting" is the first and safest choice.
  return (
    <div role="alertdialog" aria-label="Leave this payment?" className="rounded-lg border border-orange-200 bg-orange-50 p-4 text-left">
      <p className="text-sm font-semibold text-brand-navy">Go back to the form?</p>
      <p className="mt-1 text-sm text-gray-700">
        If you already entered your M-Pesa PIN, the money may still be taken. You can see this order under My orders.
      </p>
      <div className="mt-3 flex flex-col gap-2 sm:flex-row">
        <button
          type="button"
          onClick={() => setAsking(false)}
          className="h-12 flex-1 rounded-lg bg-brand-navy text-base font-bold text-white transition hover:opacity-90 active:scale-95"
        >
          Keep waiting
        </button>
        <button type="button" onClick={onCancel} className="h-12 flex-1 rounded-lg border border-gray-300 bg-white text-base font-semibold text-gray-700 transition hover:bg-gray-50 active:scale-95">
          Yes, go back
        </button>
      </div>
    </div>
  );
}
```

CancelPaymentButton = one "Cancel and go back" button for the M-Pesa payment screens.   onCancel = what to do when the customer really wants out (the checkout sends her back to the form).   confirm  = true on the WAITING screen: the first tap asks "are you sure?" because the M-Pesa request may still be alive on her phone.              false on the FAILED screen: nothing can be charged any more, so one tap is enough.   label    = the words on the button. Real life: Njeri tapped Pay by mistake. On the waiting screen she taps Cancel and go back, reads one line, taps Yes, and is back on the form.

---

## WHEN SOMETHING GOES WRONG / WHEN A TEST FAILS

Symptom: the button does nothing. Cause: onCancel was not passed. Fix: pass the function that returns to the form.

  Symptom: it asks 'are you sure?' on the failed screen. Cause: confirm was set there. Fix: remove confirm.

  Symptom: she cancelled but the order still shows as paid later. Cause: the M-Pesa request was already paid. Fix: expected, and the confirm text says so; the order appears under My orders.

---

## If you only read this part

- **Why This File Exists:**   The waiting screen had "I've paid, check my payment" and "use a different number", but no clear way out. The failed screen had only a small underlined link. A customer who tapped Pay by mistake, or whose phone never got the request, had no obvious Cancel. This file is that button, written once and used on both screens.   Real life: at the demo you tap Pay, the request is slow, and you want to show the customer can simply cancel and return to the form.
- **What It Solves:**   Real life: a shopper entered the wrong number and the request goes to a stranger's phone. She taps Cancel and go back, confirms, fixes the number on the form and pays again.
- **How To Use:**   1. import CancelPaymentButton from './CancelPaymentButton';   2. Give it the function that returns to the start: <CancelPaymentButton onCancel={goBack} confirm />   3. Use confirm only while something may still be in progress.   Copyable example for a booking app: <CancelPaymentButton onCancel={backToCalendar} confirm label="Cancel booking" />
