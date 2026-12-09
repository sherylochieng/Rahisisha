# **OrderDetailPanel.js**

**FILE:** `apps/web/src/components/owner/orders/OrderDetailPanel.js`

## RELATED FILES

- [apps/web/src/components/owner/orders/OrderDetailPanel.js](../../../../../src/components/owner/orders/OrderDetailPanel.js) : the code itself
- [apps/web/src/hooks/useOrderDetail.js](../../../../../src/hooks/useOrderDetail.js) : loads the one order and ignores late answers
- [apps/web/src/lib/api.js](../../../../../src/lib/api.js) : api.markOrderOpened (clears the New tag)
- [apps/web/src/lib/deliveryMessage.js](../../../../../src/lib/deliveryMessage.js) : shortOrderRef, ownerContactLinks (Call button, delivery number)
- [apps/web/src/lib/format.js](../../../../../src/lib/format.js) : formatKes, formatNairobiTime
- [apps/web/src/components/owner/orders/OrderFeeForm.js](../../../../../src/components/owner/orders/OrderFeeForm.js) : the fee box shown inside the panel
- [apps/web/src/components/owner/orders/OrderMessageSteps.js](../../../../../src/components/owner/orders/OrderMessageSteps.js) : the WhatsApp steps shown inside the panel
- [apps/web/src/components/owner/orders/OrderStatusActions.js](../../../../../src/components/owner/orders/OrderStatusActions.js) : the status and cancel buttons shown inside the panel
- [apps/web/src/components/owner/orders/OwnerOrdersScreen.js](../../../../../src/components/owner/orders/OwnerOrdersScreen.js) : the parent: owns the selection and the list
- [apps/api/src/controllers/orderDelivery.controller.js](../../../../../../api/src/controllers/orderDelivery.controller.js) : GET /v1/orders/:id/detail, the answer shown here

## WHY THIS FILE EXISTS

it is the right-hand side of the Orders screen (a full screen on a phone): everything about ONE order in one place: items, fee, M-Pesa code, where to deliver, the WhatsApp steps, a Call button and the status buttons.

## WHY IMPORTANT

this is where the owner does the work. If the panel shows the wrong order, a message goes to the wrong customer.

## DANGER

- Send buttons and status buttons are drawn ONLY when the loaded order's id equals the selected id (see "matches").
- Opening an order tells the API once (markOrderOpened) so the New tag goes away; it is silent on failure.
- Every change is reported upward through onChanged so the list card and the overview numbers stay true.

## WHAT IT SOLVES

Real life: Amina taps "Wanjiru, KES 1,500, New". The panel opens, the New tag fades from the card, she types a KES 200 fee, taps Save fee, then taps Send beside the fee message.

## SYSTEM DESIGN PRINCIPLE

single source of truth for the open order (the hook), separation of concerns (each part is its own component), least surprise (nothing is sent without a tap).

## SYSTEM DESIGN

web component layer. Screen -> OrderDetailPanel({ orderId, number, shop, onBack, onChanged }) -> useOrderDetail -> API; children make their own changes through api.* and report back here. Never talks to the database.

## RULES

- One order at a time.
- Mark opened once per order id.
- After a fee save, a message tick or a status move: patch the panel first, then call onChanged with the fields the LIST needs.
- Items and money come from the API in cents; display with formatKes only.

## HOW TO USE

<OrderDetailPanel orderId={id} number={3} shop={{ name, payTo }} onBack={...} onChanged={(id, patch) => ...} />

## REUSE IN FUTURE PROJECTS

a salon booking app (one booking: services, deposit, reminders), a school fee tracker (one pupil: balances, receipts). Copy the shell, swap the sections.

## WHEN SOMETHING GOES WRONG

stuck on "Loading order" -> GET /orders/:id/detail in Network. The New tag stays -> PATCH /orders/:id/opened failed. Card in the list does not update -> onChanged was not given the list field names (snake_case).

## EXPLAINED PIECE BY PIECE (simple words, real life)

- PIECE 1  matches            the loaded order is the one chosen (never show Send for an old one).
- PIECE 2  mark opened        tell the API once that the owner has seen it.
- PIECE 3  change handlers    fee saved, tick saved, status moved: update the panel and the list.
- PIECE 4  the drawing        header, items, fee, delivery, messages, buttons.

