# **page.js**

**FILE:** `apps/web/src/app/(authed)/orders/[id]/page.js`

## RELATED FILES

- [src/app/(authed)/orders/[id]/page.js](../../../../../../src/app/%28authed%29/orders/[id]/page.js) : the code itself
- [src/components/owner/OrderActions.js](../../../../../../src/components/owner/OrderActions.js) : controls
- [src/app/(authed)/orders/page.js](../../../../../../src/app/%28authed%29/orders/page.js) : list that links here
- [src/lib/serverApi.js](../../../../../../src/lib/serverApi.js) : serverGetOptional

## IF YOU ONLY READ THIS PART

Server page at /orders/<id>: reads the owner detail from the API (null becomes not-found), shows items and delivery details, then hands over to OrderActions.

## THE HEADER, EXPLAINED

Everything below is the header comment of the file, in the same words, so this guide can be used alone.

FILE: apps/web/src/app/(authed)/orders/[id]/page.js   (Delivery tracker: the owner's single order screen)


### RELATED FILES

  apps/web/docs/src/app/(authed)/orders/[id]/page.md  (its guide, line by line)
  apps/web/src/app/(authed)/orders/page.js  (the list: every row links here)
  apps/web/src/components/owner/OrderActions.js  (the controls: contact, fee, status buttons)
  apps/web/src/lib/serverApi.js  (serverGetOptional: null on 404/400, so a wrong id is a friendly not-found)
  apps/web/src/lib/deliveryMessage.js  (shortOrderRef: the six-letter code shown at the top)
  apps/api/src/controllers/orderDelivery.controller.js  (GET /v1/orders/:id/detail)


### WHY THIS FILE EXISTS

  The screen at /orders/<id> where the owner sees one order in full: what was bought, who bought it, where to deliver,
  the delivery number, the M-Pesa code, and the delivery steps.


### WHY IMPORTANT

  It is how an owner turns "paid" into "delivered" without leaving the app.


### DANGER

  1. The id comes from the address bar, so anyone can type any id. The API only answers for this shop's orders
     (row security); anything else is a 404 and we show not-found.
  2. Personal data (name, phone, delivery note) appears here. This page is behind login and is never cached.


### WHAT IT SOLVES

  Amina taps Wanjiru's order, sees "Red dress x1", the delivery note "Kilimani gate 3", and taps WhatsApp.


### SYSTEM DESIGN

  Architecture: server component reads, client island writes. Layer: page.
  Flow: owner -> this page -> serverGetOptional -> API -> Postgres -> HTML + OrderActions island.
  In: the id in the address. Out: the order screen or not-found. Must never: change data itself.


### SYSTEM DESIGN PRINCIPLE

  Least privilege (API row security), separation of concerns (read here, write in the island).


### RULES

  1. Not found (or a bad id) -> notFound().
  2. Always fresh data (no cache), re-read after every action by router.refresh().


### DECISIONS

  No UUID pre-check here: the API answers 404 for a bad id and serverGetOptional turns that into null.


### WHERE USED

  Reached from the orders list.


### TRADEOFFS

  Gain: small page. Cost: one API call per view.


### HOW TO USE

  Open /orders/<order id> while logged in.


### REUSE IN FUTURE PROJECTS

  1. Salon app: /bookings/[id] with the client's details and "mark done".
  2. Farm marketplace: /orders/[id] with buyer details and transport status.
  Checklist: copy page + island, change the endpoint path and fields.


### WHEN SOMETHING GOES WRONG

  - Symptom: not-found for a real order. Cause: the order belongs to another shop, or the API is older than this web version.
  - Symptom: page stuck on old status. Cause: cached by a proxy. Fix: this page asks with no-store.


### EXPLAINED PIECE BY PIECE

  params: the id (a promise in this Next.js).
  order: the API's detail answer or null.
  Markup: header, items, delivery details, then the OrderActions island.

## LINE BY LINE

Each block is a piece of the file, followed by what it does, why it is there and a real-life picture.

```js
import Link from 'next/link';
import { notFound } from 'next/navigation';
```

In plain words: Part of the piece above: it continues the same job, line by line as written.

```js
import { serverGetOptional } from '../../../../lib/serverApi';
import { formatKes, formatNairobiTime } from '../../../../lib/format';
import { shortOrderRef } from '../../../../lib/deliveryMessage';
import { prettyNumber } from '../../../../lib/shopContacts';
import OrderActions from '../../../../components/owner/OrderActions';
```

In plain words: Part of the piece above: it continues the same job, line by line as written.

```js
export default async function OrderDetailPage({ params }) {
  const { id } = await params;
  const order = await serverGetOptional(`/orders/${encodeURIComponent(id)}/detail`);
  if (!order) notFound();
```

In plain words: OrderDetailPage: the id arrives as a promise in this version of Next.js. STEP 1: ask the API for this one order. null = not this shop's / not found.

```js
  return (
    <div className="space-y-4">
      <Link href="/orders" className="text-sm font-medium text-brand-orange hover:underline">← All orders</Link>
```

In plain words: Part of the piece above: it continues the same job, line by line as written.

```js
      {/* STEP 2: who, when, how much */}
      <header>
        <h1 className="font-display text-2xl font-bold text-brand-navy">Order {shortOrderRef(order.orderId)}</h1>
        <p className="mt-1 text-sm text-gray-600">
          {(order.customer && order.customer.name) || 'Customer'}
          <span className="mx-1.5 text-gray-300">|</span>
          {formatKes(order.totalCents)}
          <span className="mx-1.5 text-gray-300">|</span>
          {formatNairobiTime(order.createdAt)}
        </p>
        <p className="mt-1 text-xs capitalize text-gray-500">Status: {order.status}</p>
      </header>
```

In plain words: Part of the piece above: it continues the same job, line by line as written.

```js
      {/* STEP 3: what was bought */}
      <section className="rounded-2xl border border-gray-100 bg-white p-4">
        <h2 className="text-base font-semibold text-brand-navy">Items</h2>
        <ul className="mt-2 divide-y divide-gray-100">
          {order.items.map((line, i) => (
            <li key={`${line.name}-${i}`} className="flex items-center justify-between gap-3 py-2 text-sm">
              <span className="min-w-0 break-words text-brand-navy">
                {line.quantity} × {line.name}{line.variantLabel ? ` (${line.variantLabel})` : ''}
              </span>
              <span className="font-semibold text-brand-navy">{formatKes(line.unitPriceCents * line.quantity)}</span>
            </li>
          ))}
        </ul>
      </section>
```

In plain words: Part of the piece above: it continues the same job, line by line as written.

```js
      {/* STEP 4: delivery details the customer gave (all optional) */}
      <section className="rounded-2xl border border-gray-100 bg-white p-4 text-sm">
        <h2 className="text-base font-semibold text-brand-navy">Delivery details</h2>
        <p className="mt-2 break-words text-gray-700">
          {order.deliveryNote ? order.deliveryNote : 'The customer has not shared where to deliver yet.'}
        </p>
        {order.deliveryPhone && <p className="mt-1 text-gray-700">Delivery number: {prettyNumber(order.deliveryPhone)}</p>}
        {order.mpesaReceipt && <p className="mt-1 text-gray-500">M-Pesa code: <span className="font-mono">{order.mpesaReceipt}</span></p>}
      </section>
```

In plain words: Part of the piece above: it continues the same job, line by line as written.

```js
      {/* STEP 5: reach the customer, set the fee, move the order along */}
      <OrderActions order={order} />
    </div>
  );
}
```

In plain words: Part of the piece above: it continues the same job, line by line as written.

## WHEN SOMETHING GOES WRONG

- Symptom: not-found for a real order. Cause: it belongs to another shop, or the API is older than this web version.
- Symptom: old status. Cause: cached copy. Fix: the page asks with no-store.
