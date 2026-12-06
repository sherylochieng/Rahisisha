// =============================================================================
// FILE: apps/web/src/app/(authed)/products/page.js
// =============================================================================
//
// WHY THIS FILE EXISTS:
// - The "Products" link in the sidebar needs a page. This is the owner's list
//   of everything the shop sells: name, price, status and code (SKU)
//
// WHY IMPORTANT:
// - Products are what customers buy. The owner must be able to see them all,
//   not only the five newest that the dashboard shows
//
// DANGER (if this file does not exist):
// - "Products" stays greyed out as "soon", and a shop can never review its
//   catalogue
//
// WHAT IT SOLVES:
// - A paged list of this shop's products, drawn on the server, with Edit and
//   Delete on every row
// - A friendly empty box for a brand-new shop
// - Week 30: a small photo beside each product (a grey box when it has none)
//
// SYSTEM DESIGN PRINCIPLE: The page never touches the database
// - It calls GET /v1/products through serverGetPage. The API answers through
//   the tenant-scoped connection, so only this shop's rows ever come back
//
// RULES:
// - Server Component: no 'use client', no database, no pool
// - Money arrives in whole cents (price_cents). Turn it into KES only for
//   DISPLAY, with formatKes from lib/format.js
// - The bookmark (cursor) comes from the address bar, which anyone can edit.
//   We accept only a real id shape (a UUID). Anything else is ignored and the
//   first page is shown, so a mangled address never crashes the page
// - If the API fails, serverGetPage THROWS, so we never show an empty list
//   that looks real
// - This page READS the list. Adding is at /products/new and editing at
//   /products/[id]/edit. Delete is a button in each row (DeleteProductButton,
//   a small client component placed inside this server page)
//
// DECISIONS:
// 1. 20 products per page (the API allows up to 100)
// 2. Only a "Next page" and "Back to first page" link. The products API pages
//    forward by id, so there is no "previous page" link
// 3. A product with no SKU shows a dash, not the word "null"
// 4. (Week 30) Edit and Delete sit on their own line under each product, so
//    they fit on a phone screen
// 5. (Week 30) A 48 px square photo on the left of each row. No photo = a plain
//    grey box, so rows line up and a missing photo never looks broken
//
// PRACTICAL EXAMPLE:
// - Brio Hardware opens /products and sees "Cement 50kg  KES 750.00  active"
//   and "Hammer  KES 450.00  active"
//
// WHERE USED:
// - Sidebar.js and MobileNav.js link to /products
//
// TRADEOFFS:
// + Simple and fast. The only client-side piece is the Delete button
// - No search or filter yet, and one small photo per product only (no gallery)
//
// HOW TO USE:
// - Open /products while logged in. The (authed) layout runs the login check
//
// UPDATE (Week 30 Day 5, products page revamp, batch A): nothing was removed, these were added or adjusted.
//   1. Four overview cards under the shop link bar (components/owner/ProductsOverviewCards.js, rules in lib/productsOverview.js).
//   2. The search, pills and aisle signs are PINNED (sticky top-0) so they stay in view while the products scroll.
//   3. The search is the Explore shops look and gets the categories for its dropdown (ProductsToolbar, categories prop).
//   4. Each product card gets a number (index + 1 on this page) and may get a warning strip (lib/productAttention.js).
//   Adjusted: the pinned wrapper space-y-6 became space-y-3 so the pinned bar stays short.
//   Real life: you scroll through 20 products with the search always at the top, and the problem products wear coloured bands.
// =============================================================================
//
//
// UPDATE (6 Dec, Products page on the shared UI kit, Option A): the page is now PageHeader + shop link bar + four StatTile filters +
//   the pinned search and pills + the grey ColumnHeaderBar + ProductRow cards. The "Needs your attention" box and the aisle pills
//   were removed from the page because the same information is on the page already (the tiles and pills carry the counts, the red or
//   orange strip on each card says what needs doing, and the category picker holds the aisles). Paging links and the footnote are
//   unchanged. AttentionBox.js, CategoryPills.js and ProductsSortSelect.js are kept in the repo, unused here.

import Link from 'next/link';
import { headers } from 'next/headers';

import { serverGet, serverGetPage } from '../../../lib/serverApi';
import { requireSession } from '../../../lib/session';
import { buildShopUrl } from '../../../lib/shopUrl';
import { productsHref } from '../../../lib/productsHref';
import { NO_CATEGORY } from '../../../lib/shopParams';
import { PRODUCTS_GRID, PRODUCTS_COLUMNS } from '../../../lib/productsColumns';
import {
  parseProductsParams, listQuery, pillsFor, emptyMessage, FILTERS_ANCHOR,
} from '../../../lib/productsView';
import EmptyState from '../../../components/shared/EmptyState';
import PageHeader from '../../../components/shared/PageHeader';
import ColumnHeaderBar from '../../../components/shared/ColumnHeaderBar';
import ShopLinkBar from '../../../components/owner/ShopLinkBar';
import ProductsToolbar from '../../../components/owner/ProductsToolbar';
import ProductRow from '../../../components/owner/ProductRow';
import ProductsOverviewCards from '../../../components/owner/ProductsOverviewCards';

