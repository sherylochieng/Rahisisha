# **OrdersBoard.js**

**FILE:** `apps/web/src/components/market/OrdersBoard.js`

## RELATED FILES

- [src/components/market/OrdersBoard.js](../../../../src/components/market/OrdersBoard.js) : the code itself
- [src/components/market/MyOrdersView.js](../../../../src/components/market/MyOrdersView.js) : marketplace orders page
- [src/components/shop/ShopBagView.js](../../../../src/components/shop/ShopBagView.js) : the single shop's orders tab
- [src/components/market/OrdersFilterBar.js](../../../../src/components/market/OrdersFilterBar.js) : filter buttons
- [src/components/market/DeliverySheet.js](../../../../src/components/market/DeliverySheet.js) : delivery pop-up
- [src/hooks/useOrderProgress.js](../../../../src/hooks/useOrderProgress.js) : live delivery step
- [src/lib/orderFilters.js](../../../../src/lib/orderFilters.js) : filter rules
- [src/lib/orderProgress.js](../../../../src/lib/orderProgress.js) : sections

## IF YOU ONLY READ THIS PART

The shared body of both orders pages: filter buttons, the three sections, cards and the delivery pop-up. Pass it rows and a Card component: `<OrdersBoard rows={rows} Card={OrderRow} />`.

## THE HEADER, EXPLAINED

Everything below is the header comment of the file, in the same words, so this guide can be used alone.

FILE: apps/web/src/components/market/OrdersBoard.js   (Shopper orders: filters, sections, cards and the delivery pop-up)


