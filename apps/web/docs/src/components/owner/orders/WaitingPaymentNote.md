# WaitingPaymentNote.js

**FILE: apps/web/src/components/owner/orders/WaitingPaymentNote.js** 

This guide is generated from the file's own header and the comment above every piece of code, so the two always agree. If you change the code, change its comments and re-read this guide.

## RELATED FILES

- [src/components/owner/orders/WaitingPaymentNote.js](../../../../../src/components/owner/orders/WaitingPaymentNote.js) : the code itself.
- [apps/web/docs/src/components/owner/orders/WaitingPaymentNote.md](WaitingPaymentNote.md) : its own guide
- [apps/web/src/components/owner/orders/OrderDetailPanel.js](../../../../../src/components/owner/orders/OrderDetailPanel.js) : draws this when showMarkPaid(order) is true
- [apps/web/src/components/owner/orders/MarkPaidBox.js](../../../../../src/components/owner/orders/MarkPaidBox.js) : the form that used to sit here; it now lives on the Payments page (compact layout)
- [apps/web/src/components/owner/payments/WaitingList.js](../../../../../src/components/owner/payments/WaitingList.js) : where the owner confirms the payment
- [apps/web/src/lib/paymentsView.js](../../../../../src/lib/paymentsView.js) : paymentsHref, the address of the Waiting for payment tab
- [apps/web/src/lib/markPaid.js](../../../../../src/lib/markPaid.js) : showMarkPaid and paymentFacts (when to show this, and the "customer says they paid" flag)
- [apps/web/tests/buyingLayout.test.mjs](../../../../../tests/buyingLayout.test.mjs) : checks the panel uses this note

## WHY THIS FILE EXISTS

Orders is for packing and delivery; Payments is for money. An order that is still waiting for payment needs a plain line in the order panel that says so and
  takes the owner to the place where payments are confirmed.

## WHY IMPORTANT

If the panel showed nothing, an owner could pack an unpaid order. This note keeps the unpaid state visible without making Orders do two jobs.

## DANGER

1. It must not offer a way to confirm the payment itself (the one confirm form lives on Payments, so there is one place to check and one place to fix).
  2. The link must open the Waiting for payment tab, not the paid list.

## WHAT IT SOLVES

Real life: Amina opens an order from Wanjiru. The panel says "Waiting for payment. The customer says they paid." with an "Open Payments" link. She taps it and confirms there.

## SYSTEM DESIGN PRINCIPLE

Separation of concerns (Orders packs, Payments confirms money), DRY (one confirm form).

## SYSTEM DESIGN

Architecture: presentational component. Layer: component.
  Flow: Owner browser -> Orders page -> OrderDetailPanel -> [WaitingPaymentNote] -> link -> /payments?view=waiting.
  In: saidPaid (true or false). Out: a small amber box. Must never: save anything or call the API.

## RULES

1. Amber box like the old Mark as paid card, so owners recognise it. 2. One link, to the waiting tab. 3. Words are plain and short.

## WHY IT IS USED

It replaces the Mark as paid form inside the order panel.

## PRACTICAL EXAMPLE

{showMarkPaid(order) && <WaitingPaymentNote saidPaid={facts.saidPaid} />}

## DECISIONS

Link out instead of embedding the form: one confirm place keeps the records tidy. The tradeoff is one extra tap from the order panel.

## WHERE USED

apps/web/src/components/owner/orders/OrderDetailPanel.js.

## TRADEOFFS

Gain: Orders and Payments each have one job. Cost: one extra tap when confirming from an order. Change if owners ask to confirm from the order panel again: the compact MarkPaidBox is ready to put back.

## HOW TO USE

<WaitingPaymentNote saidPaid={true} />

## REUSE IN FUTURE PROJECTS

1. Salon app: a booking panel that says "Deposit not confirmed" with a link to Payments. 2. School fee app: a student panel saying "Fee reported, not confirmed" with a link to the bursar's list.

## WHEN SOMETHING GOES WRONG

The note shows on a paid order -> showMarkPaid returned true wrongly; check the order's status and awaitingSince. The link opens the wrong tab -> check paymentsHref({ view: 'waiting' }).

## EXPLAINED PIECE BY PIECE

One amber box: a title, an optional "customer says they paid" line, one short instruction and the link.

## LINE BY LINE

Each block below is the real code. The plain-words explanation is the comment that sits above it in the file.

```js
import Link from 'next/link';
import { paymentsHref } from '../../../lib/paymentsView';
```

Plain words: this block is explained by the comments written inside it (see the code above).

```js
export default function WaitingPaymentNote({ saidPaid = false }) {
  return (
    <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4">
      <p className="text-sm font-bold text-brand-navy">Waiting for payment</p>
      {saidPaid && <p className="mt-1 text-sm font-semibold text-amber-800">The customer says they paid. Check your M-Pesa.</p>}
      <p className="mt-1 text-xs text-gray-600">Confirm the payment on the Payments page once you see the money.</p>
      <Link href={paymentsHref({ view: 'waiting' })} className="mt-3 inline-block rounded-lg bg-brand-orange px-3 py-1.5 text-sm font-semibold text-white hover:opacity-90">
        Open Payments
      </Link>
    </div>
  );
}
```

Plain words: this block is explained by the comments written inside it (see the code above).

## WHEN SOMETHING GOES WRONG / WHEN A TEST FAILS

The note shows on a paid order -> showMarkPaid returned true wrongly; check the order's status and awaitingSince. The link opens the wrong tab -> check paymentsHref({ view: 'waiting' }).

## If you only read this part

- **Why This File Exists:**   Orders is for packing and delivery; Payments is for money. An order that is still waiting for payment needs a plain line in the order panel that says so and   takes the owner to the place where payments are confirmed.
- **What It Solves:**   Real life: Amina opens an order from Wanjiru. The panel says "Waiting for payment. The customer says they paid." with an "Open Payments" link. She taps it and confirms there.
- **How To Use:**   <WaitingPaymentNote saidPaid={true} />
