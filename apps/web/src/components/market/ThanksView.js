'use client';
// =============================================================================
// FILE: apps/web/src/components/market/ThanksView.js   (Week 30 Day 3, marketplace paid orders and delivery)
// =============================================================================
//
// RELATED FILES
//   apps/web/docs/src/components/market/ThanksView.md  (its guide, line by line)
//   apps/web/src/hooks/usePaidOrders.js  (the receipts and what still needs delivery details)
//   apps/web/src/hooks/useAllBaskets.js  (are other baskets still waiting?)
//   apps/web/src/lib/paidOrders.js  (buildDeliveryNote, checkDelivery: the sentence and its checks)
//   apps/web/src/lib/checkoutApi.js  (saveDeliveryNote: the existing API that stores the note on each order)
//   apps/web/src/lib/cart.js  (loadCustomer: pre-fills the name)
//   apps/web/src/lib/format.js  (formatNairobiTime) and apps/web/src/lib/marketplaceView.js (kesWords)
//   apps/web/src/app/(market)/thanks/page.js  (the page that places it)
//   apps/web/src/components/shop/NextToPay.js  (the card that leads here)
//
// WHY THIS FILE EXISTS
//   The end of a shopping trip. After paying several shops, one page shows every receipt and asks for the delivery details ONCE
//   (name, area, extra details), then sends that sentence to each shop that is missing it. The shopper may also choose a
//   different place for each shop.
//
// WHY IMPORTANT
//   Each shop needs to know where to deliver, but the shopper should not type the same address three times. This page is what
//   makes buying from many shops feel like one purchase, and it makes sure every seller gets the details.
//
// DANGER
//   The delivery words go to each shop through the EXISTING delivery-note API, which accepts a note only for a paid order and
//   only up to 300 characters. If one shop's save fails, the others must still be saved and the failed one must stay marked as
//   missing, with a clear message and a retry (never a silent loss). The receipts shown here come from the phone's own list and
//   are for convenience; the shop's own record is the real one.
//
// WHAT IT SOLVES
//   Real life: Amina paid two shops. She sees both receipts, types "Amina Wanjiru", "Kilimani", "Argwings Kodhek Road, gate 3",
//   keeps "Same place for all shops" ticked and taps Save. Both shops now have "Amina Wanjiru, Kilimani, Argwings Kodhek Road, gate 3".
//
// SYSTEM DESIGN
//   Architecture: client component (state in the browser) inside a thin server page. Layer: component (client).
//   Flow: usePaidOrders -> receipts + pending -> form -> checkDelivery -> buildDeliveryNote -> saveDeliveryNote per order
//         (in parallel) -> markSaved for the ones that worked -> screen updates.
//   In: nothing. Out: markup and one PATCH per pending order. Must never: take payment, or send anything except the note.
//   Scaling: at most 30 orders on a phone, usually 2 to 5; calls run in parallel so three shops take about as long as one.
//   Bad input: required fields checked before any call; a 300-character limit shown before saving.
//   Where it sits: market components, used only by /thanks.
//
// SYSTEM DESIGN PRINCIPLE
//   Reuse the existing API and endpoint (one place that stores a delivery note), partial failure handling (settle every call,
//   keep the successes), idempotent retry (saving the same note again is harmless), thin shell over pure rules.
//
// RULES
//   1. Name and area are required, details optional; the finished sentence must fit 300 characters.
//   2. "Same place for all shops" is on by default; turning it off asks for an area and details per shop.
//   3. Only orders still missing delivery details are sent; saved ones are shown with a tick.
//   4. A failed shop shows its own message and stays pending; "Save" can be pressed again for just the failed ones.
//   5. If other baskets are still waiting, say so at the top with a link to them.
//
// DECISIONS
//   Alternative: ask for delivery at each shop's checkout. Rejected (decided with Sheryl, Week 30 Day 3): the shopper would
//   type it again for every shop. Alternative: a new "save many" API. Rejected: one tested endpoint per order already exists,
//   and parallel calls are fast enough.
//
// WHERE USED
//   (market)/thanks/page.js.
//
// TRADEOFFS
//   Gain: one form for many shops, reuse of tested API. Cost: several small requests (one per shop) instead of one.
//
// HOW TO USE
//   <ThanksView />   // no props, inside the (market) layout
//
// REUSE IN FUTURE PROJECTS
//   Example 1, a salon booking app: one "where to find you" form for bookings at several salons. Example 2, a farm produce market:
//   one drop-off point for several farms. Change the words and the save function. Copy checklist: this file, usePaidOrders,
//   paidOrders.js and its test. First test to run: the paidOrders tests.
//
// WHEN SOMETHING GOES WRONG
//   Symptom: "No recent payments" right after paying. Cause: another browser or private window; the list is per browser, and
//   lasts 72 hours. Symptom: one shop shows "could not save". Cause: that order is not yet marked paid on the server (wait a few
//   seconds) or the connection dropped; press Save again. Symptom: the form says too long. Cause: the three fields together are over 300 characters.
// =============================================================================