## LINE BY LINE

Each block is the code, followed by what it does and why. Read it next to the file.

```js
'use client';
```

```js
import { useEffect, useRef } from 'react';
import { api } from '../../../lib/api';
import { useOrderDetail } from '../../../hooks/useOrderDetail';
import { formatKes, formatNairobiTime } from '../../../lib/format';
import { shortOrderRef, ownerContactLinks } from '../../../lib/deliveryMessage';
import { statusTag } from '../../../lib/ownerOrdersView';
import OrderFeeForm from './OrderFeeForm';
import OrderMessageSteps from './OrderMessageSteps';
import OrderStatusActions from './OrderStatusActions';
```

```js
const FEE_STATUSES = ['paid', 'packed', 'sent'];
```
**What it does, in plain words:** Fee box only makes sense while the order is alive and paid.

```js
export default function OrderDetailPanel({ orderId, number, shop, onBack, onChanged }) {
  const { order, loading, error, reload, patch } = useOrderDetail(orderId);
  const openedFor = useRef('');
```

```js
  const matches = Boolean(order && order.orderId === orderId);
```
**What it does, in plain words:** PIECE 1: only trust an order that is the chosen one.

```js
  useEffect(() => {
    if (!matches || order.openedAt || openedFor.current === orderId) return;
    openedFor.current = orderId;
    api
      .markOrderOpened(orderId)
      .then(() => {
        const now = new Date().toISOString();
        patch({ openedAt: now });
        onChanged(orderId, { opened_at: now }, { opened: true });
      })
      .catch(() => {});
  }, [matches, order, orderId, patch, onChanged]);
```
**What it does, in plain words:** PIECE 2: once per order, when it is on screen and not yet opened.

```js
  function feeSaved(cents) {
    patch({ deliveryFeeCents: cents });
    onChanged(orderId, { delivery_fee_cents: cents });
  }
  function tickSaved(list) {
    patch({ messagesSent: list });
    onChanged(orderId, { messages_sent: list });
  }
  function moved(row) {
    // row = the updated order from PATCH /orders/:id. Reload for the full truth (courier, opened_at).
    const status = row && row.status;
    if (status) {
      patch({ status });
      onChanged(orderId, { status }, { moved: true });
    }
    reload();
  }
```
**What it does, in plain words:** PIECE 3: the list uses snake_case row fields; the panel uses camelCase detail fields.
- row = the updated order from PATCH /orders/:id. Reload for the full truth (courier, opened_at).

```js
  const back = (
    <button type="button" onClick={onBack} className="mb-3 inline-flex items-center gap-1 text-sm font-medium text-brand-orange hover:underline lg:hidden">
      <i className="ti ti-arrow-left" aria-hidden="true" /> All orders
    </button>
  );
```

```js
  if (loading || (!matches && !error)) {
    return <div>{back}<p className="text-sm text-gray-500">Loading order…</p></div>;
  }
  if (error) {
    return (
      <div>
        {back}
        <p role="alert" className="text-sm text-red-600">{error}</p>
        <button type="button" onClick={reload} className="mt-2 h-10 rounded-lg border border-gray-300 px-4 text-sm font-medium text-brand-navy">Try again</button>
      </div>
    );
  }
```

```js
  const links = ownerContactLinks(order);
  const tag = statusTag(order.status);
  const customer = order.customer || {};
```

```js
  return (
    <div className="space-y-4">
      {back}
      <header className="flex items-start gap-3">
        {number ? <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-brand-navy text-xs font-bold text-white">{number}</span> : null}
        <div className="min-w-0 flex-1">
          <h2 className="font-display text-xl font-bold text-brand-navy">Order {shortOrderRef(order.orderId)}</h2>
          <p className="text-sm text-gray-600">
            {customer.name || 'Customer'}
            <span className="mx-1.5 text-gray-300">|</span>
            {formatKes(order.totalCents)}
            <span className="mx-1.5 text-gray-300">|</span>
            {formatNairobiTime(order.createdAt)}
          </p>
        </div>
        <span className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-medium ${tag.classes}`}>{tag.label}</span>
      </header>
