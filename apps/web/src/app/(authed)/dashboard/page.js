// =============================================================================
// (authed)/dashboard/page.js — the dashboard home: the owner's morning summary
// FILE: apps/web/src/app/(authed)/dashboard/page.js
// ALSO RELATED (Week 31 Day 4): the fourth tile is Money received (or the Wallet tile when the shop has wallet lines), from GET /v1/dashboard receivedWeek and hasWallet (apps/api/src/services/paymentsSummary.service.js).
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

// =============================================================================
// UPDATE (Week 31 Day 1, Overview in the shared look, "Option A"): nothing moved and no data changed; only the LOOK. Every card now
// uses the same pieces as Stock and Products: <PageHeader> for the title row, <StatTile> for number cards (grey name, orange number,
// coloured tags), <SectionCard> for titled boxes (grey-200 border, no shadow), <TagPill> for the product status and the "This month"
// tag, and <ColumnHeaderBar> for the grey title bars above the lists. The words of the tags come from lib/overviewView.js (tested).
// BEFORE: the old <StatCard> (navy numbers, shadow cards) and a hand-written status colour map (STATUS_STYLES, kept below as a comment).
// A page of its own for "Needs you today" is a LATER step, mockup first. Tested in tests/overviewLayout.test.mjs. Nothing else removed.
//
// WHY IT IS USED
//   The owner's home page. It is called whenever the owner opens the screen or the request this file serves; without it the owner would see nothing or the old behaviour.
//
// DECISIONS
//   Kept as one small file with one job (separation of concerns) and shared helpers instead of copied logic (DRY); changed additively in Week 31 Day 4.
//
// WHERE USED
//   See RELATED FILES at the top of this file; the app wires it in through its normal import or route.
//
// EXPLAINED PIECE BY PIECE
//   Read the comment above each block of code in this file: each says what the piece does, why it exists and what could go wrong, in plain words.
//
// REUSE IN FUTURE PROJECTS
//   A salon booking app or a school fee tracker can copy this shape: keep the rule in one shared helper, keep this file thin, and rename the shop words. First test to run: the matching test file.
//
// WHEN SOMETHING GOES WRONG
//   Symptom: the screen or number looks wrong. Cause: usually the data this file reads or a shared helper it calls. Look at RELATED FILES, run the matching test, fix the shared helper, not a copy.
//
// RELATED FILES
//   apps/web/docs/src/app/dashboard.page.md  its guide
//   apps/api/src/controllers/dashboard.controller.js  the API this page reads
//
// UPDATE (Week 31 Day 4, Interest and visits)
//   A row of four small tiles (Visits, WhatsApp taps, Calls, Orders this week) sits under the top tiles, each opening apps/web/src/app/(authed)/reports/interest/page.js. Numbers come from apps/web/src/lib/interestView.js interestOverviewTiles. If the request fails the row is hidden. Nothing was removed.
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
// (Week 31 Day 1) StatCard is no longer used on Overview (it still serves the Sales page): import StatCard from '../../../components/owner/StatCard';
// The shared look (same pieces as Stock and Products)
import PageHeader from '../../../components/shared/PageHeader';
import StatTile from '../../../components/shared/StatTile';
import SectionCard from '../../../components/shared/SectionCard';
import TagPill from '../../../components/shared/TagPill';
import ColumnHeaderBar from '../../../components/shared/ColumnHeaderBar';
// The words and colours of the tags and the grey title bars (pure, tested in tests/overviewView.test.mjs)
import { productStatusTag, waitingTag, BAR_GRID, SELLERS_COLUMNS, LATEST_COLUMNS } from '../../../lib/overviewView';
// productsHref = the one place that builds /products?... addresses (here: the list searched for a product's name)
import { productsHref } from '../../../lib/productsHref';
import SalesBars from '../../../components/owner/SalesBars';
import BestSellers from '../../../components/owner/BestSellers';
import BestEarners from '../../../components/owner/BestEarners';   // (Week 31 Day 1, Batch C3) profit and best earners
import { profitPath } from '../../../lib/profitView';
import { INTEREST_OVERVIEW_PATH, interestOverviewTiles } from '../../../lib/interestView';   // (Week 31 Day 4, Interest and visits)
// (Week 31 Day 1) the blue "things need you today" line that opens the Today page
import { TODAY_API_PATH, needYouLine } from '../../../lib/todayView';
import { waitingPaymentLine } from '../../../lib/ownerOrdersView';
import { THEME } from '../../../lib/theme';
// (Week 31 Day 2, Setup checklist) the share card that remembers a share (it ticks "Share your shop link"). The setup line itself is drawn by the layout.
import TrackedShopLinkCard from '../../../components/owner/TrackedShopLinkCard';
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