// =============================================================================
// EXPLAINED PIECE BY PIECE (simple words)
//   Receipts list, a banner if baskets are still waiting, then the delivery form (same place or per shop). Saving checks the form,
//   builds one sentence per order, sends them all, ticks the ones that worked and shows a message for any that did not.
// =============================================================================
import Link from 'next/link';
import { useEffect, useState } from 'react';

import { useAllBaskets } from '../../hooks/useAllBaskets';
import { usePaidOrders } from '../../hooks/usePaidOrders';
import { loadCustomer } from '../../lib/cart';
import { saveDeliveryNote } from '../../lib/checkoutApi';
import { formatNairobiTime } from '../../lib/format';
import { kesWords } from '../../lib/marketplaceView';
import { buildDeliveryNote, checkDelivery } from '../../lib/paidOrders';

// A text field with its label and an error line.
function Field({ id, label, value, onChange, error, placeholder, maxLength = 120 }) {
  return (
    <div className="mt-3">
      <label htmlFor={id} className="block text-sm font-medium text-brand-navy">{label}</label>
      <input
        id={id}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        maxLength={maxLength}
        placeholder={placeholder}
        className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-base text-brand-navy outline-none focus:border-brand-navy"
      />
      {error && <p role="alert" className="mt-1 text-sm text-red-600">{error}</p>}
    </div>
  );
}

