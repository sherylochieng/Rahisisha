// =============================================================================
// (authed)/dashboard/page.js — the dashboard home: the owner's morning summary
// =============================================================================
//
// WHY THIS FILE EXISTS:
// - The first screen after login. It answers three questions at a glance:
//     1. How many orders came in today?
//     2. How much money is in my wallet?
//     3. What are my newest products?
//
// WHY IMPORTANT:
// - It is the first thing every owner sees. If it is wrong, or shows another
//   shop's numbers, the owner stops trusting the product
//
// DANGER (if this file does not exist):
// - /dashboard has nothing to show, or shows made-up numbers
//
// WHAT IT SOLVES:
// - Real numbers from the API, drawn on the server, for the logged-in shop only
//
// SYSTEM DESIGN PRINCIPLE: The page never touches the database
// - It calls GET /v1/dashboard through serverGet. The API answers through the
//   tenant-scoped connection (req.db), so only this shop's rows come back
// - This is a Server Component: the page is drawn on the server and the
//   browser receives finished HTML. No data fetching code shipped to the browser
//
// RULES:
// - No 'use client' here. This page reads private data on the server
// - Never call the database or pool from this file. Only serverGet
// - Money arrives in whole cents. Turn it into KES only for DISPLAY
// - If the API fails, serverGet THROWS, so we never draw a page of zeros that
//   look real
// - Empty lists use the shared <EmptyState>. Never leave a blank box
//
// PRACTICAL EXAMPLES:
// - New shop:      Orders 0, Wallet KES 0.00, "No products yet"
// - Busy shop:     Orders 7, Wallet KES 3,500.00, five newest products
//
// WHERE YOU WILL USE THIS IN FUTURE PROJECTS:
// - Any dashboard home: fetch one summary on the server, draw cards
//
// TRADEOFFS:
// + Simple, fast first paint, no client-side fetching
// - Numbers are fixed at page load; refresh to update (live updates come later)
//
// HOW TO USE:
// - Open /dashboard while logged in. The (authed) layout runs the login check
//
// -----------------------------------------------------------------------------
// THE STORY: BEFORE AND AFTER (Week 28 Weekend, Task 3)
// -----------------------------------------------------------------------------
//   BEFORE (how we first designed it)
//     - The empty "latest products" message was a plain <p> written by hand
//       inside this page.
//     - While the API answered, the page was a blank white screen.
//
//   WHY WE CHANGED IT
//     The weekend assignment asked for loading states and empty states on
//     the existing pages (no new features). A brand-new shop sees an empty
//     list on its very first visit, so this is the first impression of every
//     new customer.
//
//   AFTER (how it works now)
//     1. The empty message uses the shared <EmptyState> (same words, a
//        dashed "slot waiting to be filled" look, and screen reader support).
//     2. A new file next to this one, loading.js, shows grey placeholder
//        boxes while this page waits for the API. Next.js uses it by itself.
//        THIS file needs no loading code at all.
//     3. The status tag markup is written out in full (one `>` was missing
//        in the copy we pasted, and is correct here).
//     The numbers, the cards and the product list did NOT change.
// =============================================================================

// serverGet: calls the API with the visitor's login cookie
// =============================================================================
// UPDATE (Week 31 Day 1, Batch C3: profit and best earners): the bottom row now holds Best sellers next to a new Best earners card
// (this month's profit, margin and the top five earners). The page fetches /sales/profit with profitPath(); if that request fails it
// becomes null (.catch) and the card says "not available" while the rest of Overview still opens. The shop link card moved to its
// own row below. See BestEarners.js, profitView.js and tests/bestEarnersLayout.test.mjs. Nothing else was removed.
// =============================================================================

import { serverGet } from '../../../lib/serverApi';

// ✅ AFTER (NEW): the shared "nothing here yet" box
// ❌ BEFORE: no import. The empty message was a <p> written further down.
import EmptyState from '../../../components/shared/EmptyState';

// Week 29 Day 4 follow-up: the shop link card (Open, Copy, Share)
import ShopLinkCard from '../../../components/owner/ShopLinkCard';
// (Batch 4c-3b) the "Needs restocking" number card
import RestockCard from '../../../components/owner/RestockCard';
// buildShopUrl: turns the shop word into the full public address
import { buildShopUrl } from '../../../lib/shopUrl';
// requireSession: gives us the logged-in shop (its name and address word)
import { requireSession } from '../../../lib/session';
// headers: lets the server see the address the owner is using (for the port)
import { headers } from 'next/headers';

// (Week 30 Day 5, Overview) the page is now the Overview: sales, customers and waiting work at a glance.
// Link = the Add product button and the cards that open other pages.
import Link from 'next/link';
// StatCard = one small number card; SalesBars = the week chart; BestSellers = the top products list
import StatCard from '../../../components/owner/StatCard';
// productsHref = the one place that builds /products?... addresses (here: the list searched for a product's name)
import { productsHref } from '../../../lib/productsHref';
import SalesBars from '../../../components/owner/SalesBars';
import BestSellers from '../../../components/owner/BestSellers';
import BestEarners from '../../../components/owner/BestEarners';   // (Week 31 Day 1, Batch C3) profit and best earners
import { profitPath } from '../../../lib/profitView';
// The words and maths for the cards (money, "more than yesterday", bars, customers). Pure, tested in tests/salesView.test.mjs.
import {
  kes, moreThanYesterday, barView, customersView, waitingOrdersHint, waitingRepliesHint,
} from '../../../lib/salesView';

