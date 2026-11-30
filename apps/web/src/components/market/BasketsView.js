'use client';
// =============================================================================
// FILE: apps/web/src/components/market/BasketsView.js   (Week 30 Day 3, marketplace baskets)
// =============================================================================
//
// RELATED FILES
//   apps/web/docs/src/components/market/BasketsView.md  (its guide, line by line)
//   apps/web/src/hooks/useAllBaskets.js  (the baskets and the sums)
//   apps/web/src/lib/baskets.js  (the rules behind them)
//   apps/web/src/lib/cart.js  (clearCart removes one shop's basket)
//   apps/web/src/lib/marketplaceView.js  (kesWords writes the money)
//   apps/web/src/lib/photoUrl.js  (small product photos)
//   apps/web/src/app/(market)/baskets/page.js  (the page that places it)
//   apps/web/src/app/shop/[slug]/checkout/page.js  (where "Pay" leads: the shop's existing checkout, unchanged)
//
// WHY THIS FILE EXISTS
//   The body of the "Your baskets" page: one card per shop the shopper has added things to, each with its items, its own
//   total and its own "Pay <shop> with M-Pesa" button. It reuses the checkout that already exists for each shop.
//
// WHY IMPORTANT
//   This is where a shopper who browsed many shops turns their baskets into payments. Each shop is paid separately because
//   each M-Pesa payment goes to one seller.
//
// DANGER
//   The prices shown here come from the phone's storage, so they are for SHOWING only. The checkout asks the server to price
//   the order again, so a changed number in storage can never lower what is charged. Never send these totals to the server as
//   the truth. Removing a basket must ask first, because it throws away what the shopper picked.
//
// WHAT IT SOLVES
//   Real life: Amina opens the bag and sees "2 shops, 3 items, KES 5,600 in total", then a card for Zawadi Fashions (2 dresses,
//   KES 5,000) with "Pay Zawadi Fashions with M-Pesa", and a card for Mama Njeri Shoes (1 pair, KES 600).
//
// SYSTEM DESIGN
//   Architecture: client component (state in the browser) inside a server page. Layer: component (client).
//   Flow: phone storage -> useAllBaskets -> cards -> Pay link -> /shop/<slug>/checkout (existing page, existing payment).
//   In: nothing (reads through the hook). Out: markup. Must never: call the payment API, or send totals anywhere.
//   Scaling: at most 20 baskets of at most 30 lines, all from the shopper's own phone; no server work at all.
//   Where it sits: market components, used only by /baskets.
//
// SYSTEM DESIGN PRINCIPLE
//   Thin shell over a hook and pure rules; reuse the existing checkout instead of a second payment flow (DRY, one place that
//   takes money). Optimistic, local-first state with the server as the only authority on prices.
//
// RULES
//   1. One card per shop, never merged, each with its own Pay button.
//   2. Show money in whole shillings (kesWords).
//   3. Remove needs a second tap ("Yes, remove") so a slip does not lose a basket.
//   4. Until the phone has been read, show a calm placeholder, not "no baskets".
//   5. An empty state links to Explore products and Explore shops.
//
// DECISIONS
//   Alternative: edit quantities here. Rejected for now: the shop's checkout page already has the full basket editor
//   (BasketPanel); this page links there ("Change items") instead of copying it.
//   Alternative: pay all shops with one button. Rejected: separate sellers, separate payments.
//
// WHERE USED
//   (market)/baskets/page.js.
//
// TRADEOFFS
//   Gain: one calm place for everything waiting, no duplicate checkout code. Cost: changing a quantity takes one extra tap
//   (to the shop's checkout).
//
// HOW TO USE
//   <BasketsView />   // no props, inside the (market) layout
//
// REUSE IN FUTURE PROJECTS
//   Example 1, a salon booking app: "Your bookings" with a Pay button per salon. Example 2, a farm produce market: "Your
//   baskets" with a Pay button per farm. Change the words and the Pay link. Rahisisha specific: M-Pesa wording and the
//   /shop/<slug>/checkout link. General: one card per seller with its own total.
//   Copy checklist: this file, useAllBaskets, lib/baskets.js, cart.js (clearCart). First test: baskets.test.mjs.
//
// WHEN SOMETHING GOES WRONG
//   Symptom: "No baskets yet" although you added things. Cause: you added them in a private window or another browser; baskets
//   live per browser. Symptom: a shop name looks like its address word. Cause: that shop page was never opened after this
//   update, so its name was not saved; open the shop once. Symptom: Pay opens an empty checkout. Cause: the basket was
//   emptied in another tab; the cards update by themselves, refresh once.
// =============================================================================

// =============================================================================
// EXPLAINED PIECE BY PIECE (simple words)
//   Placeholder while reading; empty message; heading with the sums; then one BasketCard per shop (items, total, buttons).
//   `confirming` remembers which shop's "Remove" was tapped once.
// =============================================================================
import Link from 'next/link';
import { useState } from 'react';

import { useAllBaskets } from '../../hooks/useAllBaskets';
import { clearCart } from '../../lib/cart';
import { kesWords } from '../../lib/marketplaceView';
import { photoUrl } from '../../lib/photoUrl';

