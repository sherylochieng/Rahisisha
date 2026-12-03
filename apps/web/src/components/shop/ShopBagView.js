// =============================================================================
// FILE: apps/web/src/components/shop/ShopBagView.js   (single-shop flow)
// =============================================================================
// RELATED FILES
//   - apps/web/docs/src/components/shop/ShopBagView.md     its guide
//   - apps/web/src/app/shop/[slug]/orders/page.js           the page that draws it
//   - apps/web/src/components/market/MyOrdersView.js        exports OrderRow (the same card)
//   - apps/web/src/hooks/useMyOrders.js                     rows + live payment checks
//   - apps/web/src/components/shop/CartProvider.js          this shop's basket
//   - apps/web/src/lib/myOrders.js                          rowsForShop, defaultShopTab, shopTabLabel
//   - apps/web/tests/myOrdersShop.test.mjs                  tests those rules
//
// WHY THIS FILE EXISTS: inside one shop the shopper sees THAT shop's baskets and orders, with clear
//   tabs, without being sent to the marketplace.
// WHY IMPORTANT: a shop owner shares one link; the shopper must stay inside that shop.
// DANGER: showing other shops' orders here would confuse shoppers and leak how they shop elsewhere.
// WHAT IT SOLVES: Real life: "Where is my order from Aminas?" one tap from the shop.
// SYSTEM DESIGN: component layer. Browser storage -> useCart / useMyOrders -> rowsForShop -> cards.
//   No API call except the existing waiting-payment check. Delivered/awaiting-delivery tabs arrive
//   with the order status tracker (owner marks them).
// SYSTEM DESIGN PRINCIPLE: DRY (same OrderRow card), pure rules in lib, thin component.
// RULES: only this shop's rows; open on Baskets when something is unpaid, else on Orders.
// HOW TO USE: <ShopBagView slug={slug} />  inside <CartProvider>.
// REUSE IN FUTURE PROJECTS: any single-vendor store: tabs "To pay" and "My orders".
// WHEN SOMETHING GOES WRONG: empty Orders -> shopper paid on another phone or browser; basket empty
//   -> it was cleared after payment (expected).
// =============================================================================
'use client';

import { useState } from 'react';
import Link from 'next/link';

import { useCart } from './CartProvider';
import BasketLines from './BasketLines';
import { useMyOrders } from '../../hooks/useMyOrders';
import { OrderRow } from '../market/MyOrdersView';
// (Shared board) the same filters, tracker, sections and delivery pop-up as the marketplace orders page
import OrdersBoard from '../market/OrdersBoard';
import { formatKes } from '../../lib/format';
import { itemsLabel } from '../../lib/basketPanel';
import { defaultShopTab, rowsForShop, shopTabLabel } from '../../lib/myOrders';

export default function ShopBagView({ slug }) {
  const { ready: cartReady, count, totalCents } = useCart();
  const { ready: ordersReady, rows, waitingCount, checking, refresh } = useMyOrders();
  // null until the shopper picks a tab; then the rule decides what to open on.
  const [picked, setPicked] = useState(null);

  if (!cartReady || !ordersReady) {
    return <p className="py-10 text-center text-sm text-gray-600">Looking for your things…</p>;
  }

  const mine = rowsForShop(rows, slug);
  const tab = picked || defaultShopTab(count, mine.length);
  const others = rows.length - mine.length;

  const tabs = [
    { key: 'baskets', label: shopTabLabel('Baskets', count) },
    { key: 'orders', label: shopTabLabel('Orders', mine.length) },
  ];

  return (
    <div>
      {/* BIG, VISIBLE TABS: filled when active, outlined when not. */}
      {/* (Week 30 Day 4) the page is now wide (like the marketplace); the two big tabs and the Baskets tab keep their narrow width (max-w-lg) */}
      <div role="tablist" aria-label="Your baskets and orders" className="grid max-w-lg grid-cols-2 gap-2">
        {tabs.map((t) => (
          <button
            key={t.key}
            type="button"
            role="tab"
            aria-selected={tab === t.key}
            onClick={() => setPicked(t.key)}
            className={`h-12 rounded-lg border-2 text-base font-bold transition active:scale-95 ${
              tab === t.key
                ? 'border-brand-navy bg-brand-navy text-white'
                : 'border-brand-navy bg-white text-brand-navy hover:bg-gray-50'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === 'baskets' && (
        // (Week 30 Day 4) the page is wide now. The basket card keeps its own design and takes ONE column of the same grid the order cards use, so it is exactly as wide as an order card.
        <section className="mt-4 grid gap-3 md:grid-cols-2">
          {count === 0 ? (
            <div className="rounded-lg border border-dashed border-gray-300 bg-white p-6 text-center">
              <h2 className="text-base font-semibold text-brand-navy">Nothing waiting to be paid</h2>
              <p className="mt-1 text-sm text-gray-600">Items you add to your basket will wait here.</p>
              <Link href={`/shop/${slug}`} className="mt-4 inline-block rounded-lg bg-brand-orange px-6 py-3 text-sm font-bold text-white hover:bg-brand-orange-dark">
                Keep shopping
              </Link>
            </div>
          ) : (
            <div className="rounded-lg border border-gray-200 bg-white p-4">
              <h2 className="text-base font-semibold text-brand-navy">Not paid yet</h2>
              <BasketLines foldAfter={3} className="mt-1" />
              <div className="mt-2 flex items-center justify-between border-t border-gray-200 pt-3">
                <span className="text-sm text-gray-600">Total ({itemsLabel(count)})</span>
                <span className="text-xl font-bold text-brand-navy">{formatKes(totalCents)}</span>
              </div>
              <Link href={`/shop/${slug}/checkout`} className="mt-3 flex h-14 w-full items-center justify-center rounded-lg bg-brand-orange text-base font-bold text-white hover:bg-brand-orange-dark active:scale-95">
                Pay {formatKes(totalCents)} with M-Pesa
              </Link>
            </div>
          )}
        </section>
      )}

      {tab === 'orders' && (
        <section className="mt-4">
          {waitingCount > 0 && (
            <p className="mb-3 flex items-center justify-between gap-3 text-xs text-gray-600">
              <span>{checking ? 'Checking your payments…' : 'We check waiting payments every few seconds.'}</span>
              <button type="button" onClick={refresh} disabled={checking} className="font-semibold text-brand-orange-dark underline disabled:opacity-50">Check now</button>
            </p>
          )}
          {mine.length === 0 ? (
            <div className="rounded-lg border border-dashed border-gray-300 bg-white p-6 text-center">
              <h2 className="text-base font-semibold text-brand-navy">No orders yet</h2>
              <p className="mt-1 text-sm text-gray-600">Orders you pay for on this phone will be kept here.</p>
            </div>
          ) : (
            <OrdersBoard rows={mine} Card={OrderRow} />
          )}
          {/* One quiet link, only when orders from other shops exist on this phone. */}
          {others > 0 && (
            <p className="mt-4 text-center text-sm">
              <Link href="/my-orders" className="text-gray-600 underline hover:text-brand-navy">See orders from other shops</Link>
            </p>
          )}
        </section>
      )}
    </div>
  );
}
