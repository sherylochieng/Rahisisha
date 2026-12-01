'use client';
// =============================================================================
// FILE: apps/web/src/components/market/MyOrdersView.js   (Week 30 Day 3, the list on the My orders page)
// =============================================================================
//
// RELATED FILES
//   apps/web/docs/src/components/market/MyOrdersView.md  (its guide)
//   apps/web/src/hooks/useMyOrders.js  (supplies the rows and keeps them fresh)
//   apps/web/src/lib/myOrders.js  (agoWords and the row shape)
//   apps/web/src/app/(market)/my-orders/page.js  (places this view)
//   apps/web/src/app/(market)/thanks/page.js  (where "Add delivery details" leads)
//   apps/web/src/lib/marketplaceView.js  (kesWords: money in words)
//
// WHY THIS FILE EXISTS
//   Draws the shopper's orders: waiting for payment, payment did not go through, paid with delivery still needed, paid and done.
//   It is a thin picture; every rule is in myOrders.js and every check is in the hook.
//
// WHY IMPORTANT
//   The row wording tells the shopper what to do next. A wrong word here ("paid" on an unpaid order) would mislead about money.
//
// DANGER
//   A row says "Paid" only when row.state is 'paid', which only the server's answer can cause. Never compute state in this file.
//
// WHAT IT SOLVES
//   Amina returns later and sees: "Zawadi, KES 1,500, Waiting for M-Pesa, started 5 min ago. We are checking" which then
//   turns into "Paid. Add delivery details".
//
// SYSTEM DESIGN
//   Layer: component (client). Flow: useMyOrders -> rows -> Row cards -> links to /thanks (delivery) or the shop's checkout.
//   In: nothing (the hook). Out: markup. Must never write storage or call the network itself.
//
// SYSTEM DESIGN PRINCIPLE
//   Thin component over a hook; separation of concerns; DRY (one Row for every state).
//
// RULES
//   waiting -> "We check every few seconds"; failed -> "Pay again"; paid and delivery needed -> orange button; paid and done -> quiet note.
//
// DECISIONS
//   Paid rows link to /thanks for the delivery form (one form for all shops) instead of repeating a form here (DRY).
//
// WHERE USED
//   my-orders/page.js.
//
// TRADEOFFS
//   Gain: small and consistent. Cost: the delivery form lives one tap away.
//
// HOW TO USE
//   <MyOrdersView />   (no props)
//
// REUSE IN FUTURE PROJECTS
//   A salon's "My bookings": same Row, change the words and the link target. Copy: this file and its hook.
//
// WHEN SOMETHING GOES WRONG
//   Symptom: empty although an order was started: another browser or private tab. Symptom: stuck "Checking": offline.
// =============================================================================

// =============================================================================
// EXPLAINED PIECE BY PIECE (simple words)
//   LOOK says, for each state, the label and colour. Row draws one order. The main component shows loading, the empty page, or the list.
// =============================================================================

import Link from 'next/link';
import { useState } from 'react';

import { useMyOrders } from '../../hooks/useMyOrders';
import ShopContactCard from '../shop/ShopContactCard';
import { agoWords } from '../../lib/myOrders';
import { kesWords } from '../../lib/marketplaceView';
// (Delivery tracker) the delivery step on each paid order, fresh from the shop, and the three sections of the page
import { OrderTracker, StatusPill } from '../shop/OrderTracker';
// (Delivery pop-up and filters) the two-step delivery pop-up, the filter buttons and the rules behind them
import DeliverySheet from './DeliverySheet';
import OrdersFilterBar from './OrdersFilterBar';
import { filterCounts, filterRows } from '../../lib/orderFilters';
import { useOrderProgress } from '../../hooks/useOrderProgress';
import { groupOrderRows } from '../../lib/orderProgress';
import { formatKes } from '../../lib/format';

// How each state looks: the words and the colours (a small pill beside the shop name).
const LOOK = {
  waiting: { label: 'Waiting for M-Pesa', pill: 'bg-amber-50 text-amber-800' },
  failed: { label: 'Payment did not go through', pill: 'bg-red-50 text-red-700' },
  paid: { label: 'Paid', pill: 'bg-green-50 text-green-800' },
};