// (Week 31 Day 1) STATUS_STYLES is replaced by productStatusTag() in lib/overviewView.js (one tested place). Kept here for reference:
// // STATUS_STYLES: the little colour tag next to each product
// const STATUS_STYLES = {
//   active:   'bg-green-100 text-green-700',
//   draft:    'bg-gray-100 text-gray-600',
//   archived: 'bg-amber-100 text-amber-700',
// };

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
    // (Week 31 Day 4) money received this week (same figure as the Payments card) and whether this shop has any wallet lines.
    receivedWeek = { cents: 0, orders: 0 },
    hasWallet = false,
  } = await serverGet('/dashboard');
  // (Batch 4c-3b) stockAttention is { low, soldOut }. The `?? {}` keeps the page working even if the
  // API is an older version that does not send it yet (the card then says "All stocked up").
  const { low = 0, soldOut = 0 } = stockAttention ?? {};

  // (Week 31 Day 1, Batch C3) PROFIT for the Best earners card: this month, the best five. If this request fails for any reason
  // (for example the API is still deploying) the card says "not available" and the rest of Overview still opens.
  const profit = await serverGet(profitPath()).catch(() => null);

  // (Week 31 Day 4, Interest and visits) this week's visits and taps. If the request fails the row is simply hidden (never wrong zeros).
  const interestTiles = interestOverviewTiles(await serverGet(INTEREST_OVERVIEW_PATH).catch(() => null));

  // (Week 31 Day 1) How many things need the owner today (for the blue line under the title). null on failure = no line, page still opens.
  const needYou = needYouLine((await serverGet(TODAY_API_PATH).catch(() => null))?.counts);

  // (Week 31 Day 3, How customers buy) orders waiting for the owner to confirm a till / paybill / number payment. null on failure = no line, page still opens.
  const waitingPay = waitingPaymentLine((await serverGet('/orders/overview').catch(() => null))?.waiting);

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

  // STEP 2: draw the page (Week 31 Day 1: same layout as before, now in the shared look)
  return (
    <div className="space-y-6">

      {/* HEADER: the title on the left; Add product and View my shop on the right, like the Products page.
          PageHeader (shared) draws the title row and wraps the buttons under the title on a phone. */}
      <PageHeader title="Overview" subtitle="How your shop is doing, at a glance">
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
      </PageHeader>

      {/* (Week 31 Day 3) The amber line: only when orders wait for you to confirm a payment. It opens Orders on the Waiting tab. */}
      {waitingPay && (
        <Link href={waitingPay.href} className="flex items-center justify-between gap-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
          <span className="font-semibold">{waitingPay.text}</span>
          <span className="shrink-0 font-bold text-amber-700 underline">{waitingPay.linkText}</span>
        </Link>
      )}

      {/* (Week 31 Day 1) The blue line: only when something needs the owner. It opens the Today page. */}
      {needYou && (
        <Link href={needYou.href} className={`flex items-center justify-between gap-3 rounded-b-xl px-4 py-3 text-sm text-blue-900 ${THEME.panel}`}>
          <span className="font-semibold">{needYou.text}</span>
          <span className="shrink-0 font-bold text-blue-700 underline">{needYou.linkText}</span>
        </Link>
      )}

      {/* TOP ROW: four number tiles. Sales today (with the comparison), Orders waiting (lit soft orange with a "Needs packing" tag
          when something waits), Customers, Wallet balance. Two per row on a phone, four on a computer. */}
      <section aria-label="Your shop today" className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatTile
          label="Sales today"
          value={kes(salesToday.salesCents)}
          hint={moreThanYesterday(salesToday.salesCents, salesToday.yesterdayCents).text}
          hintTone={moreThanYesterday(salesToday.salesCents, salesToday.yesterdayCents).tone}
          href="/sales?period=today"
        />
        <StatTile
          label="Orders waiting for you"
          value={String(ordersWaiting)}
          hint={waitingOrdersHint(ordersWaiting)}
          tags={[waitingTag(ordersWaiting, 'Needs packing')].filter(Boolean)}
          tone={ordersWaiting > 0 ? 'attention' : 'plain'}
          href="/orders"
        />
        <StatTile
          label="Customers"
          value={customersView(customers).value}
          note={customersView(customers).note}
          hint={customersView(customers).hint}
        />
        {/* (Week 31 Day 4) Shops that take payment to their own till have no wallet lines, so a Wallet balance of KES 0 would read as "I earned nothing". They see Money received instead; shops with wallet lines keep the Wallet tile. */}
        {hasWallet ? (
          <StatTile label="Wallet balance" value={formatKes(balanceCents)} hint="Money you can withdraw" href="/wallet" />
        ) : (
          <StatTile label="Money received" value={kes(receivedWeek.cents)} hint={`${receivedWeek.orders} paid ${receivedWeek.orders === 1 ? 'order' : 'orders'} this week`} href="/payments?view=orders" />
        )}
      </section>

      {/* (Week 31 Day 4, Interest and visits) A small row under the top tiles: this week's visits, WhatsApp taps, calls and orders. Each tile opens the full report. */}
      {interestTiles && (
        <section aria-label="Interest this week" className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          {interestTiles.map((t) => (
            <StatTile key={t.label} label={`${t.label} this week`} value={t.value} hint={t.hint} href={t.href} />
          ))}
        </section>
      )}

      {/* MIDDLE: the week bars on the left (two thirds); on the right Messages, Needs restocking and Your shop. */}
      <div className="grid gap-3 lg:grid-cols-3">
        <SectionCard title="Sales this week" className="lg:col-span-2">
          <SalesBars bars={barView(week.days)} summary="Sales for the last 7 days, one bar for each day" />
          <p className="mt-3 text-xs text-gray-500">
            Total this week: <strong className="text-brand-navy">{kes(week.salesCents)}</strong> from {week.orders}{' '}
            {week.orders === 1 ? 'order' : 'orders'}.{' '}
            <Link href="/sales" className="font-semibold text-brand-orange hover:underline">See all sales</Link>
          </p>
        </SectionCard>

        <div className="grid gap-3">
          {/* Messages: open chats where the customer spoke last. Opens the Inbox. */}
          <StatTile
            label="Messages"
            value={String(waitingReplies)}
            note="waiting"
            hint={waitingRepliesHint(waitingReplies)}
            tags={[waitingTag(waitingReplies, 'Reply needed')].filter(Boolean)}
            tone={waitingReplies > 0 ? 'attention' : 'plain'}
            href="/inbox"
          />
          {/* Needs restocking: the same card, now built on StatTile. */}
          <RestockCard low={low} soldOut={soldOut} />
          {/* (Week 31 Day 2) Stock report: how much money is in your stock. Opens the report. */}
          <StatTile label="Stock report" value="See your stock in money" hint="Cost, selling value and slow stock" href="/reports/stock" />
          {/* Your shop: is it on the marketplace? Opens Shop profile, where it is changed. */}
          <StatTile
            label="Your shop"
            value={shop.onMarketplace ? 'On the marketplace' : 'Not on the marketplace'}
            hint="Change this in Shop profile"
            href="/shop-profile"
          />
        </div>
      </div>

      {/* BOTTOM ROW: best sellers this week, and best earners this month (Batch C3), side by side. */}
      <div className="grid gap-3 lg:grid-cols-2">
        <SectionCard title="Best sellers" aside={<TagPill tag={{ text: 'This week', tone: 'blue' }} />}>
          <ColumnHeaderBar columns={SELLERS_COLUMNS} gridClass={BAR_GRID} />
          <div className="mt-1">
            <BestSellers items={bestSellers} emptyText="Your best sellers appear here after your first paid order." />
          </div>
        </SectionCard>
        <BestEarners profit={profit} />
      </div>

      {/* The shop link card (Copy link, WhatsApp, Share). Hidden if the link could not be built. */}
      {shopUrl && <TrackedShopLinkCard url={shopUrl} shopName={tenant.name} showOpen={false} />}

      {/* BOTTOM: the five newest products. The status is now a coloured tag (Active green, Draft grey, Archived amber). */}
      <SectionCard title="Latest products">
        {/* No products yet: the shared EmptyState instead of an empty box. */}
        {latestProducts.length === 0 ? (
          <EmptyState title="No products yet" message="Add your first product to see it here." />
        ) : (
          <>
            <ColumnHeaderBar columns={LATEST_COLUMNS} gridClass={BAR_GRID} />
            <ul className="mt-1 divide-y divide-gray-100">
              {latestProducts.map((product) => (
                <li key={product.id}>
                  {/* The whole row links to the Products list searched for that product (where it is listed, with its Edit button). */}
                  <Link
                    href={productsHref({ q: product.name })}
                    className="flex items-center justify-between gap-3 rounded-lg px-2 py-3 transition hover:bg-gray-50"
                  >
                    {/* Left: name and price */}
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-brand-navy">{product.name}</p>
                      <p className="text-xs text-gray-500">{formatKes(product.price_cents)}</p>
                    </div>
                    {/* Right: the status tag and the arrow */}
                    <span className="flex shrink-0 items-center gap-2">
                      <TagPill tag={productStatusTag(product.status)} />
                      <span aria-hidden="true" className="text-gray-400">&rsaquo;</span>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </>
        )}
      </SectionCard>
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