// ThanksView(): the whole body of the page. No props.
export default function ThanksView() {
  const { ready, orders, pending, markSaved } = usePaidOrders();
  const baskets = useAllBaskets();

  // The form: the name once, then either one place for all shops or a place per shop.
  const [name, setName] = useState('');
  const [same, setSame] = useState(true);
  const [area, setArea] = useState('');
  const [details, setDetails] = useState('');
  const [perShop, setPerShop] = useState({});            // { orderId: { area, details } }
  const [errors, setErrors] = useState({});              // field errors from checkDelivery
  const [failed, setFailed] = useState({});              // { orderId: message } for shops that could not be saved
  const [saving, setSaving] = useState(false);

  // Pre-fill the name from what the shopper typed at checkout (once).
  useEffect(() => {
    setName((n) => n || loadCustomer().name);
  }, []);

  // Before the phone has been read: a calm placeholder.
  if (!ready) return <p className="py-10 text-center text-sm text-slate-500">Looking for your payments…</p>;

  // Nothing paid recently on this phone.
  if (orders.length === 0) {
    return (
      <div className="rounded-xl border border-dashed border-slate-300 px-4 py-10 text-center">
        <h2 className="text-[15px] font-medium text-brand-navy">No recent payments on this phone</h2>
        <p className="mt-1 text-sm text-slate-600">Payments are listed here for 3 days after you pay.</p>
        <div className="mt-4 flex justify-center gap-3">
          <Link href="/baskets" className="rounded-lg bg-brand-orange px-4 py-2 text-sm font-medium text-white hover:bg-brand-orange-dark">Your baskets</Link>
          <Link href="/explore" className="rounded-lg border border-brand-navy bg-white px-4 py-2 text-sm text-brand-navy">Explore products</Link>
        </div>
      </div>
    );
  }

  const waiting = baskets.baskets.length;
  const allPaid = waiting === 0;

  // The fields for one pending order (the shared ones, or that shop's own).
  const fieldsFor = (order) => (same ? { area, details } : perShop[order.orderId] || { area: '', details: '' });
  const setShopField = (orderId, key, value) =>
    setPerShop((prev) => ({ ...prev, [orderId]: { area: '', details: '', ...(prev[orderId] || {}), [key]: value } }));

  // Save: check every form first, then send one note per pending order, all at the same time.
  async function handleSave(event) {
    event.preventDefault();
    if (saving) return;
    const nextErrors = {};
    for (const order of pending) {
      const { ok, errors: e } = checkDelivery({ name, ...fieldsFor(order) });
      if (!ok) nextErrors[same ? 'shared' : order.orderId] = e;
    }
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    setSaving(true);
    setFailed({});
    const results = await Promise.all(
      pending.map(async (order) => {
        const note = buildDeliveryNote({ name, ...fieldsFor(order) });
        const r = await saveDeliveryNote(order.slug, order.orderId, note);
        return { order, r };
      }),
    );
    setSaving(false);

    // Keep every success, show a message for every failure (and leave those pending).
    const ok = results.filter((x) => x.r.ok).map((x) => x.order.orderId);
    const bad = {};
    for (const { order, r } of results) if (!r.ok) bad[order.orderId] = r.error?.message || 'Could not save. Please try again.';
    setFailed(bad);
    if (ok.length > 0) markSaved(ok);
  }

  return (
    <div className="space-y-4">
      {/* Heading: everything paid, or payments so far with a link to the baskets that are still waiting. */}
      <div className="rounded-xl border border-slate-300 bg-white p-4 text-center">
        <div aria-hidden="true" className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-green-600 text-2xl font-bold text-white">✓</div>
        <h2 className="mt-2 text-lg font-bold text-brand-navy">{allPaid ? 'Everything is paid' : 'Your payments so far'}</h2>
        <p className="mt-1 text-sm text-slate-600">{orders.length} {orders.length === 1 ? 'payment' : 'payments'} received. Thank you!</p>
        {!allPaid && (
          <p className="mt-2 text-sm text-orange-800">
            You still have {waiting} {waiting === 1 ? 'basket' : 'baskets'} waiting. <Link href="/baskets" className="font-medium underline">View baskets</Link>
          </p>
        )}
      </div>

      {/* One receipt per shop. */}
      <section aria-label="Receipts" className="space-y-2.5">
        {orders.map((o) => (
          <article key={o.orderId} className="rounded-xl border border-slate-300 bg-white p-3.5">
            <div className="flex items-baseline justify-between gap-3">
              <h3 className="min-w-0 truncate text-[15px] font-medium text-brand-navy">
                <Link href={`/shop/${encodeURIComponent(o.slug)}`} className="hover:underline">{o.shopName}</Link>
              </h3>
              <span className="shrink-0 text-[15px] font-semibold text-brand-navy">{kesWords(o.totalCents)}</span>
            </div>
            <p className="mt-0.5 text-xs text-slate-500">
              {o.itemCount > 0 ? `${o.itemCount} ${o.itemCount === 1 ? 'item' : 'items'} · ` : ''}{formatNairobiTime(o.paidAt)}
            </p>
            {o.receipt && (
              <p className="mt-2 text-sm text-slate-600">M-Pesa receipt: <span className="font-mono font-bold tracking-wider text-brand-navy">{o.receipt}</span></p>
            )}
            <p className={`mt-2 text-xs ${o.deliverySaved ? 'text-green-700' : 'text-orange-800'}`}>
              {o.deliverySaved ? '✓ Delivery details saved' : 'Delivery details needed'}
            </p>
            {failed[o.orderId] && <p role="alert" className="mt-1 text-sm text-red-600">{failed[o.orderId]}</p>}
          </article>
        ))}
      </section>

      {/* The delivery form, only while some orders still need it. */}
      {pending.length > 0 && (
        <form onSubmit={handleSave} noValidate className="rounded-xl border border-slate-300 bg-white p-4">
          <h3 className="text-base font-semibold text-brand-navy">Where should we deliver?</h3>
          <p className="mt-1 text-xs text-slate-500">
            Written once, sent to {pending.length === 1 ? 'the shop' : `all ${pending.length} shops`}. Skip this page if you will collect.
          </p>

          <Field id="d-name" label="Your name" value={name} onChange={setName} error={(errors.shared || errors[pending[0]?.orderId] || {}).name} placeholder="e.g. Amina Wanjiru" />

          {pending.length > 1 && (
            <label className="mt-3 flex items-center gap-2 text-sm text-brand-navy">
              <input type="checkbox" checked={same} onChange={(e) => { setSame(e.target.checked); setErrors({}); }} className="h-4 w-4" />
              Same place for all shops
            </label>
          )}

          {same ? (
            <>
              <Field id="d-area" label="Area or town" value={area} onChange={setArea} error={errors.shared?.area} placeholder="e.g. Kilimani, Nairobi" />
              <Field id="d-details" label="More details (optional)" value={details} onChange={setDetails} error={errors.shared?.details} placeholder="Road, gate, landmark, call me on arrival" maxLength={160} />
            </>
          ) : (
            pending.map((o) => {
              const f = fieldsFor(o);
              const e = errors[o.orderId] || {};
              return (
                <fieldset key={o.orderId} className="mt-4 rounded-lg border border-slate-200 p-3">
                  <legend className="px-1 text-sm font-medium text-brand-navy">{o.shopName}</legend>
                  <Field id={`d-area-${o.orderId}`} label="Area or town" value={f.area} onChange={(v) => setShopField(o.orderId, 'area', v)} error={e.area} placeholder="e.g. Kilimani, Nairobi" />
                  <Field id={`d-details-${o.orderId}`} label="More details (optional)" value={f.details} onChange={(v) => setShopField(o.orderId, 'details', v)} error={e.details} placeholder="Road, gate, landmark" maxLength={160} />
                </fieldset>
              );
            })
          )}

          <button type="submit" disabled={saving} className="mt-4 h-12 w-full rounded-lg bg-brand-navy text-base font-bold text-white transition hover:bg-brand-navy-light active:scale-95 disabled:cursor-not-allowed disabled:opacity-70">
            {saving ? 'Saving…' : Object.keys(failed).length > 0 ? 'Try saving again' : 'Save delivery details'}
          </button>
        </form>
      )}
    </div>
  );
}
