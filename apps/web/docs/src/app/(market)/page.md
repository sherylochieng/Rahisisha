**FILE: apps/web/src/app/(market)/page.js**

## RELATED FILES

- [apps/web/docs/src/app/(market)/page.md](page.md) (its guide)
- [apps/web/src/lib/marketplaceApi.js](../../../../src/lib/marketplaceApi.js) 
- [apps/web/src/lib/marketplaceView.js](../../../../src/lib/marketplaceView.js) 
- apps/web/src/components/market/*.js  (SearchBar, CategoryRow, ProductCard, ShopCard)
- [apps/web/src/app/sell/page.js](../../../../src/app/sell/page.js) (the owner landing page that used to live here)

## WHY THIS FILE EXISTS

The marketplace home page, rahisishabiashara.com. It follows your homepage design: navy hero, search, category icons, shops, product grid, the "Have something to sell?" band and Show more.

## WHY IMPORTANT

It is the front door of the whole business and the first thing a shopper (and a future seller) sees.

## DANGER

If one list fails, the whole page must not. Each section is optional: a missing list hides that section only. The old owner landing page now lives at /sell; links to the old /#features were changed to /sell#features.

## WHAT IT SOLVES

Real life: a shopper lands, sees real products from real shops with photos and taps one to open it on the shop page.

## SYSTEM DESIGN

Layer: page (server). Shopper -> / -> three API reads in parallel -> cardView / shopCardView -> grids. Must never: call the API from the browser or show an error screen for a failed list. Scaling: pure rendering of one page of data, so 1 shop or 10,000 shops costs the same here.

## SYSTEM DESIGN PRINCIPLE

Server rendering for speed and search engines; graceful degradation; parallel reads (Promise.all).

## RULES

Featured and paid placement are not shown yet (no data). Only real data is printed. A product without a photo never reaches this page (the API drops it).

## HOW TO USE

Nothing to call: open /. To change how many products show, change the limit numbers at the top.

## REUSE IN FUTURE PROJECTS

Any marketplace home: keep the three-reads-in-parallel shape. Farm marketplace: swap the hero words.

## WHEN SOMETHING GOES WRONG

Symptom: "Nothing here yet". Cause: no shop has switched its shop and a product with a photo on in the marketplace, or the API address is wrong. Look at /v1/marketplace/products.

## LINE BY LINE (each piece of code, then its explanation)

```js
import Link from 'next/link';
```
Plain code: it follows from the explanation above it.

```js
import CategoryRow from '../../components/market/CategoryRow';
import ProductCard from '../../components/market/ProductCard';
import SearchBar from '../../components/market/SearchBar';
import ShopCard from '../../components/market/ShopCard';
import EmptyState from '../../components/shared/EmptyState';
import { fetchMarketplaceCategories, fetchMarketplaceProducts, fetchMarketplaceShops } from '../../lib/marketplaceApi';
import { cardView, shopCardView } from '../../lib/marketplaceView';
```
Plain code: it follows from the explanation above it.

```js
export const metadata = {
  title: 'Shop from small businesses across Kenya',
  description: 'Browse products from verified small shops in Kenya and pay with M-Pesa.',
};
```
Plain code: it follows from the explanation above it.

```js
function SectionHead({ title, note, href, linkText }) {
  return (
    <div className="mb-2 flex items-baseline justify-between">
      <h2 className="text-[15px] font-medium text-brand-navy">{title}</h2>
      {note && <span className="text-[11px] text-slate-500">{note}</span>}
      {href && <Link href={href} className="text-xs font-medium text-orange-600 hover:underline">{linkText}</Link>}
    </div>
  );
}
```
A short heading line used by every section.

```js
export default async function MarketHome() {
  // Three reads at the same time. Each may come back null; the page copes.
  const [productData, categories, shopRows] = await Promise.all([
    fetchMarketplaceProducts({ limit: 8 }),
    fetchMarketplaceCategories(),
    fetchMarketplaceShops(3),
  ]);
```
Plain code: it follows from the explanation above it.

```js
  const cards = (productData?.products || []).map(cardView);
  const shops = (shopRows || []).map(shopCardView);
  const firstRow = cards.slice(0, 4);
  const secondRow = cards.slice(4, 8);
```
Plain code: it follows from the explanation above it.

```js
  return (
    <main className="mx-auto max-w-5xl">
      {/* HERO: navy, from your design. The price box leads to /sell. */}
      <section className="bg-brand-navy px-4 pb-5 pt-5 text-white">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="min-w-[250px] flex-1 basis-72">
            <h1 className="font-display text-2xl font-semibold">Sell more. <span className="text-brand-orange">Get paid by M-Pesa.</span></h1>
            <p className="mt-2 text-sm text-slate-300">Open your shop on Rahisisha Biashara and reach shoppers all over Kenya. <span className="text-brand-orange">No commission, you keep all your money.</span></p>
            <div className="mt-3.5 flex flex-wrap items-center gap-3">
              <Link href="/sell" className="rounded-lg bg-brand-orange px-4 py-2.5 text-sm font-medium text-white hover:bg-brand-orange-dark">Start selling</Link>
              <Link href="/explore" className="text-[13px] text-slate-300 underline">or browse below</Link>
            </div>
          </div>
          <Link href="/sell" className="group block min-w-[190px] rounded-xl border-[1.5px] border-brand-orange bg-brand-navy-light px-4 py-3">
            <p className="text-xs text-slate-300">Start selling from as low as</p>
            <p className="mt-0.5 text-[22px] font-medium">KES 300</p>
            <span className="mt-2 inline-block text-[13px] font-medium text-brand-orange group-hover:underline">See all prices</span>
          </Link>
        </div>
      </section>
