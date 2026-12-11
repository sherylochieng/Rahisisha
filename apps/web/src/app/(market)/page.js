// =============================================================================
// FILE: apps/web/src/app/(market)/page.js   (Week 30 Day 3, marketplace pages, batch 1)
//
// UPDATE (Week 31 Day 5, products before shops)
//   The Products section (with the Have something to sell? band and Show more) now comes right after the search, filters and categories, and the Shops on Rahisisha section (three shop cards and Explore more shops) comes after it. Before, the three stacked shop cards took about a full phone screen before the first product. Only the order changed; no piece was removed. The Products section's top padding went from pt-1 to pt-3 because it now follows the categories directly.
//
// UPDATE (Week 31 Day 5, smaller seller hero)
//   The tall navy hero (headline, sentence, Start selling, or browse below and the KES 300 price card) is replaced by <SellerHero />, about 100px tall instead of 170px. The price card is gone, the button says Start selling for free now and stays orange, or browse below sits under it, and the orange words are kept. All words live in src/lib/sellerHeroCopy.js. Every area below the hero is unchanged.
//
// UPDATE (Week 31 Day 5, same filters as Explore shops)
//   The single Newest chip under the search box is replaced by the shared ProductFilters rows (sort, Verified only, categories, towns), the same as Explore shops. Each pill opens Explore with that filter on. The search box now says Search products, shops or towns. Everything else on the home page is unchanged.
// =============================================================================
//
// RELATED FILES
//   apps/web/docs/src/app/(market)/page.md  (its guide)
//   apps/web/src/lib/marketplaceApi.js
//   apps/web/src/lib/marketplaceView.js
//   apps/web/src/components/market/*.js  (SearchBar, CategoryRow, ProductCard, ShopCard)
//   apps/web/src/components/market/SellerHero.js  (the smaller navy hero, Week 31 Day 5)
//   apps/web/src/lib/sellerHeroCopy.js  (the words of the hero)
//   apps/web/tests/sellerHero.test.mjs  (checks the hero and that this page keeps its areas)
//   apps/web/tests/homeOrder.test.mjs  (checks products come before shops, Week 31 Day 5)
//   apps/web/src/lib/shareMeta.js  (builds the WhatsApp link-preview card, Week 31 Day 5, Open Graph)
//   apps/web/tests/shareWiring.test.mjs  (checks this page keeps its card)
//   apps/web/src/app/sell/page.js  (the owner landing page that used to live here)
//
// WHY THIS FILE EXISTS
//   The marketplace home page, rahisishabiashara.com. It follows your homepage design: navy
//   hero, search, category icons, shops, product grid, the "Have something to sell?" band and
//   Show more.
//
// WHY IMPORTANT
//   It is the front door of the whole business and the first thing a shopper (and a future
//   seller) sees.
//
// DANGER
//   If one list fails, the whole page must not. Each section is optional: a missing list hides
//   that section only. The old owner landing page now lives at /sell; links to the old
//   /#features were changed to /sell#features.
//
// WHAT IT SOLVES
//   Real life: a shopper lands, sees real products from real shops with photos and taps one to
//   open it on the shop page.
//
// SYSTEM DESIGN
//   Layer: page (server). Shopper -> / -> three API reads in parallel -> cardView / shopCardView
//   -> grids. Must never: call the API from the browser or show an error screen for a failed
//   list. Scaling: pure rendering of one page of data, so 1 shop or 10,000 shops costs the same
//   here.
//
// SYSTEM DESIGN PRINCIPLE
//   Server rendering for speed and search engines; graceful degradation; parallel reads
//   (Promise.all).
//
// RULES
//   Featured and paid placement are not shown yet (no data). Only real data is printed. A
//   product without a photo never reaches this page (the API drops it).
//
// HOW TO USE
//   Nothing to call: open /. To change how many products show, change the limit numbers at the
//   top.
//
// REUSE IN FUTURE PROJECTS
//   Any marketplace home: keep the three-reads-in-parallel shape. Farm marketplace: swap the
//   hero words.
//
// WHEN SOMETHING GOES WRONG
//   Symptom: "Nothing here yet". Cause: no shop has switched its shop and a product with a photo
//   on in the marketplace, or the API address is wrong. Look at /v1/marketplace/products.
// =============================================================================
import Link from 'next/link';