// One shop's card.
//   basket = { slug, shopName, items, count, totalCents }. confirming / onAsk / onCancel handle the two-tap remove.
function BasketCard({ basket, confirming, onAsk, onCancel }) {
  const shopHref = `/shop/${encodeURIComponent(basket.slug)}`;
  return (
    <article className="rounded-xl border border-slate-300 bg-white p-3.5">
      {/* Shop name (a link to the shop) and how many items. */}
      <div className="flex items-baseline justify-between gap-3">
        <h2 className="min-w-0 truncate text-[15px] font-medium text-brand-navy">
          <Link href={shopHref} className="hover:underline">{basket.shopName}</Link>
        </h2>
        <span className="shrink-0 text-xs text-slate-500">{basket.count} {basket.count === 1 ? 'item' : 'items'}</span>
      </div>

      {/* The items: small photo, name (and size), quantity and line price. */}
      <ul className="mt-2.5 divide-y divide-slate-100">
        {basket.items.map((line) => (
          <li key={`${line.productId}:${line.variantId || ''}`} className="flex items-center gap-3 py-2">
            {line.imageUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={photoUrl(line.imageUrl, 'thumb')} alt="" className="h-11 w-11 shrink-0 rounded bg-slate-50 object-contain" />
            ) : (
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded bg-slate-100 text-slate-400"><i className="ti ti-photo" aria-hidden="true" /></div>
            )}
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm text-brand-navy">{line.name}</p>
              <p className="text-xs text-slate-500">{line.variantLabel ? `${line.variantLabel} · ` : ''}{line.quantity} × {kesWords(line.priceCents)}</p>
            </div>
            <p className="shrink-0 text-sm font-medium text-brand-navy">{kesWords(line.priceCents * line.quantity)}</p>
          </li>
        ))}
      </ul>

      {/* The shop's total and its own Pay button. The existing checkout takes the payment and prices the order again. */}
      <div className="mt-2 flex items-baseline justify-between border-t border-slate-200 pt-2.5">
        <span className="text-sm text-slate-600">Total for this shop</span>
        <span className="text-[15px] font-semibold text-brand-navy">{kesWords(basket.totalCents)}</span>
      </div>
      <Link href={`${shopHref}/checkout`} className="mt-3 block rounded-lg bg-brand-orange px-4 py-2.5 text-center text-sm font-medium text-white hover:bg-brand-orange-dark">
        Pay {basket.shopName} with M-Pesa
      </Link>

      {/* Secondary actions: change items (in the shop's own basket editor), keep shopping, remove (two taps). */}
      <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex gap-4">
          <Link href={`${shopHref}/checkout`} className="text-orange-700 hover:underline">Change items</Link>
          <Link href={shopHref} className="text-orange-700 hover:underline">Keep shopping</Link>
        </div>
        {confirming ? (
          <span className="flex items-center gap-3">
            <button type="button" onClick={() => { clearCart(basket.slug); onCancel(); }} className="font-medium text-red-700 hover:underline">Yes, remove</button>
            <button type="button" onClick={onCancel} className="text-slate-600 hover:underline">Keep it</button>
          </span>
        ) : (
          <button type="button" onClick={onAsk} className="text-slate-600 hover:underline">Remove basket</button>
        )}
      </div>
    </article>
  );
}

// BasketsView(): the whole body of the page. No props.
export default function BasketsView() {
  const { ready, baskets, shops, count, totalCents } = useAllBaskets();
  // The slug of the shop whose "Remove basket" was tapped once (so it now asks "Yes, remove"). '' = none.
  const [confirming, setConfirming] = useState('');

  // Before the phone has been read: a calm placeholder (never "no baskets" by mistake).
  if (!ready) return <p className="py-10 text-center text-sm text-slate-500">Looking for your baskets…</p>;

  // Nothing waiting: say so and give two ways to start.
  if (baskets.length === 0) {
    return (
      <div className="rounded-xl border border-dashed border-slate-300 px-4 py-10 text-center">
        <i className="ti ti-shopping-bag text-3xl text-slate-400" aria-hidden="true" />
        <h2 className="mt-2 text-[15px] font-medium text-brand-navy">No baskets yet</h2>
        <p className="mt-1 text-sm text-slate-600">Add something from any shop and it will wait for you here.</p>
        <div className="mt-4 flex justify-center gap-3">
          <Link href="/explore" className="rounded-lg bg-brand-orange px-4 py-2 text-sm font-medium text-white hover:bg-brand-orange-dark">Explore products</Link>
          <Link href="/shops" className="rounded-lg border border-brand-navy bg-white px-4 py-2 text-sm text-brand-navy">Explore shops</Link>
        </div>
      </div>
    );
  }

  return (
    <div>
      {/* The sums, and a reminder of how paying works with several shops. */}
      <p className="text-sm text-slate-600">
        {shops} {shops === 1 ? 'shop' : 'shops'} · {count} {count === 1 ? 'item' : 'items'} · {kesWords(totalCents)} in total
      </p>
      {shops > 1 && <p className="mt-1 text-xs text-slate-500">Each shop is paid separately with M-Pesa, so you will pay {shops} times.</p>}
      <div className="mt-3 grid gap-3 md:grid-cols-2">
        {baskets.map((b) => (
          <BasketCard
            key={b.slug}
            basket={b}
            confirming={confirming === b.slug}
            onAsk={() => setConfirming(b.slug)}
            onCancel={() => setConfirming('')}
          />
        ))}
      </div>
    </div>
  );
}