```
Plain code: it follows from the explanation above it.

```js
      {/* SEARCH + category icons. */}
      <section className="px-4 pt-3.5">
        <SearchBar categories={categories || []} />
        <div className="mt-2.5 flex flex-wrap gap-2">
          <Link href="/explore" className="rounded-full border border-brand-orange bg-orange-100 px-3 py-1 text-xs text-orange-800">Newest</Link>
        </div>
      </section>
      <CategoryRow categories={categories || []} />
```
Plain code: it follows from the explanation above it.

```js
      {/* SHOPS. */}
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
```
Plain code: it follows from the explanation above it.

```js
      {/* PRODUCTS. */}
      <section className="px-4 pb-4 pt-1">
        <SectionHead title="Products" />
        {cards.length === 0 ? (
          <EmptyState title="Nothing here yet" message="New products appear here as soon as shops switch them on. Check back soon." />
        ) : (
          <>
            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
              {firstRow.map((c) => <ProductCard key={c.id} card={c} />)}
            </div>
```
Plain code: it follows from the explanation above it.

```js
            {/* The navy invitation to sell, as in your design. */}
            <div className="my-3 flex items-center justify-between gap-3 rounded-xl bg-brand-navy px-4 py-3.5">
              <div>
                <p className="text-[15px] font-medium text-white">Have something to sell?</p>
                <p className="mt-0.5 text-[13px] text-brand-orange">No commission. Open an account today.</p>
              </div>
              <Link href="/sell" className="whitespace-nowrap rounded-lg bg-brand-orange px-3.5 py-2 text-sm font-medium text-white">Start selling</Link>
            </div>
```
Plain code: it follows from the explanation above it.

```js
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
    </main>
  );
}
```
Plain code: it follows from the explanation above it.

## WHEN SOMETHING GOES WRONG, RECAP

Symptom: "Nothing here yet". Cause: no shop has switched its shop and a product with a photo on in the marketplace, or the API address is wrong. Look at /v1/marketplace/products.

## IF YOU ONLY READ THIS PART

The marketplace home page, rahisishabiashara.com. It follows your homepage design: navy hero, search, category icons, shops, product grid, the "Have something to sell?" band and Show more.

Nothing to call: open /. To change how many products show, change the limit numbers at the top.

## UPDATE (Week 31 Day 5, products search by town and the same filters as Explore shops)

- The single **Newest** pill under the search box is replaced by the shared [ProductFilters](../../components/market/ProductFilters.md) rows (sort, Verified only, categories, towns). Each pill opens Explore with that filter on. The search box now says **Search products, shops or towns**.
- Everything else on the home page is unchanged.

Nothing was removed from this guide by this update.

## UPDATE (Week 31 Day 5, smaller seller hero)

- The tall navy hero (headline, sentence, **Start selling**, **or browse below** and the **KES 300** price card) is replaced by one line, `<SellerHero />`, from [SellerHero](../../components/market/SellerHero.md). It is about 100px tall instead of 170px.
- The words live in [sellerHeroCopy](../../lib/sellerHeroCopy.md): the orange button says **Start selling for free now**, **or browse below** sits under it, and the two orange phrases are kept (**Get paid by M-Pesa.** and **Free registration until further notice.**). When commission or paid plans start, change the `offer` line there only.
- The checks are in [sellerHero.test](../../../tests/sellerHero.test.md) and [sellerHeroCopy.test](../../../tests/sellerHeroCopy.test.md).
- **Truly removed from the code (18 lines):** the old inline hero comment and its `<section>` (headline, sentence, Start selling button, browse link and the KES 300 price card). Reason: moved to the new component and words file, and the price card was removed on your request. The LINE BY LINE section above still quotes the old hero as history of how the page was first built.
- Every area below the hero (search, filters, categories, shops, products, the Have something to sell band, Show more) is unchanged.

Nothing else was removed from this guide by this update.

## UPDATE (Week 31 Day 5, products before shops)

- The **Products** section (two product rows, the **Have something to sell?** band and **Show more**) now comes right after the search, filters and categories. The **Shops on Rahisisha** section (three shop cards and **Explore more shops**) comes after it.
- **Why:** on a phone the three stacked shop cards took about a full screen before the first product. Shoppers come to buy, so the products now lead. The shops section below still carries the "know who you buy from" idea, with the Verified filter and badges.
- **What changed in the code:** the shops block was moved below the products block as it was, and the Products section's top padding went from `pt-1` to `pt-3` because it now follows the categories directly. Nothing was removed.
- **Real life:** a shopper opens the home page on a phone and sees four products with prices straight away, then scrolls to the shops.
- **When something goes wrong:** if the shops appear first again, a later edit moved the block back; [homeOrder.test](../../../tests/homeOrder.test.md) names the order that broke.

Nothing was removed from this guide by this update.

## UPDATE (Week 31 Day 5, Open Graph: the WhatsApp link-preview card)

RELATED: [shareMeta.js](../../../../src/lib/shareMeta.js) · [its guide](../../lib/shareMeta.md) · [shareWiring test](../../../../tests/shareWiring.test.mjs)

**What changed.** The home page words moved into one object (HOME_WORDS) so the tab and the card say the same thing, and the card is added with its address '/'. The words themselves are exactly as before.

**LINE BY LINE (the new code).**

```js
const HOME_WORDS = { title: '...', description: '...' };
export const metadata = {
  ...HOME_WORDS,
  ...shareMeta({ ...HOME_WORDS, path: '/' }),
};
```

Reading it: `shareMeta(...)` returns two objects, `openGraph` (read by WhatsApp and Facebook) and `twitter` (read by X). The three dots (`...`) spread them into the metadata, next to the title and description you already had. Because they are added beside the old lines, your browser tab title did not change.

**Real life.** Someone pastes this page's link in a WhatsApp group. WhatsApp reads these tags and draws a card with the title, one sentence and the picture, instead of a bare address.

**When something goes wrong.** Symptom: the card shows the brand picture and sentence instead of the home words. Cause: HOME_WORDS not passed to shareMeta. WhatsApp and Facebook keep an old copy of a card for a while: paste the link into the Facebook Sharing Debugger and press "Scrape Again" to refresh it.

**Reuse in another project.** Any Next.js site with a shareable page (a salon booking page, a school fee portal): import a helper like shareMeta and spread it in generateMetadata. Copy shareMeta.js, siteUrl.js and one 1200x630 picture.

Nothing was removed from this guide by this update.

## UPDATE (Week 31 Day 5, seller-first description)

RELATED: [shareMeta.js](../../../../src/lib/shareMeta.js) ([guide](../../lib/shareMeta.md)) · [shareWiring test](../../../../tests/shareWiring.test.mjs)

**What changed.** The home page description (the sentence under the title in Google and on a WhatsApp card) is now the one site sentence: "Business management for Kenyan SMEs. Your shop is open 24 hours, even when you're not. Manage orders, M-Pesa payments, stock and sales, and get discovered on our marketplace." The title stays "Shop from small businesses across Kenya", which is what a visitor sees on this page.

**LINE BY LINE (the new code).**

```js
import { shareMeta, SHARE } from '../../lib/shareMeta';
const HOME_WORDS = {
  title: 'Shop from small businesses across Kenya',
  description: SHARE.description,
};
```

Reading it: `SHARE.description` is the single site sentence kept in shareMeta.js. The home page no longer carries its own copy, so a future edit in one place changes Google, the home page and the share card together.

**Real life.** Someone searches "Rahisisha Biashara" and Google shows the business-management hook, not a shopping line.

**When something goes wrong.** Symptom: Google still shows the old sentence. Cause: Google re-reads pages slowly (days to weeks) and may rewrite snippets itself. Symptom: the home card shows a shopper sentence again. Cause: someone typed a description here instead of SHARE.description (the wiring test names it).

**Reuse in another project.** Keep one site sentence in one file and let every page read it.

Nothing was removed from this guide by this update. The one replaced code line is the old home description.
