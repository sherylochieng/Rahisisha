// =============================================================================
// FILE: apps/web/src/app/(authed)/sales/page.js   (Week 30 Day 5, Sales page)
// =============================================================================
//
// RELATED FILES
//   Guide:    apps/web/docs/src/app/sales.page.md
//   Loading:  apps/web/src/app/(authed)/sales/loading.js (grey boxes while this page waits)
//   Calls:    GET /v1/sales?period=... (apps/api/src/controllers/sales.controller.js) through serverGet
//   Uses:     apps/web/src/lib/salesView.js (words, tabs, bars), apps/web/src/components/owner/StatCard.js,
//             SalesBars.js, BestSellers.js, apps/web/src/lib/serverApi.js (serverGet)
//   Menu:     apps/web/src/components/owner/Sidebar.js (the Sales item)
//   Tested:   apps/web/tests/salesView.test.mjs (the rules); apps/api/tests/sales.happy-path.test.js (the numbers)
//
// WHY THIS FILE EXISTS: the owner's Sales page answers "how did I sell?" for a period she picks: totals, a bar for every day,
//   best sellers and a short What to do list.
// WHY IMPORTANT / DANGER: money numbers. This page draws what the API says and never counts anything itself, so it cannot
//   disagree with the Overview page. If the API fails, serverGet throws, so we never draw a page of fake zeros.
// WHAT IT SOLVES: Amina taps Last 30 days and sees what she sold, what sold best and what needs restocking.
// SYSTEM DESIGN: page layer, a Server Component. Flow:
//   Owner browser -> /sales?period=30d -> this page -> parseSalesParams -> serverGet('/sales?period=30d') -> API -> Postgres RLS
//   -> StatCard / SalesBars / BestSellers. In: the address. Out: HTML. Never: touch the database or the clock, or trust the
//   period word without parseSalesParams (a bad word becomes Last 7 days).
// SYSTEM DESIGN PRINCIPLE: separation of concerns (rules in lib, drawing in components, numbers from the API), DRY (same
//   cards and bars as the Overview), defence in depth (the API checks the word again).
// RULES: tabs are real links (bookmarkable, work without extra code); empty periods show calm words, not NaN.
// HOW TO USE: open /sales, tap a tab. The address changes to /sales?period=today (the default 7 days stays /sales).
// REUSE IN FUTURE PROJECTS: a salon app's "Bookings" report: change the endpoint and the card words; keep the tabs and bars.
// WHEN SOMETHING GOES WRONG: all zeros while Overview shows sales = the period is Today and nothing was paid yet today; page
//   crashes = the API is down (serverGet throws, error.js shows); a tab does nothing = salesHref and PERIOD_TABS disagree.
// =============================================================================

// EXPLAINED PIECE BY PIECE
//   parseSalesParams = reads which tab the owner picked.
//   serverGet        = asks the API (with the login cookie).
//   The page         = header, tabs, three number cards, bars + best sellers, What to do.

import Link from 'next/link';

import { serverGet } from '../../../lib/serverApi';
import StatCard from '../../../components/owner/StatCard';
import SalesBars from '../../../components/owner/SalesBars';
import BestSellers from '../../../components/owner/BestSellers';
// (Week 30 Day 5) SlowSellers = the Selling slowly list; slowSellersView turns the API rows into links
import SlowSellers from '../../../components/owner/SlowSellers';
import {
  PERIOD_TABS, parseSalesParams, salesHref, kes, percentVersusBefore, barView, bestDay, adviceItems, slowSellersView,
} from '../../../lib/salesView';