// searchParams is a Promise in this version of Next.js
export default async function ProductsPage({ searchParams }) {
  // STEP 1: read the address bar safely. Unknown words and bad bookmarks are ignored, never trusted.
  const params = parseProductsParams(await searchParams);
  const { category, cursor } = params;

  // STEP 1b: the shop's public address, built from the login session (never from the visitor).
  // A bad shop word gives null and the share buttons switch off.
  const { tenant } = await requireSession();
  const host = (await headers()).get('host');
  const shopUrl = buildShopUrl({ slug: tenant.slug, host, rootDomain: process.env.ROOT_DOMAIN });

  // STEP 2: ask the API for the list, the numbers for the pills, and the aisles, all together
  // so the page waits only once. While we wait here, Next.js shows loading.js
  const [{ data: products, nextCursor }, counts, aisles] = await Promise.all([
    serverGetPage(`/products${listQuery(params)}`),
    serverGet('/products/summary'),
    serverGet('/products/categories'),
  ]);

  // The aisle buttons: the aisles in use, plus "No category" when something still needs filing.
  const aisleButtons =
    aisles.categories.length === 0
      ? []
      : [
          ...aisles.categories,
          ...(aisles.uncategorised ? [{ slug: NO_CATEGORY, name: 'No category' }] : []),
        ];

  // The other choices, kept when the owner changes aisle or turns the page.
  const keep = { show: params.show, marketplace: params.marketplace, stock: params.stock, q: params.q, sort: params.sort };
  const empty = emptyMessage(params);

  return (
    <div className="space-y-5">
      {/* Title on the left, Add product on the right. It drops under the title on a phone. */}
      <PageHeader title="Products" subtitle="What you sell, what buyers can see, and what needs you">
        <Link
          href="/products/new"
          className="rounded-lg bg-brand-orange px-4 py-2 text-sm font-semibold text-white hover:opacity-90"
        >
          Add product
        </Link>
      </PageHeader>

      {/* THE SHOP LINK: copy it or send it on WhatsApp. Hidden when the address is unknown. */}
      <ShopLinkBar url={shopUrl} shopName={tenant.name} />

      {/* THE FOUR TILES: All products, Running low, Sold out, Not counted. Each is a link to that list; the lit one links back to All.
          Only when the shop has products. */}
      {counts.all > 0 && <ProductsOverviewCards counts={counts} params={params} />}

      {/* THE LANDING SPOT and the PINNED BAR: clicking a pill or a tile lands here (the address ends in #products-filters), so the
          search and the pills stay visible with the products just below. sticky top-0 keeps them in view while the cards scroll. */}
      <div id={FILTERS_ANCHOR} className="sticky top-0 z-20 -mx-4 scroll-mt-4 space-y-3 border-b border-gray-200 bg-gray-50 px-4 py-3 sm:-mx-8 sm:px-8">
        {counts.all > 0 && <ProductsToolbar pills={pillsFor(counts, params)} params={params} categories={aisleButtons} />}
      </div>

      {/* NOTHING TO SHOW */}
      {products.length === 0 ? (
        <EmptyState title={empty.title} message={empty.message} />
      ) : (
        <>
          {/* THE GREY TITLE BAR over the list (from the sm breakpoint up), then one card per product. */}
          <ColumnHeaderBar columns={PRODUCTS_COLUMNS} gridClass={PRODUCTS_GRID} />
          <ul className="space-y-2">
            {products.map((product) => (
              <ProductRow
                key={product.id}
                product={product}
                shopUrl={shopUrl}
                shopName={tenant.name}
                slug={tenant.slug}
              />
            ))}
          </ul>
        </>
      )}

      {/* PAGING links. Both keep the filters and the search. */}
      <div className="flex items-center justify-between text-sm">
        {cursor ? (
          <Link href={productsHref({ ...keep, category })} className="text-brand-orange font-medium hover:underline">
            Back to first page
          </Link>
        ) : <span />}
        {nextCursor && (
          <Link
            href={productsHref({ ...keep, category, cursor: nextCursor })}
            className="text-brand-orange font-medium hover:underline"
          >
            Next page
          </Link>
        )}
      </div>

      <p className="text-xs text-gray-400">
        Buyers never see your exact numbers, only &quot;In stock&quot;, &quot;Only 2 left&quot; or &quot;Sold out&quot;.
        Hidden products stay in your list but are not shown to buyers.
      </p>
    </div>
  );
}
