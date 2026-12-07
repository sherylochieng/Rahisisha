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
//   (Week 31 Day 1) Also: apps/web/src/lib/salesProductsView.js (table words, Profit tile), components/owner/SalesToolbar.js and
//             SalesProductRow.js, shared PageHeader, StatTile, SectionCard, ColumnHeaderBar, EmptyState, FilterPills-free Pagination;
//             calls GET /v1/sales/products through serverGet; tested by apps/web/tests/salesProductsView.test.mjs and salesLayout.test.mjs.
//   Tested:   apps/web/tests/salesView.test.mjs (the rules); apps/api/tests/sales.happy-path.test.js (the numbers)
//
// UPDATE (Week 31 Day 1, Sales page option B): the page now uses the shared look (PageHeader, four StatTiles incl. Profit, SectionCards), has an
//   All time tab, and a "What sold" products table with search, sort, category and page numbers. The bars, Selling slowly and What to do
//   stay. Best sellers was first moved into the table, then PUT BACK the same day (the owner wanted both): it sits beside Selling slowly,
//   as before. The "See the list" button is now a plain anchor so the jump to Selling slowly always works. Added or adjusted, nothing removed.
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
import PageHeader from '../../../components/shared/PageHeader';
import StatTile from '../../../components/shared/StatTile';
import SectionCard from '../../../components/shared/SectionCard';
import ColumnHeaderBar from '../../../components/shared/ColumnHeaderBar';
import EmptyState from '../../../components/shared/EmptyState';
import Pagination from '../../../components/shared/Pagination';
import BestSellers from '../../../components/owner/BestSellers';
import SalesBars from '../../../components/owner/SalesBars';
import SalesToolbar from '../../../components/owner/SalesToolbar';
import SalesProductRow from '../../../components/owner/SalesProductRow';
// (Week 30 Day 5) SlowSellers = the Selling slowly list; slowSellersView turns the API rows into links
import SlowSellers from '../../../components/owner/SlowSellers';
import {
  PERIOD_TABS, kes, percentVersusBefore, barView, bestDay, adviceItems, slowSellersView,
} from '../../../lib/salesView';
import {
  parseSalesPageParams, salesPageHref, salesTabHref, salesProductsApiPath, salesProductRows, salesProfitTile, missingCostNote,
  barsTitle, salesTableEmpty, SALES_TABLE_COLUMNS, SALES_TABLE_GRID,
} from '../../../lib/salesProductsView';

// ADVICE_BUTTON: the look of the small button in the What to do box (one place for the link and the anchor).
const ADVICE_BUTTON = 'shrink-0 rounded-lg border border-brand-orange bg-white px-3 py-1.5 text-xs font-semibold text-brand-orange hover:bg-orange-50';