// -----------------------------------------------------------------------------
// formatKes — turn whole cents into a readable KES amount for display only
//   350000 -> "KES 3,500.00"
// -----------------------------------------------------------------------------
function formatKes(cents) {
  const kes = cents / 100;
  return 'KES ' + kes.toLocaleString('en-KE', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

// STATUS_STYLES: the little colour tag next to each product
const STATUS_STYLES = {
  active:   'bg-green-100 text-green-700',
  draft:    'bg-gray-100 text-gray-600',
  archived: 'bg-amber-100 text-amber-700',
};

// -----------------------------------------------------------------------------
// DashboardPage — a Server Component. "async" lets us await data right here
// -----------------------------------------------------------------------------
export default async function DashboardPage() {
  
  // STEP 1: ask the API for the morning summary.
  // Returns { ordersToday, balanceCents, latestProducts }
  // While we wait here, Next.js shows loading.js (the grey placeholder boxes)
  // (Week 30 Day 5, Overview) The API now also sends salesToday, week, bestSellers, customers, ordersWaiting, waitingReplies
  // and shop. Each has a safe default, so an older API still draws a calm page of zeros instead of crashing.
  // ordersToday (all orders made today, paid or not) is no longer shown: the Sales today card counts PAID orders only,
  // which is what the owner means by "my orders today".
  const {
    balanceCents, latestProducts, stockAttention,
    salesToday = { salesCents: 0, orders: 0, yesterdayCents: 0 },
    week = { salesCents: 0, orders: 0, days: [] },
    bestSellers = [],
    customers,
    ordersWaiting = 0,
    waitingReplies = 0,
    shop = { onMarketplace: false },
  } = await serverGet('/dashboard');
  // (Batch 4c-3b) stockAttention is { low, soldOut }. The `?? {}` keeps the page working even if the
  // API is an older version that does not send it yet (the card then says "All stocked up").
  const { low = 0, soldOut = 0 } = stockAttention ?? {};

  // (Week 31 Day 1, Batch C3) PROFIT for the Best earners card: this month, the best five. If this request fails for any reason
  // (for example the API is still deploying) the card says "not available" and the rest of Overview still opens.
  const profit = await serverGet(profitPath()).catch(() => null);

  // STEP 1b (Week 29 Day 4 follow-up): build the shop's public link.
  // The shop word comes from the login session, never from the visitor.
  // If the word looks wrong, buildShopUrl returns null and the card is hidden
  const { tenant } = await requireSession();
  const host = (await headers()).get('host');
  const shopUrl = buildShopUrl({
    slug: tenant.slug,
    host,
    rootDomain: process.env.ROOT_DOMAIN,
  });

  // STEP 2: draw the page
  return (
    <div className="space-y-6">

      {/* (Week 30 Day 5, Overview) HEADER: the title on the left; Add product and View my shop on the right, like the
          Products page. flex-wrap drops the buttons under the title on a phone. View my shop shows only if the address
          could be built. */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold text-brand-navy">Overview</h1>
          <p className="mt-0.5 text-sm text-gray-500">How your shop is doing, at a glance</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link
            href="/products/new"
            className="rounded-lg bg-brand-orange px-4 py-2 text-sm font-semibold text-white hover:opacity-90"
          >
            Add product
          </Link>
          {shopUrl && (
            <a
              href={shopUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm font-semibold text-brand-navy hover:bg-gray-50"
            >
              View my shop
            </a>
          )}
        </div>
      </div>

      {/* TOP ROW: four cards. Sales today (with the comparison), Orders waiting (soft orange when something needs packing),
          Customers, Wallet balance. Two per row on a phone, four on a computer. */}
      <section aria-label="Your shop today" className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard
          label="Sales today"
          value={kes(salesToday.salesCents)}
          hint={moreThanYesterday(salesToday.salesCents, salesToday.yesterdayCents).text}
          hintTone={moreThanYesterday(salesToday.salesCents, salesToday.yesterdayCents).tone}
          href="/sales?period=today"
        />
        <StatCard
          label="Orders waiting for you"
          value={String(ordersWaiting)}
          hint={waitingOrdersHint(ordersWaiting)}
          tone={ordersWaiting > 0 ? 'attention' : 'plain'}
          href="/orders"
        />
        <StatCard
          label="Customers"
          value={customersView(customers).value}
          note={customersView(customers).note}
          hint={customersView(customers).hint}
        />
        <StatCard label="Wallet balance" value={formatKes(balanceCents)} hint="Money you can withdraw" href="/wallet" />
      </section>

      {/* MIDDLE: the week bars on the left (two thirds); on the right Messages, Needs restocking and Your shop. */}
      <div className="grid gap-3 lg:grid-cols-3">
        <div className="rounded-2xl border border-gray-100 bg-white p-4 shadow-sm lg:col-span-2">
          <h2 className="font-display text-base font-bold text-brand-navy">Sales this week</h2>
          <div className="mt-3">
            <SalesBars bars={barView(week.days)} summary="Sales for the last 7 days, one bar for each day" />
          </div>
          <p className="mt-3 text-xs text-gray-500">
            Total this week: <strong className="text-brand-navy">{kes(week.salesCents)}</strong> from {week.orders}{' '}
            {week.orders === 1 ? 'order' : 'orders'}.{' '}
            <Link href="/sales" className="font-semibold text-brand-orange hover:underline">See all sales</Link>
          </p>
        </div>

        <div className="grid gap-3">
          {/* Messages: open chats where the customer spoke last. Opens the Inbox. */}
          <StatCard
            label="Messages"
            value={String(waitingReplies)}
            note="waiting"
            hint={waitingRepliesHint(waitingReplies)}
            tone={waitingReplies > 0 ? 'attention' : 'plain'}
            href="/inbox"
          />
          {/* Needs restocking: the card we already had. */}
          <RestockCard low={low} soldOut={soldOut} />
          {/* Your shop: is it on the marketplace? Opens Shop profile, where it is changed. */}
          <StatCard
            label="Your shop"
            value={shop.onMarketplace ? 'On the marketplace' : 'Not on the marketplace'}
            hint="Change this in Shop profile"
            href="/shop-profile"
          />
        </div>
      </div>

      {/* BOTTOM ROW: best sellers this week, and the shop link (Copy link, WhatsApp, Share, Open: the card we already had). */}
      {/* (Week 31 Day 1, Batch C3) Best earners now sits NEXT TO Best sellers (what sells most beside what earns most); the shop link card
          moves to its own row below. Before: Best sellers and the shop link card shared this row. */}
      <div className="grid gap-3 lg:grid-cols-2">
        <div className="rounded-2xl border border-gray-100 bg-white p-4 shadow-sm">
          <h2 className="font-display text-base font-bold text-brand-navy">Best sellers this week</h2>
          <div className="mt-2">
            <BestSellers items={bestSellers} emptyText="Your best sellers appear here after your first paid order." />
          </div>
        </div>
        <BestEarners profit={profit} />
      </div>
      {/* Hidden if the link could not be built */}
      {shopUrl && <ShopLinkCard url={shopUrl} shopName={tenant.name} showOpen={false} />}

      {/* BOTTOM: the five newest products */}
      <div className="bg-white rounded-2xl border border-gray-100 p-6">
        <h2 className="font-display text-lg font-bold text-brand-navy">Latest products</h2>

        {/* No products yet: the shared EmptyState instead of an empty box.
            mt-4 keeps the same gap under the heading as before.

            ❌ BEFORE: a plain paragraph written by hand right here:
              <p className="mt-4 text-sm text-gray-500">
                No products yet. Add your first product to see it here.
              </p>
            ✅ AFTER: same words, split into a title and a hint, in the
            shared box (dashed outline, role="status" for screen readers). */}
        {latestProducts.length === 0 ? (
          <EmptyState
            className="mt-4"
            title="No products yet"
            message="Add your first product to see it here."
          />
        ) : (
          <ul className="mt-4 divide-y divide-gray-100">
            {latestProducts.map((product) => (
              <li key={product.id}>
                {/* (Week 30 Day 5) The whole row is now a link to the Products list searched for that product (where it is listed, with its Edit button),
                    with a faint grey background on hover and an arrow so it does not look stuck.
                    Before: <li className="py-3 flex items-center justify-between"> with no link. */}
                <Link
                  href={productsHref({ q: product.name })}
                  className="flex items-center justify-between gap-3 rounded-lg px-2 py-3 transition hover:bg-gray-50"
                >
                  {/* Left: name and price */}
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-brand-navy">{product.name}</p>
                    <p className="text-xs text-gray-500">{formatKes(product.price_cents)}</p>
                  </div>

                  {/* Right: status tag (draft, active or archived) and the arrow */}
                  <span className="flex shrink-0 items-center gap-2">
                    <span
                      className={`text-xs font-medium rounded-full px-2.5 py-1 ${
                        STATUS_STYLES[product.status] || STATUS_STYLES.draft
                      }`}
                    >
                      {product.status}
                    </span>
                    <span aria-hidden="true" className="text-gray-400">&rsaquo;</span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}

// =============================================================================
// ADDED IN BATCH 4c-3b (Week 30 Day 3): THE "NEEDS RESTOCKING" CARD
// =============================================================================
// stockAttention : the fourth answer from GET /v1/dashboard (Batch 4c-3a): { low, soldOut }.
// <RestockCard /> : a third number card beside "Today's orders" and "Wallet balance"; tapping it
//     opens the Products list. "All stocked up" when both numbers are 0.
// lg:grid-cols-3  : three cards in a row on a laptop; two on a tablet (sm); stacked on a phone.
// Nothing removed: the two original cards, the shop link card and the latest products are as before.
