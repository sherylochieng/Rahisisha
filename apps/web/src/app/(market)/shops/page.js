// =============================================================================
// FILE: apps/web/src/app/(market)/shops/page.js   (Week 30 Day 3, marketplace pages, batch 1)
// =============================================================================
//
// RELATED FILES
//   apps/web/docs/src/app/(market)/shops/page.md  (its guide)
//   apps/web/src/lib/marketplaceApi.js  (fetchMarketplaceShopSearch, fetchMarketplaceShopTowns)
//   apps/api/src/services/marketplaceShopFilters.js  (the words the API accepts for shops)
//   apps/web/src/lib/marketplaceView.js  (readShopParams, shopsHref, toShopApiQuery, shopCardView)
//   apps/web/src/components/market/ShopCard.js
//   apps/web/src/components/market/ChipPicker.js  (the category and town rows: top chips + More panel)
//   apps/web/src/lib/chipPicker.js  (the rules for which chips show and the chip look)
//   apps/web/src/components/market/SearchBar.js + hooks/useLiveSearch.js  (live search: results follow the typing)
//
// WHY THIS FILE EXISTS
//   Explore shops: every shop that has something listed, with search, category, town, verified and sort filters and Show more.
//
// WHY IMPORTANT
//   Shoppers who trust a seller come back to the seller, not the product. This page is how they
//   find one.
//
// DANGER
//   (Changed in "filters that scale": the old text said the API had no town filter and the page filtered 24 shops
//   itself. That stopped being true when the shops search got its own town filter, so the line was wrong.)
//   The API now does every filter and the paging; this page only draws. If the category or town rows were drawn
//   as one long chip row again, a marketplace with 60 categories and 40 towns would push the shops off the screen.
//
// WHAT IT SOLVES
//   Real life: "Show me verified shoe shops in Nairobi, the ones with the most products."
//
// SYSTEM DESIGN
//   Layer: page (server). Address -> API shops (24) -> filter by town / verified -> ShopCards.
//   Must never: call the API from the browser. Scaling: pure rendering of one page of data, so 1
//   shop or 10,000 shops costs the same here.
//
// SYSTEM DESIGN PRINCIPLE
//   URL as state; read-only public data; the address is the state; the API filters and pages (keyset bookmark).
//
// FILTERS THAT SCALE (added)
//   Categories and towns are drawn by <ChipPicker>: the 8 busiest categories and 6 busiest towns show in the row (plus
//   the one picked), and a "More ..." button opens a panel with a search box and the full list. The town counts are
//   asked from the API with the current search word, category and verified switch, so "Nairobi (2)" means 2 shops
//   you would really see. Real life: type "dress", and towns with no dress shop drop out of the list.
//
// RULES
//   Only ?q, ?category, ?town, ?verified=1, ?sort and ?cursor are read. Ratings and Top seller are not shown until the reviews
//   feature gives real data.
//
// HOW TO USE
//   Link to /shops or /shops?town=nairobi&verified=1.
//
// REUSE IN FUTURE PROJECTS
//   Any directory of providers (salons, farms): same page, other words.
//
// WHEN SOMETHING GOES WRONG
//   Symptom: a shop is missing. Cause: it has no listed product with a photo, or its marketplace
//   switch is off in Shop profile.
// =============================================================================
import Link from 'next/link';

import SearchBar from '../../../components/market/SearchBar';
import ChipPicker from '../../../components/market/ChipPicker';
import ShopCard from '../../../components/market/ShopCard';
import EmptyState from '../../../components/shared/EmptyState';
import { fetchMarketplaceCategories, fetchMarketplaceShopSearch, fetchMarketplaceShopTowns } from '../../../lib/marketplaceApi';
import { chipClass } from '../../../lib/chipPicker';
import { SHOP_SORT_LABELS, SHOP_SORT_WORDS, readShopParams, shopCardView, shopsHref, toShopApiQuery, toTownsApiQuery } from '../../../lib/marketplaceView';

export const metadata = { title: 'Explore shops' };

// A filter chip link. (The look now comes from chipClass in lib/chipPicker.js, so the sort chips and the category
// and town chips always match. It was the same class text written here before.)
function Chip({ href, on, children }) {
  return (
    <Link href={href} className={chipClass(on)}>
      {children}
    </Link>
  );
}