```
**What it does, in plain words:** PIECE 4

```js
      <section className="rounded-2xl border border-gray-200 bg-white p-4">
        <h3 className="text-sm font-semibold text-brand-navy">Items</h3>
        <ul className="mt-2 divide-y divide-gray-100">
          {(order.items || []).map((line, i) => (
            <li key={`${line.name}-${i}`} className="flex items-center justify-between gap-3 py-2 text-sm">
              <span className="min-w-0 break-words text-brand-navy">{line.quantity} × {line.name}{line.variantLabel ? ` (${line.variantLabel})` : ''}</span>
              <span className="font-semibold text-brand-orange">{formatKes(line.unitPriceCents * line.quantity)}</span>
            </li>
          ))}
        </ul>
        {order.deliveryFeeCents != null && (
          <p className="mt-1 flex justify-between border-t border-gray-100 pt-2 text-sm text-gray-600"><span>Delivery fee</span><span>{formatKes(order.deliveryFeeCents)}</span></p>
        )}
        {order.mpesaReceipt && <p className="mt-2 text-xs text-gray-500">M-Pesa code: <span className="font-mono">{order.mpesaReceipt}</span></p>}
      </section>
```

```js
      <section className="rounded-2xl border border-gray-200 bg-white p-4 text-sm">
        <h3 className="font-semibold text-brand-navy">Deliver to</h3>
        <p className="mt-1 break-words text-gray-700">{order.deliveryNote || 'The customer has not shared where to deliver yet.'}</p>
        {links.pretty && <p className="mt-1 text-gray-700">Number: {links.pretty}</p>}
        {(order.courierName || order.courierRef) && (
          <p className="mt-1 text-gray-700">Courier: {[order.courierName, order.courierRef].filter(Boolean).join(' · ')}</p>
        )}
        {links.call && (
          <a href={links.call} className="mt-2 inline-flex h-9 items-center gap-1 rounded-lg border border-gray-300 px-3 text-sm font-medium text-brand-navy hover:bg-gray-50">
            <i className="ti ti-phone" aria-hidden="true" /> Call
          </a>
        )}
      </section>
```

```js
      {FEE_STATUSES.includes(order.status) && (
        <section className="rounded-2xl border border-gray-200 bg-white p-4">
          <OrderFeeForm key={order.orderId} order={order} onSaved={feeSaved} />
        </section>
      )}
```

```js
      <section className="rounded-2xl border border-gray-200 bg-white p-4">
        <OrderMessageSteps order={order} shop={shop} onSent={tickSaved} />
      </section>
```

```js
      <OrderStatusActions order={order} onMoved={moved} />
    </div>
  );
}
```

## If you only read this part

- **What it is:** it is the right-hand side of the Orders screen (a full screen on a phone): everything about ONE order in one place: items, fee, M-Pesa code, where to deliver, the WhatsApp steps, a Call button and the status buttons.
- **Real life:** Real life: Amina taps "Wanjiru, KES 1,500, New". The panel opens, the New tag fades from the card, she types a KES 200 fee, taps Save fee, then taps Send beside the fee message.
- **Use it like this:** <OrderDetailPanel orderId={id} number={3} shop={{ name, payTo }} onBack={...} onChanged={(id, patch) => ...} />
- **If it breaks:** stuck on "Loading order" -> GET /orders/:id/detail in Network. The New tag stays -> PATCH /orders/:id/opened failed. Card in the list does not update -> onChanged was not given the list field names (snake_case).

---

*Written by AI at Sheryl's request, Week 30 Day 4 (owner Orders screen).*

## Week 31 Day 3 additions (How customers buy)

Shows `MarkPaidBox` when `showMarkPaid(order)` (unpaid order that was shown Pay to), and a small box of payment facts (Paid by, Confirmed by you / M-Pesa) from `paymentFacts(order)`. The detail now carries `order.payment`, added in apps/api/src/controllers/orderDelivery.controller.js.

## Week 31 Day 4 update

The Mark as paid form is replaced by a read-only WaitingPaymentNote linking to Payments. Orders packs and delivers; confirming money lives on Payments.