// searchParams is a Promise in this version of Next.js (the address words, like ?period=30d&sort=profit).
export default async function SalesPage({ searchParams }) {
  // STEP 1: every address word, made safe (a bad word becomes its default, never an error page).
  const params = parseSalesPageParams(await searchParams);
  const { period } = params;

  // STEP 2: the numbers. The API does all the counting. Both questions are asked at once; while we wait, loading.js shows grey boxes.
  const [sales, products] = await Promise.all([
    serverGet(`/sales?period=${period}`),
    serverGet(salesProductsApiPath(params)),
  ]);

  // STEP 3: the small sentences and the shapes, from the pure rules.
  const compare = percentVersusBefore(period, sales.salesCents, sales.previousSalesCents);
  const best = bestDay(sales.days);
  const advice = adviceItems(sales.attention);
  const periodLabel = PERIOD_TABS.find((t) => t.value === period)?.label ?? '';
  const profitTile = salesProfitTile(sales.profit);
  const rows = salesProductRows(products?.items);
  const list = products?.list ?? { total: 0, page: 1, pages: 1, pageSize: 20 };
  const categories = products?.categories ?? [];
  const costNote = missingCostNote(sales.profit);

  return (
    <div className="space-y-6">
      <PageHeader title="Sales" subtitle="Money that came in, and what sold. Only paid orders are counted." />

      {/* THE PERIOD TABS. Real links; the lit one is orange. One line that scrolls sideways on a small phone. They keep your search word. */}
      <nav aria-label="Choose a period" className="flex gap-2 overflow-x-auto whitespace-nowrap">
        {PERIOD_TABS.map((tab) => (
          <Link
            key={tab.value}
            href={salesTabHref(tab.value, params.q)}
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

      {/* FOUR NUMBER TILES: sales, orders, average order and profit (profit uses only products with a cost price). */}
      <section aria-label={`Sales summary, ${periodLabel}`} className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatTile label="Total sales" value={kes(sales.salesCents)} hint={compare.text} hintTone={compare.tone} />
        <StatTile
          label="Orders"
          value={String(sales.orders)}
          hint={sales.orders === 0 ? 'No paid orders in this period' : 'Paid orders'}
          href="/orders"
        />
        <StatTile
          label="Average order"
          value={kes(sales.averageCents)}
          hint={sales.orders === 0 ? 'Appears after your first sale' : 'What one buyer spends'}
        />
        <StatTile label="Profit" value={profitTile.value} hint={profitTile.hint} hintTone={profitTile.hintTone} />
      </section>

      {/* THE BARS, full width. On All time they show the last 30 days (the title says so). */}
      <SectionCard title={barsTitle(period)}>
        <SalesBars bars={barView(sales.days)} height={150} summary={`${barsTitle(period)}, ${periodLabel}`} />
        <p className="mt-3 text-xs text-gray-500">
          {best ? (
            <>Best day: <strong className="text-brand-navy">{best.name}, {kes(best.salesCents)}</strong></>
          ) : (
            'No sales in this period yet.'
          )}
        </p>
      </SectionCard>

      {/* WHAT SOLD: the products table with search, category, sort and page numbers. The API searches and pages every product. */}
      <SectionCard title="What sold">
        <div className="space-y-3">
          <SalesToolbar params={params} categories={categories} />
          {rows.length === 0 ? (
            <EmptyState {...salesTableEmpty(params, sales.orders > 0)} />
          ) : (
            <>
              <ColumnHeaderBar columns={SALES_TABLE_COLUMNS} gridClass={`${SALES_TABLE_GRID} px-2`} />
              <ul className="divide-y divide-gray-100">
                {rows.map((row) => (
                  <li key={row.key}><SalesProductRow row={row} /></li>
                ))}
              </ul>
              {list.total > 0 && (
                <Pagination
                  page={list.page}
                  pages={list.pages}
                  pageSize={list.pageSize}
                  total={list.total}
                  noun="products"
                  hrefFor={(page) => salesPageHref({ ...params, page })}
                />
              )}
            </>
          )}
          {/* Honest about profit: products with no cost price are left out, and the owner is told how to fix it. */}
          {costNote && (
            <p className="text-xs text-gray-500">
              {costNote.text}{' '}
              <Link href={costNote.href} className="font-semibold text-brand-orange hover:underline">{costNote.linkText}</Link>
            </p>
          )}
        </div>
      </SectionCard>

      {/* BEST SELLERS (what to restock) AND SELLING SLOWLY (what to look at), side by side like before. The Best sellers card is back
          (Week 31 Day 1) because the owner wants both lists. id lets the What to do button jump to Selling slowly; when you land on
          it (:target) it gets an orange ring so you can see where you arrived. */}
      <div className="grid gap-3 sm:grid-cols-2">
        <SectionCard title="Best sellers">
          <BestSellers items={sales.bestSellers} showMoney />
        </SectionCard>
        <div id="selling-slowly" className="scroll-mt-4 rounded-2xl target:ring-2 target:ring-brand-orange">
          <SectionCard title="Selling slowly" className="h-full">
            <p className="-mt-1 mb-2 text-xs text-gray-500">Least sold in this period. Tap a product to open it.</p>
            <SlowSellers rows={slowSellersView(sales.slowSellers)} />
          </SectionCard>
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
                {/* A jump to a place on THIS page (href starts with #) is a plain anchor: the browser scrolls by itself, always.
                    Other buttons (Restock) go to another page, so they stay Next links. */}
                {item.href.startsWith('#') ? (
                  <a href={item.href} className={ADVICE_BUTTON}>{item.button}</a>
                ) : (
                  <Link href={item.href} className={ADVICE_BUTTON}>{item.button}</Link>
                )}
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