// searchParams is a Promise in this version of Next.js (the address words, like ?period=30d).
export default async function SalesPage({ searchParams }) {
  // STEP 1: which tab? A bad word becomes Last 7 days (never an error page).
  const { period } = parseSalesParams(await searchParams);

  // STEP 2: the numbers. The API does all the counting. While we wait, loading.js shows grey boxes.
  const sales = await serverGet(`/sales?period=${period}`);

  // STEP 3: the small sentences and the bar shapes, from the pure rules.
  const compare = percentVersusBefore(period, sales.salesCents, sales.previousSalesCents);
  const best = bestDay(sales.days);
  const advice = adviceItems(sales.attention);
  const periodLabel = PERIOD_TABS.find((t) => t.value === period)?.label ?? '';

  return (
    <div className="space-y-6">
      {/* HEADER */}
      <div>
        <h1 className="font-display text-2xl font-bold text-brand-navy">Sales</h1>
        <p className="mt-0.5 text-sm text-gray-500">Money that came in, and what sold. Only paid orders are counted.</p>
      </div>

      {/* THE FOUR TABS. Real links; the lit one is orange. One line that scrolls sideways on a small phone. */}
      <nav aria-label="Choose a period" className="flex gap-2 overflow-x-auto whitespace-nowrap">
        {PERIOD_TABS.map((tab) => (
          <Link
            key={tab.value}
            href={salesHref(tab.value)}
            aria-current={tab.value === period ? 'page' : undefined}
            className={`shrink-0 rounded-full border px-4 py-2 text-sm font-medium ${
              tab.value === period
                ? 'border-brand-orange bg-brand-orange text-white'
                : 'border-gray-300 bg-white text-brand-navy hover:bg-gray-50'
            }`}
          >
            {tab.label}
          </Link>
        ))}
      </nav>

      {/* THREE NUMBER CARDS */}
      <section aria-label={`Sales summary, ${periodLabel}`} className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <StatCard label="Total sales" value={kes(sales.salesCents)} hint={compare.text} hintTone={compare.tone} />
        <StatCard
          label="Orders"
          value={String(sales.orders)}
          hint={sales.orders === 0 ? 'No paid orders in this period' : 'Paid orders'}
          href="/orders"
        />
        <StatCard
          label="Average order"
          value={kes(sales.averageCents)}
          hint={sales.orders === 0 ? 'Appears after your first sale' : 'What one buyer spends'}
        />
      </section>

      {/* THE BARS, full width (Best sellers and Selling slowly sit side by side underneath, Week 30 Day 5) */}
      <div className="grid gap-3">
        <div className="rounded-2xl border border-gray-100 bg-white p-4 shadow-sm">
          <h2 className="font-display text-base font-bold text-brand-navy">Sales each day</h2>
          <div className="mt-3">
            <SalesBars bars={barView(sales.days)} height={150} summary={`Sales each day, ${periodLabel}`} />
          </div>
          <p className="mt-3 text-xs text-gray-500">
            {best ? (
              <>Best day: <strong className="text-brand-navy">{best.name}, {kes(best.salesCents)}</strong></>
            ) : (
              'No sales in this period yet.'
            )}
          </p>
        </div>
      </div>

      {/* BEST SELLERS (what to restock) AND SELLING SLOWLY (what to look at). id lets the What to do button jump here. */}
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="rounded-2xl border border-gray-100 bg-white p-4 shadow-sm">
          <h2 className="font-display text-base font-bold text-brand-navy">Best sellers</h2>
          <div className="mt-2">
            <BestSellers items={sales.bestSellers} showMoney />
          </div>
        </div>

        <div id="selling-slowly" className="scroll-mt-4 rounded-2xl border border-gray-100 bg-white p-4 shadow-sm">
          <h2 className="font-display text-base font-bold text-brand-navy">Selling slowly</h2>
          <p className="mt-0.5 text-xs text-gray-500">Least sold in this period. Tap a product to open it.</p>
          <div className="mt-2">
            <SlowSellers rows={slowSellersView(sales.slowSellers)} />
          </div>
        </div>
      </div>

      {/* WHAT TO DO: only the things that need the owner. Nothing is drawn when all is well. */}
      {advice.length > 0 && (
        <div className="rounded-2xl border border-brand-orange bg-orange-50 p-4 shadow-sm">
          <h2 className="font-display text-base font-bold text-brand-navy">What to do</h2>
          <ul className="mt-2 divide-y divide-orange-100">
            {advice.map((item) => (
              <li key={item.key} className="flex items-center justify-between gap-3 py-2 text-sm text-gray-800">
                <span>{item.text}</span>
                <Link
                  href={item.href}
                  className="shrink-0 rounded-lg border border-brand-orange bg-white px-3 py-1.5 text-xs font-semibold text-brand-orange hover:bg-orange-50"
                >
                  {item.button}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
