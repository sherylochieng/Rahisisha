# MarkPaidBox.js

**FILE: apps/web/src/components/owner/orders/MarkPaidBox.js** 

This guide is generated from the file's own header and the comment above every piece of code, so the two always agree. If you change the code, change its comments and re-read this guide.

## RELATED FILES

- [src/components/owner/orders/MarkPaidBox.js](../../../../../src/components/owner/orders/MarkPaidBox.js) : the code itself.
- [apps/web/docs/src/components/owner/orders/MarkPaidBox.md](MarkPaidBox.md) : the guide for this file.
- [apps/web/src/hooks/useMarkPaid.js](../../../../../src/hooks/useMarkPaid.js) : state and request.
- [apps/web/src/lib/markPaid.js](../../../../../src/lib/markPaid.js) : paymentFacts (the "Customer says they paid" flag).
- [apps/web/src/components/owner/orders/OrderDetailPanel.js](../../../../../src/components/owner/orders/OrderDetailPanel.js) : draws this box when showMarkPaid() is true.
- [apps/web/src/components/shared/FormError.js](../../../../../src/components/shared/FormError.js) : the red message.
- [apps/web/tests/buyingLayout.test.mjs](../../../../../tests/buyingLayout.test.mjs) : checks the box is wired.

## WHY THIS FILE EXISTS

the owner sees the money in her M-Pesa and confirms the order here, with an optional code.

## WHY IMPORTANT

it is the only way an order paid to a till or number becomes Paid.

## DANGER

only press it after you really see the money. The order will then say "Confirmed by you".

## WHAT IT SOLVES

Zawadi checks her phone, sees KES 1,500, pastes the code, taps the button.

## SYSTEM DESIGN PRINCIPLE

thin component, one job, labelled input with its error attached.

## SYSTEM DESIGN

layer = component. Flow: OrderDetailPanel -> [MarkPaidBox] -> useMarkPaid -> API.

## RULES

1) code optional. 2) one orange button. 3) warn that this is the owner's word.

## HOW TO USE

<MarkPaidBox orderId={order.orderId} saidPaid={facts.saidPaid} onPaid={moved} />

## REUSE IN FUTURE PROJECTS

1) School fees: "Mark fee as received". 2) Farm marketplace: "Mark transfer received".

## WHEN SOMETHING GOES WRONG

button does nothing -> a red message is showing under the box.

## LINE BY LINE

Each block below is the real code. The plain-words explanation is the comment that sits above it in the file.

```js
import { useMarkPaid } from '../../../hooks/useMarkPaid';
import { THEME } from '../../../lib/theme';
import FormError from '../../shared/FormError';
```

Plain words: this block is explained by the comments written inside it (see the code above).

```js
export default function MarkPaidBox({ orderId, saidPaid, onPaid }) {
  const m = useMarkPaid(orderId, onPaid);
  return (
    <form onSubmit={m.submit} noValidate className="rounded-2xl border border-amber-200 bg-amber-50 p-4">
      <p className="text-sm font-bold text-brand-navy">Waiting for payment</p>
      {saidPaid && <p className="mt-1 text-sm font-semibold text-amber-800">The customer says they paid. Check your M-Pesa.</p>}
      <p className="mt-1 text-xs text-gray-600">Press the button only after you see the money. The order will then say Confirmed by you.</p>
      <label htmlFor="mark-code" className={`mt-3 block ${THEME.fieldLabel}`}>M-Pesa code (optional)</label>
      <input
        id="mark-code"
        autoComplete="off"
        autoCapitalize="characters"
        maxLength={16}
        placeholder="QWE12ABCD3"
        value={m.code}
        onChange={(e) => m.setCode(e.target.value)}
        aria-invalid={m.problem ? 'true' : 'false'}
        aria-describedby={m.problem ? 'mark-code-error' : undefined}
        className={`mt-1 w-full ${THEME.field}`}
      />
      <FormError id="mark-code-error" message={m.problem} className="mt-2" />
      <FormError message={m.error} className="mt-2" />
      <button
        type="submit"
        disabled={m.loading}
        aria-busy={m.loading}
        className="mt-3 rounded-lg bg-brand-orange px-4 py-2 text-sm font-semibold text-white hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60"
      >
        {m.loading ? 'Saving...' : 'Mark as paid'}
      </button>
    </form>
  );
}
```

Plain words: this block is explained by the comments written inside it (see the code above).

## WHEN SOMETHING GOES WRONG / WHEN A TEST FAILS

button does nothing -> a red message is showing under the box.

## If you only read this part

- **Why This File Exists:** the owner sees the money in her M-Pesa and confirms the order here, with an optional code.
- **What It Solves:** Zawadi checks her phone, sees KES 1,500, pastes the code, taps the button.
- **How To Use:** <MarkPaidBox orderId={order.orderId} saidPaid={facts.saidPaid} onPaid={moved} />

## Week 31 Day 4 update

New `compact` prop: the same form drawn inline inside a Waiting row on Payments, with a unique box id per order. One form, two layouts, no copy.
