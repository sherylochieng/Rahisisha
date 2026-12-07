// =============================================================================
// FILE: apps/web/src/app/(authed)/stock/page.js   (Week 30 Day 5, Batch C1: the Stock page)
// (Week 30 Day 5, Batch C1c web) ADDED: title and filter pills now use THEME (apps/web/src/lib/theme.js); the page sentence says 'update its stock'.
// (6 Dec, shared UI kit v1) ADDED: the page is built from shared components: PageHeader, StatTile, FilterPills, ColumnHeaderBar (apps/web/src/components/shared/) and the grid in apps/web/src/lib/stockColumns.js. StatCard is no longer used here.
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
import StockRow from '../../../components/owner/StockRow';
import { STOCK_GRID, STOCK_COLUMNS } from '../../../lib/stockColumns';
import StatTile from '../../../components/shared/StatTile'; // (6 Dec) replaces StatCard on this page: orange numbers, lit when it is the filter
import FilterPills from '../../../components/shared/FilterPills';
import ColumnHeaderBar from '../../../components/shared/ColumnHeaderBar';
import PageHeader from '../../../components/shared/PageHeader';
import RecentChanges from '../../../components/owner/RecentChanges';
import StockToolbar from '../../../components/owner/StockToolbar';
import Pagination from '../../../components/shared/Pagination';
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
      {/* HEADER: title and the Add product button. (6 Dec) PageHeader is the shared title row. */}
      <PageHeader title="Stock" subtitle="What you have now. Open an item to update its stock or see its history.">
        {/* (Week 31 Day 2) Stock report button beside + Add product. */}
        <div className="flex items-center gap-2">
          <Link href="/reports/stock" className="inline-flex h-10 items-center justify-center whitespace-nowrap rounded-xl border border-gray-300 bg-white px-4 text-sm font-bold text-gray-600 hover:bg-gray-50 active:scale-95">Stock report</Link>
          <Link href="/products/new" className={buttonClass('compactDark')}>+ Add product</Link>
        </div>
      </PageHeader>

      {/* SUMMARY CARDS: tapping a card is the same as tapping its pill. */}
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <StatTile label="In stock" value={inStockCount(counts)} active={filter === 'all'} href={stockHref({ filter: 'all', q, category, sort })} />
        <StatTile label="Running low" value={counts.low} active={filter === 'low'} href={stockHref({ filter: 'low', q, category, sort })} />
        <StatTile label="Sold out" value={counts.out} active={filter === 'out'} href={stockHref({ filter: 'out', q, category, sort })} />
        <StatTile label="Not counted" value={counts.notCounted} active={filter === 'uncounted'} href={stockHref({ filter: 'uncounted', q, category, sort })} />
      </div>

      {/* RECENT CHANGES at the top. */}
      <RecentChanges items={recent.items} />

      {/* PILLS. The lit pill is light orange with an orange outline (as in Orders). Changing a pill keeps the search, category and sort, and goes back to page 1. */}
      <FilterPills
        label="Filter the stock"
        current={filter}
        items={STOCK_PILLS.map((pill) => ({
          key: pill.value,
          label: pillText(pill, counts),
          href: stockHref({ filter: pill.value, q, category, sort }),
        }))}
      />

      {/* SEARCH, CATEGORY, SORT. */}
      <StockToolbar params={{ filter, q, category, sort }} categories={categories} />

      {/* THE LIST. */}
      {items.length > 0 ? (
        <>
          {/* Column titles in a small grey bar (6 Dec): always readable from small laptops up, same grid as the rows. */}
          <ColumnHeaderBar columns={STOCK_COLUMNS} gridClass={STOCK_GRID} />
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
