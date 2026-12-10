# WaitingList.js

**FILE: apps/web/src/components/owner/payments/WaitingList.js** 

This guide is generated from the file's own header and the comment above every piece of code, so the two always agree. If you change the code, change its comments and re-read this guide.

## RELATED FILES

- [src/components/owner/payments/WaitingList.js](../../../../../src/components/owner/payments/WaitingList.js) : the code itself.
- [apps/web/docs/src/components/owner/payments/WaitingList.md](WaitingList.md) : its own guide
- [apps/web/src/lib/paymentsView.js](../../../../../src/lib/paymentsView.js) : waitingRowView (what a row says)
- [apps/web/src/lib/paymentReceipt.js](../../../../../src/lib/paymentReceipt.js) : receiptHref (the WhatsApp receipt shown right after a confirmation)
- [apps/web/src/components/owner/orders/MarkPaidBox.js](../../../../../src/components/owner/orders/MarkPaidBox.js) : the compact Mark as paid form used on every row
- [apps/web/src/hooks/useMarkPaid.js](../../../../../src/hooks/useMarkPaid.js) : the request behind it
- [apps/web/src/app/(authed)/payments/page.js](../../../../../src/app/%28authed%29/payments/page.js) : loads the rows (GET /v1/orders?view=waiting) and draws this list
- [apps/web/src/components/shared/EmptyState.js](../../../../../src/components/shared/EmptyState.js) : the empty message
- [apps/api/src/controllers/ownerPayment.controller.js](../../../../../../api/src/controllers/ownerPayment.controller.js) : POST /v1/orders/:id/mark-paid, the other end
- apps/web/tests/paymentsPage.test.mjs : checks the wiring (guide written alongside the delivery)

## WHY THIS FILE EXISTS

Money confirmation belongs on the money page. The owner sees every order waiting for payment in one list, checks their M-Pesa, and confirms each one with one tap.

## WHY IMPORTANT

This is where an order changes from "unpaid" to "paid" for shops that take payment by hand. A mistake here means an order is packed without being paid, or a paid order is left waiting.

## DANGER

1. Mark as paid is trust-based: the owner must see the money first. The words on the row say so. Never auto-confirm.
  2. After a confirmation the row must stay visible with its receipt button until the next page load, or the owner loses the chance to send the receipt.
  3. Each row has its own box ids (the compact MarkPaidBox puts the order id in them), or labels would point at the wrong input.

## WHAT IT SOLVES

Real life: Amina sees "ORD-AB12CD34, Amina, KES 1,220.00, customer says they paid", checks her M-Pesa SMS, types the code and taps Mark as paid. The row turns green
  with Send receipt on WhatsApp. She taps it, WhatsApp opens to the customer, she presses send.

## SYSTEM DESIGN PRINCIPLE

DRY (one Mark as paid form in two layouts), single source of truth (the API decides if the order is paid), idempotent confirm (a second tap returns 409 from the API, shown as an error).

## SYSTEM DESIGN

Architecture: client component with a thin shell around shared pieces. Layer: component.
  Flow: Owner browser -> payments/page.js (rows from the API) -> [WaitingList] -> MarkPaidBox -> useMarkPaid -> POST mark-paid -> markOrderPaid -> Postgres; then router.refresh() redraws the cards and the lists.
  In: rows (raw orders), the shop name. Out: a list. Must never: change money amounts, or mark a row paid without the API saying yes.
  Scale: the page loads up to 50 rows oldest first; 10,000 shops each see only their own rows (the API is shop-locked).

## RULES

1. Oldest waiting order first. 2. A row that says "customer says they paid" is only a hint. 3. After success: show Paid and the receipt button, then refresh the page data.
  4. No valid customer phone means no receipt button.

## WHY IT IS USED

It is the Waiting for payment tab on the Payments page. Without it the owner would have to open each order on the Orders page to confirm payment.

## PRACTICAL EXAMPLE

<WaitingList rows={ordersFromApi} shopName="Zawadi Fashions" />

## DECISIONS

Confirm on Payments, not on Orders: Orders is for packing and delivery, Payments is for money. The same MarkPaidBox is reused in a compact layout instead of writing a second form.
  The receipt after a fresh confirmation has no item list (the waiting row does not carry items); the full receipt with items is on the Paid orders tab.

## WHERE USED

apps/web/src/app/(authed)/payments/page.js when the view is waiting.

## TRADEOFFS

Gain: one place for money, a very short path from "customer says they paid" to a receipt. Cost: an owner standing at an order on the Orders page has one extra tap to confirm; the Orders panel links straight to this list.

## HOW TO USE

1. Load rows with serverGetPage(waitingPath()). 2. <WaitingList rows={res.data} shopName={shop.name} />.

## REUSE IN FUTURE PROJECTS

1. Salon app: "Deposits waiting" with a Confirm deposit button and a WhatsApp confirmation. 2. School fee tracker: "Fees reported paid" with a bursar Confirm button and a parent receipt.
  Copy this file and MarkPaidBox's compact layout; change the row words. Specific to Rahisisha: M-Pesa wording. General: confirm, then message.

## WHEN SOMETHING GOES WRONG

