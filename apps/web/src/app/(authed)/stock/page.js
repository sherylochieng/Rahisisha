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

import Link from 'next/link';

import { serverGet } from '../../../lib/serverApi';
import StockRow from '../../../components/owner/StockRow';
import { STOCK_PILLS, parseStockParams, stockHref, pillText } from '../../../lib/stockView';

// searchParams is a Promise in this version of Next.js (the address words, like ?filter=low).
export default async function StockPage({ searchParams }) {
  // STEP 1: which pill and which search? Odd words become safe ones (never an error page).
  const { filter, q } = parseStockParams(await searchParams);

  // STEP 2: the numbers. The API does all the counting and the filtering.
  const query = new URLSearchParams();
  query.set('filter', filter);
  if (q) query.set('q', q);
  const { counts, items } = await serverGet(`/stock?${query.toString()}`);

  return (
    <div className="space-y-6">
      {/* HEADER */}
      <div>
        <h1 className="font-display text-2xl font-bold text-brand-navy">Stock</h1>
        <p className="mt-0.5 text-sm text-gray-500">What you have now. Tap Add stock when new items arrive.</p>
      </div>

      {/* PILLS + SEARCH. The lit pill is orange. The search is a plain GET form, so it needs no JavaScript. */}
      <div className="flex flex-wrap items-center gap-3">
        <nav aria-label="Filter the stock" className="flex gap-2 overflow-x-auto whitespace-nowrap">
          {STOCK_PILLS.map((pill) => (
            <Link
              key={pill.value}
              href={stockHref({ filter: pill.value, q })}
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

        <form action="/stock" role="search" className="flex min-w-[220px] flex-1 overflow-hidden rounded-[10px] border-[1.5px] border-brand-navy bg-white sm:max-w-sm">
          {filter !== 'all' && <input type="hidden" name="filter" value={filter} />}
          <input
            name="q"
            defaultValue={q}
            maxLength={100}
            placeholder="Search by name"
            aria-label="Search the stock"
            className="min-w-0 flex-1 px-3 py-2 text-sm text-brand-navy outline-none placeholder:text-slate-500"
          />
          <button type="submit" className="bg-brand-navy px-4 text-sm font-semibold text-white">Search</button>
        </form>
      </div>

      {/* THE LIST. Each row is a client component with its own Add stock and History panels. */}
      {items.length > 0 ? (
        <ul className="space-y-3">
          {items.map((item) => (
            <StockRow key={item.productId} item={item} />
          ))}
        </ul>
      ) : (
        <div className="rounded-2xl border border-gray-100 bg-white p-6 text-center text-sm text-gray-600 shadow-sm">
          {counts.all === 0 ? (
            <>
              <p>No products with stock numbers yet.</p>
              <p className="mt-1">Add sizes or a stock number to a product and it appears here.</p>
              <Link href="/products" className="mt-3 inline-block font-semibold text-brand-orange-dark hover:underline">Go to Products</Link>
            </>
          ) : q ? (
            <p>Nothing matches &quot;{q}&quot;.</p>
          ) : filter === 'low' ? (
            <p>Nothing is running low. Good news.</p>
          ) : (
            <p>Nothing is sold out. Good news.</p>
          )}
        </div>
      )}
    </div>
  );
}
