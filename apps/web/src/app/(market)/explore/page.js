// =============================================================================
// FILE: apps/web/src/app/(market)/explore/page.js   (Week 30 Day 3, marketplace pages, batch 1)
//
// UPDATE (Week 31 Day 5, same filters as Explore shops)
//   The sort, category and town chips are now the shared ProductFilters component (sort, Verified only, categories with More categories, towns with More towns), the same as the shops page. Towns come from the shops/towns call and follow the search. The search box says Search products, shops or towns and also matches the shop town. Clear filters also clears Verified only.
// =============================================================================
//
// RELATED FILES
//   apps/web/docs/src/app/(market)/explore/page.md  (its guide)
//   apps/web/src/lib/marketplaceApi.js
//   apps/web/src/lib/marketplaceView.js  (readMarketplaceParams, marketplaceHref, pageHref, toApiQuery, cardView)
//   apps/web/src/components/market/SearchBar.js, ProductCard.js
//   apps/api/src/services/marketplaceFilters.js  (the words the API accepts)
//
// WHY THIS FILE EXISTS
//   Explore products: search, category, town and sort, with Show more. The whole state lives in
//   the address, so a result page can be shared, bookmarked and used with the Back button.
//
// WHY IMPORTANT
//   This is where shoppers find what they want. A broken filter here means shoppers leave.
//
// DANGER
//   Words from the address are never trusted: readMarketplaceParams cleans them, the API checks
//   again. An old bookmark (cursor) that the API refuses falls back to the first page instead of
//   an error.
//
// WHAT IT SOLVES
//   Real life: /explore?category=shoes&sort=price_asc shows the cheapest shoes first; Show more
//   adds the next 24.
//
// SYSTEM DESIGN
//   Layer: page (server). Address -> readMarketplaceParams -> API -> cardView -> grid. Must
//   never: keep state in the browser or call the API from the browser. Scaling: pure rendering
//   of one page of data, so 1 shop or 10,000 shops costs the same here.
//
// SYSTEM DESIGN PRINCIPLE
//   URL as the single source of state. Keyset pagination (a bookmark, not page numbers), so a
//   page never skips or repeats products when new ones arrive.
//
// RULES
//   24 products per page. Only q, category, town, sort, cursor are read. The Under-price and In-
//   stock filters from the mockup are NOT here: the API has no price filter, and sold-out
//   products are never listed anyway.
//
// HOW TO USE
//   Link to it: <Link href="/explore?category=shoes">. Nothing to call.
//
// REUSE IN FUTURE PROJECTS
//   Any filterable list: keep "the address is the state" and the bookmark pagination.
//
// WHEN SOMETHING GOES WRONG
//   Symptom: "We could not load products". Cause: the API returned null (down or rate limited).
//   Try again in a minute; see the API log.
// =============================================================================
import Link from 'next/link';

import ProductCard from '../../../components/market/ProductCard';
import ProductFilters from '../../../components/market/ProductFilters';
import SearchBar from '../../../components/market/SearchBar';
import EmptyState from '../../../components/shared/EmptyState';
import { fetchMarketplaceCategories, fetchMarketplaceProducts, fetchMarketplaceShopTowns } from '../../../lib/marketplaceApi';
import { cardView, marketplaceHref, pageHref, readMarketplaceParams, toApiQuery, toTownsApiQuery } from '../../../lib/marketplaceView';

export const metadata = { title: 'Explore products' };

// A filter chip: a link that looks like a pill. `on` marks the chosen one.
function Chip({ href, on, children }) {
  return (
    <Link href={href} className={`inline-flex items-center gap-1 whitespace-nowrap rounded-full border px-3 py-1 text-xs ${on ? 'border-brand-orange bg-orange-100 text-orange-800' : 'border-slate-300 bg-white text-brand-navy hover:border-brand-orange'}`}>
      {children}
    </Link>
  );
}

export default async function ProductsPage({ searchParams }) {
  const sp = await searchParams;
  const params = readMarketplaceParams(sp);
  const cursor = typeof sp?.cursor === 'string' ? sp.cursor : '';

  // (Week 31 Day 5) towns come from the same shops/towns call the Explore shops page uses, counted for what was searched.
  const [first, categories, townRows] = await Promise.all([
    fetchMarketplaceProducts(toApiQuery(params, { limit: 24, cursor })),
    fetchMarketplaceCategories(),
    fetchMarketplaceShopTowns(toTownsApiQuery(params)),
  ]);

  // An old or wrong bookmark: start again from page one rather than showing an error.
  const data = first === null && cursor ? await fetchMarketplaceProducts(toApiQuery(params, { limit: 24 })) : first;

  const cards = (data?.products || []).map(cardView);
  const searching = params.q || params.category || params.town || params.verified;

  return (
    <main className="mx-auto max-w-5xl px-4 py-3.5">
      {/* Live: results follow the typing (see hooks/useLiveSearch.js); Enter still works. */}
      <SearchBar categories={categories || []} defaultQ={params.q} defaultCategory={params.category} placeholder="Search products, shops or towns" live baseParams={params} />

      <div className="mt-3 flex items-baseline justify-between">
        <h1 className="text-[15px] font-medium">{params.q ? `Results for “${params.q}”` : 'Explore products'}</h1>
        {searching && <Link href="/explore" className="text-xs text-orange-600 hover:underline">Clear filters</Link>}
      </div>

      {/* (Week 31 Day 5) the same filter rows as Explore shops: sort, Verified only, categories, towns. */}
      <ProductFilters params={params} categories={categories || []} townRows={townRows || []} />

      <section className="mt-3.5">
        {data === null ? (
          <EmptyState title="We could not load products" message="Check your connection and try again in a moment." />
        ) : cards.length === 0 ? (
          <EmptyState title="We could not find anything for your search" message="Clear the filters or try another word." />
        ) : (
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 md:grid-cols-4">
            {cards.map((c) => <ProductCard key={c.id} card={c} />)}
          </div>
        )}
      </section>

      {/* Show more: the next page. First page link when you are deep in the list. */}
      <div className="mt-4 flex items-center justify-center gap-3">
        {cursor && <Link href={marketplaceHref('/explore', params)} className="text-sm text-slate-600 underline">Back to the first page</Link>}
        {data?.nextCursor && (
          <Link href={pageHref('/explore', params, data.nextCursor)} className="inline-block rounded-lg border border-brand-navy bg-white px-[18px] py-2 text-sm text-brand-navy">Show more</Link>
        )}
      </div>
    </main>
  );
}