A row stays after Mark as paid -> the API refused (the red message under the box says why; common: it was already paid, 409). Every row's box shows the same text -> duplicate ids; check boxId uses the order id.
  No receipt button after confirming -> the customer has no valid phone on the order.

## EXPLAINED PIECE BY PIECE

Row: one order. It shows the name, order number, amount and the "customer says they paid" hint, and the compact Mark as paid. When the API says yes, it switches to a green Paid line with the receipt link and refreshes the page data.
  WaitingList: the empty state or the list of rows.

## LINE BY LINE

Each block below is the real code. The plain-words explanation is the comment that sits above it in the file.

```js
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import EmptyState from '../../shared/EmptyState';
import MarkPaidBox from '../orders/MarkPaidBox';
import { waitingRowView } from '../../../lib/paymentsView';
import { receiptHref } from '../../../lib/paymentReceipt';
```

Plain words: this block is explained by the comments written inside it (see the code above).

```js
function Row({ row, shopName }) {
  const router = useRouter();
  const v = waitingRowView(row);
  const [paid, setPaid] = useState(null);

  // Real life: after a confirmation the row becomes green with a receipt link, and the cards above are refreshed in the background.
  function handlePaid(saved) {
    setPaid(saved || {});
    router.refresh();
  }

  const href = paid
    ? receiptHref({ customerName: v.name, customerPhone: v.phone, orderRef: v.ref, amountCents: Number(row.total_cents), code: paid.code || '', paidAt: new Date().toISOString() }, shopName)
    : '';

  return (
    <li className="flex flex-wrap items-start justify-between gap-3 px-4 py-3">
      <div className="min-w-0">
        <p className="text-sm font-medium text-brand-navy">{v.name} · {v.amount}</p>
        <p className="text-xs text-gray-400">#{v.ref}</p>
        {!paid && (
          <p className="mt-1 text-xs text-gray-500">
            {v.saidPaid ? 'The customer says they paid. Check your M-Pesa first.' : 'Not confirmed yet. Mark as paid only after you see the money.'}
          </p>
        )}
      </div>
      {paid ? (
        <div className="text-right">
          <p role="status" className="text-sm font-semibold text-green-700">Paid. Confirmed by you.</p>
          {href && (
            <a href={href} target="_blank" rel="noopener noreferrer" className="mt-1 inline-block rounded-lg border border-gray-300 bg-white px-3 py-1.5 text-sm font-semibold text-brand-navy hover:bg-gray-50">
              Send receipt on WhatsApp
            </a>
          )}
        </div>
      ) : (
        <MarkPaidBox compact orderId={v.id} saidPaid={v.saidPaid} onPaid={handlePaid} />
      )}
    </li>
  );
}
```

Row: one waiting order. `paid` is null until the owner confirms, then holds what was saved ({} or { code }).

```js
export default function WaitingList({ rows, shopName }) {
  if (!rows || rows.length === 0) {
    return <EmptyState title="Nothing waiting for you." message="Orders that customers have been shown your payment details for will appear here until you confirm them." />;
  }
  return (
    <ul className="divide-y divide-gray-100 rounded-2xl border border-gray-100 bg-white">
      {rows.map((r) => <Row key={r.id} row={r} shopName={shopName} />)}
    </ul>
  );
}
```

Plain words: this block is explained by the comments written inside it (see the code above).

## WHEN SOMETHING GOES WRONG / WHEN A TEST FAILS

A row stays after Mark as paid -> the API refused (the red message under the box says why; common: it was already paid, 409). Every row's box shows the same text -> duplicate ids; check boxId uses the order id.
  No receipt button after confirming -> the customer has no valid phone on the order.

## If you only read this part

- **Why This File Exists:**   Money confirmation belongs on the money page. The owner sees every order waiting for payment in one list, checks their M-Pesa, and confirms each one with one tap.
- **What It Solves:**   Real life: Amina sees "ORD-AB12CD34, Amina, KES 1,220.00, customer says they paid", checks her M-Pesa SMS, types the code and taps Mark as paid. The row turns green   with Send receipt on WhatsApp. She taps it, WhatsApp opens to the customer, she presses send.
- **How To Use:**   1. Load rows with serverGetPage(waitingPath()). 2. <WaitingList rows={res.data} shopName={shop.name} />.

## Week 31 Day 4 fix: receipt link disappearing

Fix: the Paid line and Send receipt link vanished after Mark as paid, because router.refresh() makes the API stop sending that order and the row was unmounted with its state. The paid state now lives in WaitingList (a `done` list) and keepConfirmedRows puts confirmed orders back for the rest of the visit. Row only draws now. If the link disappears again, check that no useState sits inside Row and that keepConfirmedRows(rows, done) is still called.

## Week 31 Day 4 update (Reports and Payments search)

New prop `searching` shows "No waiting orders match." when a search finds nothing. One header line that named a test file that does not exist was corrected to buyingLayout.test.mjs.

**Line by line (new pieces only):**

- `searching` defaults to false.

**Real life:** Search for a name with no waiting order and read why the list is empty.

**When something goes wrong:** Wrong empty message -> the page did not pass searching.

**Nothing was removed:** every earlier section above is unchanged; only the lines named here were added or adjusted.
