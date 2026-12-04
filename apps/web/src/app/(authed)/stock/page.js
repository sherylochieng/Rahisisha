// =============================================================================
// FILE: apps/web/src/app/(authed)/stock/page.js   (Week 30 Day 5, Batch C1: the Stock page)
// =============================================================================
//
// RELATED FILES
//   Guide:    apps/web/docs/src/app/stock.page.md
//   Loading:  apps/web/src/app/(authed)/stock/loading.js (grey boxes while this page waits)
//   Calls:    GET /v1/stock?filter=...&q=... (apps/api/src/controllers/stock.controller.js) through serverGet
//   Uses:     apps/web/src/lib/stockView.js (pills, addresses, words), apps/web/src/components/owner/StockRow.js,
//             apps/web/src/lib/serverApi.js (serverGet)
//   Menu:     apps/web/src/components/owner/Sidebar.js (the Stock item)
//   Tested:   apps/web/tests/stockView.test.mjs (the rules); apps/api/tests/stock.routes.test.js (the numbers)
//
// WHY THIS FILE EXISTS: the owner's Stock page: what she has, what is running low, what is sold out, with Add stock and History
//   on each product.
// WHY IMPORTANT / DANGER: it draws what the API says; it counts nothing itself, so it cannot disagree with the Products page or
//   the Overview. If the API fails, serverGet throws and the error page shows (never a page of fake zeros).
// WHAT IT SOLVES: "What do I have, and what do I need to restock?" in one place, with the fix (Add stock) one tap away.
// SYSTEM DESIGN: page layer, a Server Component. Flow:
//   Owner browser -> /stock?filter=low -> this page -> parseStockParams -> serverGet('/stock?...') -> API -> Postgres RLS
//   -> StockRow (client) per product. In: the address. Out: HTML. Never: touch the database, or trust the filter word without
//   parseStockParams (the API checks again).
// SYSTEM DESIGN PRINCIPLE: separation of concerns (rules in lib, actions in client rows, numbers from the API), DRY (the same
//   pill and search look as Products), defence in depth.
// RULES: pills and search are plain links and a GET form (no extra JavaScript, bookmarkable); an empty list explains itself.
// HOW TO USE: open /stock; tap a pill; type in the search box and press Enter; tap Add stock on a row.
// REUSE IN FUTURE PROJECTS: a pharmacy's "Inventory" page: change the endpoint and the words; keep pills, search and rows.
// WHEN SOMETHING GOES WRONG: all pills show 0 = the shop has no products with sizes or stock numbers (Products page: add them);
//   error page = the API is down; a pill does nothing = stockHref and STOCK_PILLS disagree.
// =============================================================================

// EXPLAINED PIECE BY PIECE
//   parseStockParams = reads the pill and the search from the address.
//   serverGet        = asks the API (with the login cookie).
//   The page         = header, pills, search, then one StockRow per product.
//
// UPDATE (Week 30 Day 5, Batch C1b: Stock list v2). The page is now a full list:
//  - Reads params with parseStockParams (filter, q, category, sort, page) and asks the API for /stock?... and /stock/recent in parallel.
//  - (Final look, after the approved mockup) separate cards, column names on one line, Recent changes as one bar with a count, an Orders-style Search button.
//  - Header with "+ Add product" (to /products/new), four summary cards, the Recent changes card at the TOP, pills
//    (All, Running low, Sold out, Not counted), the toolbar (search with clear, category picker, sort), a column header, the rows, and page links.
//  - New RELATED FILES: StatCard.js, RecentChanges.js, StockToolbar.js, Pagination.js, StockRow.js (STOCK_GRID), lib/pagination.js.
//  - WHEN SOMETHING GOES WRONG: blank page -> one of the two API calls failed (check /v1/stock and /v1/stock/recent); wrong card numbers -> inStockCount in stockView.js.
//
import Link from 'next/link';

import { serverGet } from '../../../lib/serverApi';
import StockRow, { STOCK_GRID } from '../../../components/owner/StockRow';
import StatCard from '../../../components/owner/StatCard';
import RecentChanges from '../../../components/owner/RecentChanges';
import StockToolbar from '../../../components/owner/StockToolbar';
import Pagination from '../../../components/owner/Pagination';
import { buttonClass } from '../../../components/owner/buttonStyles';
import { STOCK_PILLS, parseStockParams, stockHref, pillText, inStockCount } from '../../../lib/stockView';