### RELATED FILES

  apps/web/docs/src/components/market/OrdersBoard.md  (its guide, line by line)
  apps/web/src/components/market/MyOrdersView.js  (the marketplace orders page: uses this board, passes its own card)
  apps/web/src/components/shop/ShopBagView.js  (the single shop's orders tab: uses the same board)
  apps/web/src/components/market/OrdersFilterBar.js  (the filter buttons)
  apps/web/src/components/market/DeliverySheet.js  (the delivery details pop-up)
  apps/web/src/hooks/useOrderProgress.js  (fresh delivery status for the paid rows)
  apps/web/src/lib/orderFilters.js and apps/web/src/lib/orderProgress.js  (the rules for filters and sections)


### WHY THIS FILE EXISTS

  Two pages list the shopper's orders: the marketplace page (all shops) and each shop's own orders tab. Both need the same
  filter buttons, the same sections, the same delivery pop-up and the same live delivery steps. This board is that shared body,
  so a change is made once (DRY). It was first written inside MyOrdersView and the single-shop page missed it.


### WHY IMPORTANT

  Without it the two pages drift apart: one gets the tracker and pop-up, the other keeps the old long form page.


### DANGER

  1. Pass it the rows of ONE phone only. It never fetches rows itself, only delivery steps (useOrderProgress).
  2. The card is passed in (Card prop) so this file does not import the pages that use it (no circular imports).
  3. Rows must be the same list for counts and for the list, or a button promises orders that are not there.


### WHAT IT SOLVES

  Wanjiru opens Aminas Boutique's page, taps Orders, and sees the same filter buttons, tracker and pop-up as on the marketplace page.


### SYSTEM DESIGN

  Architecture: shared container component over a hook, pure rules and presentational parts. Layer: component.
  Flow: page (rows) -> OrdersBoard -> useOrderProgress -> orderFilters / groupOrderRows -> Card per row; Add details -> DeliverySheet.
  In: rows, Card. Out: markup. Must never fetch rows, or decide payment.


### SYSTEM DESIGN PRINCIPLE

  DRY (one board for two pages), separation of concerns, dependency passing (Card), functional core in the libs.


### RULES

  1. All: waiting or failed payments first, then Awaiting delivery, then Delivered. Any other button: a flat list of those rows.
  2. An empty filter says "No orders here."
  3. The pop-up opens for the row whose Add delivery details was tapped and closes back to the same list.


### DECISIONS

  Card as a prop, not an import: MyOrdersView owns the card (OrderRow) and also imports this file.


### WHERE USED

  MyOrdersView.js and ShopBagView.js.


### TRADEOFFS

  Gain: one place for the orders list. Cost: a Card prop to pass.


### HOW TO USE

  <OrdersBoard rows={rows} Card={OrderRow} />


### REUSE IN FUTURE PROJECTS

  1. Salon app: the same board for "all my bookings" and "bookings at this salon".
  2. Farm marketplace: all orders vs orders at one farm.
  Checklist: copy file, hook, libs, sheet and bar; pass your own Card.


### WHEN SOMETHING GOES WRONG

  - Symptom: one page shows the old layout. Cause: it still renders its own list. Fix: use OrdersBoard there.
  - Symptom: tracker never moves. Cause: lookup failing. Fix: see the useOrderProgress guide.


### EXPLAINED PIECE BY PIECE

  fresh: rows with live delivery step. groups: the three sections for All. filter/sheetRow: chosen button and open pop-up.

## LINE BY LINE

Each block is a piece of the file, followed by what it does, why it is there and a real-life picture.

```js
import { useState } from 'react';
import DeliverySheet from './DeliverySheet';
import OrdersFilterBar from './OrdersFilterBar';
import { filterCounts, filterRows } from '../../lib/orderFilters';
import { useOrderProgress } from '../../hooks/useOrderProgress';
import { groupOrderRows } from '../../lib/orderProgress';
```

In plain words: Part of the piece above: it continues the same job, line by line as written.

```js
export default function OrdersBoard({ rows, Card }) {
  const fresh = useOrderProgress(rows);
  const { attention, awaiting, delivered } = groupOrderRows(fresh);
  const [filter, setFilter] = useState('all');
  const [sheetRow, setSheetRow] = useState(null);
  const chosen = filter === 'all' ? [] : filterRows(fresh, filter);
```

In plain words: OrdersBoard({ rows, Card }): see HOW TO USE above. The same rows with each paid order's delivery step from the shop (fails soft to "Paid"). Three sections for the All view: payments needing attention, awaiting delivery, delivered. Which button is chosen, and the row whose delivery pop-up is open.

```js
  return (
    <div>
      {/* All, Payment pending, Details needed, Awaiting delivery, Delivered, each with its count */}
      <OrdersFilterBar active={filter} counts={filterCounts(fresh)} onChange={setFilter} />
      {/* One button chosen: a flat list of just those orders */}
      {filter !== 'all' && (
        chosen.length > 0 ? (
          <div className="grid gap-3 md:grid-cols-2">
            {chosen.map((r) => <Card key={r.orderId} row={r} onAddDetails={setSheetRow} />)}
          </div>
        ) : (
          <p className="py-8 text-center text-sm text-slate-500">No orders here.</p>
        )
      )}
      {/* All: waiting or failed payments stay on top, exactly as before */}
      {filter === 'all' && attention.length > 0 && (
        <div className="grid gap-3 md:grid-cols-2">
          {attention.map((r) => <Card key={r.orderId} row={r} onAddDetails={setSheetRow} />)}
        </div>
      )}
      {filter === 'all' && awaiting.length > 0 && (
        <section className={attention.length > 0 ? 'mt-6' : ''}>
          <h2 className="mb-2 text-sm font-semibold text-brand-navy">Awaiting delivery ({awaiting.length})</h2>
          <div className="grid gap-3 md:grid-cols-2">
            {awaiting.map((r) => <Card key={r.orderId} row={r} onAddDetails={setSheetRow} />)}
          </div>
        </section>
      )}
      {filter === 'all' && delivered.length > 0 && (
        <section className="mt-6">
          <h2 className="mb-2 text-sm font-semibold text-brand-navy">Delivered ({delivered.length})</h2>
          <div className="grid gap-3 md:grid-cols-2">
            {delivered.map((r) => <Card key={r.orderId} row={r} onAddDetails={setSheetRow} />)}
          </div>
        </section>
      )}
      {/* Opens over the list for one order; closing it returns to the same place in the list */}
      {sheetRow && <DeliverySheet row={sheetRow} onClose={() => setSheetRow(null)} />}
    </div>
  );
}
```

In plain words: Part of the piece above: it continues the same job, line by line as written.

## WHEN SOMETHING GOES WRONG

- Symptom: one page shows the old layout. Cause: it still renders its own list. Fix: use OrdersBoard there.
- Symptom: tracker never moves. Cause: lookup failing. Fix: see the useOrderProgress guide.
