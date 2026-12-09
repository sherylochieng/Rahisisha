# ManualPayView.js

**FILE: apps/web/src/components/shop/ManualPayView.js** 

This guide is generated from the file's own header and the comment above every piece of code, so the two always agree. If you change the code, change its comments and re-read this guide.

## RELATED FILES

- [src/components/shop/ManualPayView.js](../../../../src/components/shop/ManualPayView.js) : the code itself.
- [apps/web/docs/src/components/shop/ManualPayView.md](ManualPayView.md) : the guide for this file.
- [apps/web/src/hooks/useManualPay.js](../../../../src/hooks/useManualPay.js) : loads the card, says "I have paid", watches for confirmation.
- [apps/web/src/lib/manualPay.js](../../../../src/lib/manualPay.js) : payCardView, paidWhatsappHref (all the words).
- [apps/web/src/components/shop/CheckoutFlow.js](../../../../src/components/shop/CheckoutFlow.js) : the only caller; it swaps to the normal receipt when onPaid fires.
- [apps/web/src/components/shop/CheckoutForm.js](../../../../src/components/shop/CheckoutForm.js) : creates the order that leads here.
- [apps/web/tests/shopperLayout.test.mjs](../../../../tests/shopperLayout.test.mjs) : checks the card, the navy button and the WhatsApp link.

## WHY THIS FILE EXISTS

shops without automatic M-Pesa ask the customer to pay a till, paybill or number. This screen shows where, how much, and what to do next.

## WHY IMPORTANT

it is the most nervous minute for a customer. A clear card, one navy button and an honest wait message keep trust.

## DANGER

the card values come from the API only. The WhatsApp link appears only when the shop shares a WhatsApp number (its Ask on WhatsApp switch is on).

## WHAT IT SOLVES

Amina sees Pay to / Till 5123456 / Zawadi / KES 1,500 / ORD-AB12CD34, pays, taps I have paid, and waits calmly.

## SYSTEM DESIGN PRINCIPLE

thin component; rules in manualPay.js; state in the hook.

## SYSTEM DESIGN

layer = component (client). Flow: CheckoutFlow -> [ManualPayView] -> useManualPay -> API.

## RULES

1) one navy "I have paid" button. 2) after it, a calm "the shop will confirm" message. 3) optional WhatsApp button with the order and amount typed in.

## HOW TO USE

<ManualPayView slug={slug} orderId={id} whatsappNumber={buying.whatsappNumber} onPaid={...} onNotPayable={...} />

## REUSE IN FUTURE PROJECTS

school fees or farm sales that confirm by hand: change the words in manualPay.js.

## WHEN SOMETHING GOES WRONG

spinner forever -> startPayment is not answering; the error text appears after the request ends.

## LINE BY LINE

Each block below is the real code. The plain-words explanation is the comment that sits above it in the file.

```js
import { useManualPay } from '../../hooks/useManualPay';
import { payCardView, paidWhatsappHref } from '../../lib/manualPay';
```

Plain words: this block is explained by the comments written inside it (see the code above).

```js
export default function ManualPayView({ slug, orderId, whatsappNumber, onPaid, onNotPayable }) {
  const m = useManualPay({ slug, orderId, onPaid, onNotPayable });

  if (m.loading) {
    return (
      <div className="flex justify-center py-16" role="status" aria-label="Loading">
        <div aria-hidden="true" className="h-10 w-10 animate-spin rounded-full border-4 border-gray-200 border-t-brand-navy" />
      </div>
    );
  }
  if (!m.card) {
    return <p role="alert" className="rounded-lg bg-red-50 p-4 text-sm text-red-700">{m.error || 'Could not load how to pay. Please try again.'}</p>;
  }

  const view = payCardView(m.card);
  const wa = paidWhatsappHref(whatsappNumber, m.card);

  return (
    <div className="space-y-4">
      <div className="rounded-2xl border border-gray-200 bg-white p-5">
        <p className="font-display text-lg font-bold text-brand-navy">{view.title}</p>
        <dl className="mt-3 space-y-2 text-sm">
          {view.rows.map((r) => (
            <div key={r.label} className="flex justify-between gap-3">
              <dt className="text-gray-500">{r.label}</dt>
              <dd className="break-all text-right font-semibold text-brand-navy">{r.value}</dd>
            </div>
          ))}
        </dl>
        <p className="mt-4 text-xs text-gray-600">{view.note}</p>
      </div>

      {m.saidPaid ? (
        <p role="status" className="rounded-lg bg-green-50 p-4 text-sm font-semibold text-green-800">
          Thank you. The shop will check its M-Pesa and confirm your order. This page updates by itself.
        </p>
      ) : (
        <button
          type="button"
          onClick={m.sayPaid}
          disabled={m.saying}
          aria-busy={m.saying}
          className="h-12 w-full rounded-lg bg-brand-navy px-4 text-base font-semibold text-white hover:opacity-90 active:scale-95 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {m.saying ? 'Please wait...' : 'I have paid'}
        </button>
      )}

      {m.error && <p role="alert" className="text-sm text-red-700">{m.error}</p>}

      {wa && (
        <a
          href={wa}
          target="_blank"
          rel="noopener noreferrer"
          className="flex h-12 w-full items-center justify-center rounded-lg border-2 border-brand-navy bg-white px-4 text-base font-semibold text-brand-navy hover:bg-gray-50"
        >
          Send my M-Pesa message on WhatsApp
        </a>
      )}
    </div>
  );
}
```

Plain words: this block is explained by the comments written inside it (see the code above).

## WHEN SOMETHING GOES WRONG / WHEN A TEST FAILS

spinner forever -> startPayment is not answering; the error text appears after the request ends.

## If you only read this part

- **Why This File Exists:** shops without automatic M-Pesa ask the customer to pay a till, paybill or number. This screen shows where, how much, and what to do next.
- **What It Solves:** Amina sees Pay to / Till 5123456 / Zawadi / KES 1,500 / ORD-AB12CD34, pays, taps I have paid, and waits calmly.
- **How To Use:** <ManualPayView slug={slug} orderId={id} whatsappNumber={buying.whatsappNumber} onPaid={...} onNotPayable={...} />