import CategoryRow from '../../components/market/CategoryRow';
import ProductCard from '../../components/market/ProductCard';
import ProductFilters from '../../components/market/ProductFilters';
import SearchBar from '../../components/market/SearchBar';
import SellerHero from '../../components/market/SellerHero';
import ShopCard from '../../components/market/ShopCard';
import EmptyState from '../../components/shared/EmptyState';
import { fetchMarketplaceCategories, fetchMarketplaceProducts, fetchMarketplaceShops, fetchMarketplaceShopTowns } from '../../lib/marketplaceApi';
import { cardView, readMarketplaceParams, shopCardView } from '../../lib/marketplaceView';
import { shareMeta, SHARE } from '../../lib/shareMeta';   // (Week 31 Day 5) the link-preview card

// (Week 31 Day 5) The words are kept in one object so the browser tab and the WhatsApp card always say the same thing.
const HOME_WORDS = {
  title: 'Shop from small businesses across Kenya',
  // (Week 31 Day 5) The home description is now the one site sentence (business management first, marketplace second). The title stays shopper-friendly.
  description: SHARE.description,
};
export const metadata = {
  ...HOME_WORDS,
  ...shareMeta({ ...HOME_WORDS, path: '/' }),
};

// A short heading line used by every section.
function SectionHead({ title, note, href, linkText }) {
  return (
    <div className="mb-2 flex items-baseline justify-between">
      <h2 className="text-[15px] font-medium text-brand-navy">{title}</h2>
      {note && <span className="text-[11px] text-slate-500">{note}</span>}
      {href && <Link href={href} className="text-xs font-medium text-orange-600 hover:underline">{linkText}</Link>}
    </div>
  );
}

export default async function MarketHome() {
  // Three reads at the same time. Each may come back null; the page copes.
  const [productData, categories, shopRows, townRows] = await Promise.all([
    fetchMarketplaceProducts({ limit: 8 }),
    fetchMarketplaceCategories(),
    fetchMarketplaceShops(3),
    fetchMarketplaceShopTowns({}),   // (Week 31 Day 5) the town chips, every town with shops
  ]);

  const cards = (productData?.products || []).map(cardView);
  const shops = (shopRows || []).map(shopCardView);
  const firstRow = cards.slice(0, 4);
  const secondRow = cards.slice(4, 8);

  return (
    <main className="mx-auto max-w-5xl">
      {/* HERO (Week 31 Day 5): the smaller navy seller hero. Words in lib/sellerHeroCopy.js, layout in SellerHero.js. */}
      <SellerHero />

      {/* SEARCH + category icons. */}
      <section className="px-4 pt-3.5">
        <SearchBar categories={categories || []} placeholder="Search products, shops or towns" />
        {/* (Week 31 Day 5) the same filter rows as Explore. Tapping a pill opens Explore with that filter on. */}
        <ProductFilters params={readMarketplaceParams({})} categories={categories || []} townRows={townRows || []} />
      </section>
      <CategoryRow categories={categories || []} />

      {/* PRODUCTS. */}
      <section className="px-4 pb-1 pt-3">
        <SectionHead title="Products" />
        {cards.length === 0 ? (
          <EmptyState title="Nothing here yet" message="New products appear here as soon as shops switch them on. Check back soon." />
        ) : (
          <>
            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
              {firstRow.map((c) => <ProductCard key={c.id} card={c} />)}
            </div>

            {/* The navy invitation to sell, as in your design. */}
            <div className="my-3 flex items-center justify-between gap-3 rounded-xl bg-brand-navy px-4 py-3.5">
              <div>
                <p className="text-[15px] font-medium text-white">Have something to sell?</p>
                <p className="mt-0.5 text-[13px] text-brand-orange">No commission. Open an account today.</p>
              </div>
              <Link href="/sell" className="whitespace-nowrap rounded-lg bg-brand-orange px-3.5 py-2 text-sm font-medium text-white">Start selling</Link>
            </div>

            {secondRow.length > 0 && (
              <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                {secondRow.map((c) => <ProductCard key={c.id} card={c} />)}
              </div>
            )}
            <div className="mb-1 mt-3 text-center">
              <Link href="/explore" className="inline-block rounded-lg border border-brand-navy bg-white px-[18px] py-2 text-sm text-brand-navy">Show more</Link>
            </div>
          </>
        )}
      </section>

      {/* SHOPS (Week 31 Day 5): now below the products, so a shopper on a phone sees things to buy first. The block itself is unchanged. */}
      {shops.length > 0 && (
        <section className="px-4 py-3.5">
          <SectionHead title="Shops on Rahisisha" />
          <div className="grid gap-2.5 sm:grid-cols-3">
            {shops.map((s) => <ShopCard key={s.slug} shop={s} />)}
          </div>
          <div className="mt-3 text-center">
            <Link href="/shops" className="inline-block rounded-lg border border-brand-navy bg-white px-[18px] py-2 text-sm text-brand-navy">Explore more shops</Link>
          </div>
        </section>
      )}
    </main>
  );
}