// Row: one order. `row` comes from buildOrderRows (see myOrders.js).
// (Delivery pop-up) onAddDetails(row): opens the pop-up. Without it (other pages that reuse Row) the button links to /thanks as before.
function Row({ row, onAddDetails }) {
  const look = LOOK[row.state] || LOOK.waiting;
  const shopHref = `/shop/${encodeURIComponent(row.slug)}`;
  return (
    <article className="rounded-xl border-[1.5px] border-orange-300 bg-white p-3.5 transition-colors hover:border-brand-orange">
      <div className="flex items-baseline justify-between gap-3">
        <h2 className="min-w-0 truncate text-[15px] font-medium text-brand-navy">
          <Link href={shopHref} className="hover:underline">{row.shopName || row.slug}</Link>
        </h2>
        {/* (Delivery tracker) a paid order shows its delivery step (Paid, Packed, Sent, Delivered) instead of just "Paid" */}
        {row.state === 'paid' ? (
          <StatusPill status={row.orderStatus || 'paid'} />
        ) : (
          <span className={`shrink-0 rounded-full px-2 py-0.5 text-xs ${look.pill}`}>{look.label}</span>
        )}
      </div>
      <p className="mt-1 text-sm text-slate-600">
        {row.itemCount > 0 ? `${row.itemCount} ${row.itemCount === 1 ? 'item' : 'items'} · ` : ''}{kesWords(row.totalCents)} · {agoWords(row.whenIso)}
      </p>

      {row.state === 'waiting' && (
        <p className="mt-2 text-xs text-slate-500">
          If you already entered your M-Pesa PIN, this updates here by itself. Please do not pay again yet.
        </p>
      )}
      {row.state === 'failed' && (
        <Link href={`${shopHref}/checkout`} className="mt-3 block rounded-lg bg-brand-orange px-4 py-2.5 text-center text-sm font-medium text-white hover:bg-brand-orange-dark">
          Pay again
        </Link>
      )}
      {row.state === 'paid' && (
        <>
          {/* (Delivery tracker) the full labelled tracker (Paid, Packed, Sent, Delivered), and the delivery fee once the shop has set it */}
          <div className="mt-3"><OrderTracker status={row.orderStatus || 'paid'} /></div>
          {Number.isInteger(row.deliveryFeeCents) && (
            <p className="mt-1 text-xs text-slate-600">Delivery fee: <span className="font-semibold">{formatKes(row.deliveryFeeCents)}</span> (pay it to the shop)</p>
          )}
          {row.receipt && <p className="mt-1 text-xs text-slate-500">M-Pesa receipt {row.receipt}</p>}
          {/* (Delivery pop-up) delivery details: a button while missing, a green tick line once added, nothing once delivered */}
          {(row.orderStatus || 'paid') !== 'delivered' && (row.needsDelivery ? (
            onAddDetails ? (
              <button type="button" onClick={() => onAddDetails(row)} className="mt-3 block w-full rounded-lg bg-brand-orange px-4 py-2.5 text-center text-sm font-medium text-white hover:bg-brand-orange-dark">
                Add delivery details
              </button>
            ) : (
              <Link href="/thanks" className="mt-3 block rounded-lg bg-brand-orange px-4 py-2.5 text-center text-sm font-medium text-white hover:bg-brand-orange-dark">
                Add delivery details
              </Link>
            )
          ) : (
            <p className="mt-3 rounded-lg bg-green-50 px-3 py-2 text-xs font-medium text-green-800"><span aria-hidden="true">✓</span> Delivery details added</p>
          ))}
          {/* (Shop profile) how to reach the shop, once paid (draws nothing when the shop shared none).
              (Orders page) a clear line first, so the shopper knows who to contact about THIS order. */}
          <ShopContactCard
            contacts={row.contacts}
            shopName={row.shopName || row.slug}
            heading="Questions about this order?"
            note={`To follow up on your order or ask about delivery, contact ${row.shopName || row.slug} using the buttons below.`}
          />
        </>
      )}
    </article>
  );
}