export default async function ShopsPage({ searchParams }) {
  const sp = await searchParams;
  const params = readShopParams(sp);
  const cursor = typeof sp?.cursor === 'string' ? sp.cursor : '';

  // Three reads at the same time: this page of shops, the categories and the towns for the chips.
  // The towns are asked with the same search word, category and verified switch, so their counts match the list.
  const [first, categories, townRows] = await Promise.all([
    fetchMarketplaceShopSearch(toShopApiQuery(params, { limit: 12, cursor })),
    fetchMarketplaceCategories(),
    fetchMarketplaceShopTowns(toTownsApiQuery(params)),
  ]);

  // A stale or wrong bookmark: start again from page one rather than showing an error.
  const data = first === null && cursor ? await fetchMarketplaceShopSearch(toShopApiQuery(params, { limit: 12 })) : first;

  const shops = (data?.shops || []).map(shopCardView);
  // Chip lists for the two pickers: every choice with its finished address (ChipPicker decides which show up front).
  const categoryItems = (categories || []).map((c) => ({ key: c.slug, label: c.name, href: shopsHref({ ...params, category: c.slug }), count: c.count }));
  const townItems = (townRows || []).map((t) => ({ key: t.town.toLowerCase(), label: t.town, href: shopsHref({ ...params, town: t.town.toLowerCase() }), count: t.shop_count }));
  // A town picked from a link that has no matching shop now (e.g. "dress" + Nairobi when no Nairobi shop sells dresses)
  // is missing from the API list. Add it with 0, so the picked chip is still visible and the shopper can see and clear it.
  if (params.town && !townItems.some((t) => t.key === params.town)) {
    townItems.push({ key: params.town, label: params.town.charAt(0).toUpperCase() + params.town.slice(1), href: shopsHref({ ...params, town: params.town }), count: 0 });
  }
  const here = (change) => shopsHref({ ...params, ...change });
  const filtering = params.q || params.category || params.town || params.verified;

  return (
    <main className="mx-auto max-w-5xl px-4 py-3.5">
      {/* Live: results follow the typing (after a short pause, see hooks/useLiveSearch.js); Enter still works. Search shops by name, town or any product they sell (the API matches all of these). The category box narrows it to shops that sell in that category. */}
      <SearchBar categories={categories || []} defaultQ={params.q} defaultCategory={params.category} action="/shops" placeholder="Search shops, products or towns" live baseParams={params} />

      <div className="mt-3 flex items-baseline justify-between">
        <h1 className="text-[15px] font-medium">{params.q ? `Shops for “${params.q}”` : 'Explore shops'}</h1>
        {filtering && <Link href="/shops" className="text-xs text-orange-600 hover:underline">Clear filters</Link>}
      </div>

      {/* Sort and Verified only. */}
      <div className="mt-2.5 flex gap-2 overflow-x-auto pb-0.5">
        {SHOP_SORT_WORDS.map((s) => <Chip key={s} href={here({ sort: s })} on={params.sort === s}>{SHOP_SORT_LABELS[s]}</Chip>)}
        <Chip href={here({ verified: !params.verified })} on={params.verified}>
          <i className="ti ti-rosette-discount-check text-green-700" aria-hidden="true" />Verified only
        </Chip>
      </div>
      {/* Business categories: what the shop sells. The 8 biggest show; "More categories" opens the full list with a search box. */}
      <ChipPicker
        noun="categories"
        max={8}
        selectedKey={params.category}
        allChip={{ label: 'All', href: here({ category: '' }) }}
        showCount={false}
        items={categoryItems}
      />
      {/* Towns: the 6 busiest show, counted for what you searched. "More towns" opens the full list with a search box. */}
      <ChipPicker
        noun="towns"
        max={6}
        selectedKey={params.town}
        allChip={{ label: 'Anywhere', href: here({ town: '' }), icon: 'ti-map-pin' }}
        items={townItems}
      />

      <section className="mt-3.5">
        {data === null ? (
          <EmptyState title="We could not load shops" message="Check your connection and try again in a moment." />
        ) : shops.length === 0 ? (
          <EmptyState title="No shops match" message="Clear the filters or try another word." />
        ) : (
          <div className="grid gap-2.5 sm:grid-cols-2 md:grid-cols-3">
            {shops.map((s) => <ShopCard key={s.slug} shop={s} />)}
          </div>
        )}
      </section>

      {/* Show more: the next page, with every filter kept. */}
      <div className="mt-4 flex items-center justify-center gap-3">
        {cursor && <Link href={shopsHref(params)} className="text-sm text-slate-600 underline">Back to the first page</Link>}
        {data?.nextCursor && (
          <Link href={shopsHref(params, data.nextCursor)} className="inline-block rounded-lg border border-brand-navy bg-white px-[18px] py-2 text-sm text-brand-navy">Show more</Link>
        )}
      </div>
    </main>
  );
}