export default async function StockPage({ searchParams }) {
  // The address decides what to show: filter, search, category, sort, page.
  const params = parseStockParams(await searchParams);
  const { filter, q, category, sort, page } = params;

  // Ask the API for the list and for the latest changes at the same time.
  const query = new URLSearchParams();
  query.set('filter', filter);
  if (q) query.set('q', q);
  if (category) query.set('category', category);
  query.set('sort', sort);
  query.set('page', String(page));
  const [list, recent] = await Promise.all([
    serverGet(`/stock?${query.toString()}`),
    serverGet('/stock/recent?limit=20'),
  ]);
  const { counts, categories, items } = list;

  return (
    <div className="space-y-5">
      {/* HEADER: title and the Add product button. */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold text-brand-navy">Stock</h1>
          <p className="mt-0.5 text-sm text-gray-500">What you have now. Open an item to add stock or see its history.</p>
        </div>
        <Link href="/products/new" className={buttonClass('compactDark')}>+ Add product</Link>
      </div>

      {/* SUMMARY CARDS: tapping a card is the same as tapping its pill. */}
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <StatCard label="In stock" value={inStockCount(counts)} href={stockHref({ filter: 'all', q, category, sort })} />
        <StatCard label="Running low" value={counts.low} tone={counts.low > 0 ? 'attention' : 'plain'} href={stockHref({ filter: 'low', q, category, sort })} />
        <StatCard label="Sold out" value={counts.out} tone={counts.out > 0 ? 'attention' : 'plain'} href={stockHref({ filter: 'out', q, category, sort })} />
        <StatCard label="Not counted" value={counts.notCounted} tone={counts.notCounted > 0 ? 'attention' : 'plain'} href={stockHref({ filter: 'uncounted', q, category, sort })} />
      </div>

      {/* RECENT CHANGES at the top. */}
      <RecentChanges items={recent.items} />

      {/* PILLS. The lit pill is orange. Changing a pill keeps the search, category and sort, and goes back to page 1. */}
      <nav aria-label="Filter the stock" className="flex gap-2 overflow-x-auto whitespace-nowrap">
        {STOCK_PILLS.map((pill) => (
          <Link
            key={pill.value}
            href={stockHref({ filter: pill.value, q, category, sort })}
            aria-current={pill.value === filter ? 'page' : undefined}
            className={`shrink-0 rounded-full border px-4 py-2 text-sm font-medium ${
              pill.value === filter
                ? 'border-brand-orange bg-brand-orange text-white'
                : 'border-gray-300 bg-white text-brand-navy hover:bg-gray-50'
            }`}
          >
            {pillText(pill, counts)}
          </Link>
        ))}
      </nav>

      {/* SEARCH, CATEGORY, SORT. */}
      <StockToolbar params={{ filter, q, category, sort }} categories={categories} />

      {/* THE LIST. */}
      {items.length > 0 ? (
        <>
          {/* Column names, one line, only on wide screens. Same grid as the rows (13px = the card border plus its padding). */}
          <div className={`${STOCK_GRID} hidden px-[13px] text-xs font-medium text-gray-500`}>
            <span>Item</span>
            <span>Category</span>
            <span>Stock</span>
            <span>Status</span>
            <span>Added</span>
            <span className="text-right">Actions</span>
          </div>
          {/* Each product is its own card with a small gap, like the Orders cards. */}
          <ul className="space-y-2">
            {items.map((item) => (
              <StockRow
                key={item.productId}
                item={item}
                categoryHref={stockHref({ filter, q, category: item.categorySlug || 'none', sort })}
              />
            ))}
          </ul>
          <Pagination
            page={list.page}
            pages={list.pages}
            pageSize={list.pageSize}
            total={list.total}
            hrefFor={(p) => stockHref({ filter, q, category, sort, page: p })}
          />
        </>
      ) : (
        <div className="rounded-2xl border border-gray-100 bg-white p-6 text-center text-sm text-gray-600 shadow-sm">
          {counts.all === 0 ? (
            <>
              <p>You have no products yet.</p>
              <Link href="/products/new" className="mt-3 inline-block font-semibold text-brand-orange-dark hover:underline">Add your first product</Link>
            </>
          ) : q || category ? (
            <>
              <p>Nothing matches your search{q ? <> for &quot;{q}&quot;</> : null}.</p>
              <Link href={stockHref({ filter })} className="mt-3 inline-block font-semibold text-brand-orange-dark hover:underline">Clear the search and category</Link>
            </>
          ) : filter === 'low' ? (
            <p>Nothing is running low. Good news.</p>
          ) : filter === 'out' ? (
            <p>Nothing is sold out. Good news.</p>
          ) : (
            <p>Everything has been counted. Good news.</p>
          )}
        </div>
      )}
    </div>
  );
}