export default function MyOrdersView() {
  const { ready, rows, waitingCount, checking, refresh } = useMyOrders();
  // (Delivery tracker) the same rows with each paid order's delivery step from the shop (fails soft to "Paid")
  const fresh = useOrderProgress(rows);
  // Three sections: payments that need attention, awaiting delivery, delivered
  const { attention, awaiting, delivered } = groupOrderRows(fresh);
  // (Filters) which button is chosen, and the row whose delivery pop-up is open
  const [filter, setFilter] = useState('all');
  const [sheetRow, setSheetRow] = useState(null);

  if (!ready) return <p className="py-10 text-center text-sm text-slate-500">Looking for your orders…</p>;

  if (rows.length === 0) {
    return (
      <div className="rounded-xl border border-dashed border-slate-300 px-4 py-10 text-center">
        <i className="ti ti-receipt text-3xl text-slate-400" aria-hidden="true" />
        <h2 className="mt-2 text-[15px] font-medium text-brand-navy">No orders yet</h2>
        <p className="mt-1 text-sm text-slate-600">Orders you start on this phone will be kept here, so you can always find them.</p>
        <div className="mt-4 flex justify-center gap-3">
          <Link href="/explore" className="rounded-lg bg-brand-orange px-4 py-2 text-sm font-medium text-white hover:bg-brand-orange-dark">Explore products</Link>
          <Link href="/baskets" className="rounded-lg border border-brand-navy bg-white px-4 py-2 text-sm text-brand-navy">Your baskets</Link>
        </div>
      </div>
    );
  }

  return (
    <div>
      {waitingCount > 0 && (
        <p className="mb-3 flex items-center justify-between gap-3 text-xs text-slate-500">
          <span>{checking ? 'Checking your payments…' : 'We check waiting payments every few seconds.'}</span>
          <button type="button" onClick={refresh} disabled={checking} className="text-orange-700 hover:underline disabled:opacity-50">Check now</button>
        </p>
      )}
      {/* (Filters) All, Payment pending, Details needed, Awaiting delivery, Delivered, each with its count */}
      <OrdersFilterBar active={filter} counts={filterCounts(fresh)} onChange={setFilter} />
      {/* (Filters) one button chosen: a flat list of just those orders */}
      {filter !== 'all' && (
        filterRows(fresh, filter).length > 0 ? (
          <div className="grid gap-3 md:grid-cols-2">
            {filterRows(fresh, filter).map((r) => <Row key={r.orderId} row={r} onAddDetails={setSheetRow} />)}
          </div>
        ) : (
          <p className="py-8 text-center text-sm text-slate-500">No orders here.</p>
        )
      )}
      {/* (Delivery tracker) All: waiting or failed payments stay on top, exactly as before */}
      {filter === 'all' && attention.length > 0 && (
        <div className="grid gap-3 md:grid-cols-2">
          {attention.map((r) => <Row key={r.orderId} row={r} onAddDetails={setSheetRow} />)}
        </div>
      )}
      {filter === 'all' && awaiting.length > 0 && (
        <section className={attention.length > 0 ? 'mt-6' : ''}>
          <h2 className="mb-2 text-sm font-semibold text-brand-navy">Awaiting delivery ({awaiting.length})</h2>
          <div className="grid gap-3 md:grid-cols-2">
            {awaiting.map((r) => <Row key={r.orderId} row={r} onAddDetails={setSheetRow} />)}
          </div>
        </section>
      )}
      {filter === 'all' && delivered.length > 0 && (
        <section className="mt-6">
          <h2 className="mb-2 text-sm font-semibold text-brand-navy">Delivered ({delivered.length})</h2>
          <div className="grid gap-3 md:grid-cols-2">
            {delivered.map((r) => <Row key={r.orderId} row={r} onAddDetails={setSheetRow} />)}
          </div>
        </section>
      )}
      {/* (Delivery pop-up) opens over the list for one order; closing it returns to the same place in the list */}
      {sheetRow && <DeliverySheet row={sheetRow} onClose={() => setSheetRow(null)} />}
    </div>
  );
}

// (Single-shop flow) The shop's own orders page draws the very same card.
export { Row as OrderRow };
