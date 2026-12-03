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

import Link from 'next/link';
import { headers } from 'next/headers';

// serverGet / serverGetPage: call the API as the logged-in visitor, on the server
import { serverGet, serverGetPage } from '../../../lib/serverApi';
// (Week 30 Day 3, Products page 2b) the shop's own details, for the shop link and share buttons
import { requireSession } from '../../../lib/session';
import { buildShopUrl } from '../../../lib/shopUrl';
// (Batch 4a-3) category filter buttons and their addresses
import CategoryPills from '../../../components/shared/CategoryPills';
import { productsHref } from '../../../lib/productsHref';
import { NO_CATEGORY } from '../../../lib/shopParams';
// (2b) every rule of this screen lives in lib/productsView.js; this page only draws
import {
  parseProductsParams, listQuery, pillsFor, emptyMessage, anchorHref, FILTERS_ANCHOR,
} from '../../../lib/productsView';
import EmptyState from '../../../components/shared/EmptyState';
import ShopLinkBar from '../../../components/owner/ShopLinkBar';
import AttentionBox from '../../../components/owner/AttentionBox';
import ProductsToolbar from '../../../components/owner/ProductsToolbar';
import ProductsSortSelect from '../../../components/owner/ProductsSortSelect';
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
    <div className="space-y-6">
      {/* Title on the left, Add product on the right. flex-wrap drops the button under the title on a phone. */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-display text-2xl font-bold text-brand-navy">Products</h1>
        <Link
          href="/products/new"
          className="rounded-lg bg-brand-orange px-4 py-2 text-sm font-semibold text-white hover:opacity-90"
        >
          Add product
        </Link>
      </div>

      {/* (2b) THE SHOP LINK: copy it or send it on WhatsApp. Hidden when the address is unknown. */}
      <ShopLinkBar url={shopUrl} shopName={tenant.name} />

      {/* (Week 30 Day 5, batch A) THE OVERVIEW CARDS: All products, Running low, Sold out, Not counted. Each is a link
          to that list; the lit one links back to All. Only when the shop has products. They scroll away with the page
          (they are tall); the search and pills below are the pinned part. */}
      {counts.all > 0 && <ProductsOverviewCards counts={counts} params={params} />}

      {/* (2b) WHAT NEEDS YOU: sold out, low, never counted, hidden. Draws nothing when all is well. */}
      <AttentionBox counts={counts} />

      {/* (2c) THE LANDING SPOT. Clicking a pill, an aisle or an attention button lands here (the address ends
          in #products-filters), so the pills and the search stay visible with the products just below.
          scroll-mt-4 leaves a little air above it. Next page / Back to first page still go to the top. */}
      {/* (Week 30 Day 5, batch A) PINNED: sticky top-0 keeps the search, the pills and the aisle signs in view while the
          products scroll underneath. z-20 keeps it above the product cards; bg-gray-50 matches the page so cards do not show
          through; -mx and px cancel and re-add the page padding so the bar spans the full width; a thin line under it
          marks the edge. space-y-3 (was 6) keeps the pinned bar short. */}
      <div id={FILTERS_ANCHOR} className="sticky top-0 z-20 -mx-4 scroll-mt-4 space-y-3 border-b border-gray-200 bg-gray-50 px-4 py-3 sm:-mx-8 sm:px-8">
        {/* (2b) THE FILTERS AND SEARCH. Only when the shop has products at all. */}
        {counts.all > 0 && <ProductsToolbar pills={pillsFor(counts, params)} params={params} categories={aisleButtons} />}

        {/* (Batch 4a-3) THE AISLE SIGNS: All, Food and groceries, Shoes, No category */}
        {/* (Day 5) The aisle signs on the left, the order box (Newest first / Oldest first) at the far right. */}
        <div className="flex items-start gap-3">
          <div className="min-w-0 flex-1">
            <CategoryPills
              categories={aisleButtons}
              active={category}
              spacing="mb-0"
              hrefFor={(c) => anchorHref(productsHref({ ...keep, category: c }))}
            />
          </div>
          {counts.all > 0 && <ProductsSortSelect params={params} />}
        </div>
      </div>

      {/* STEP 3a: nothing to show */}
      {products.length === 0 ? (
        <EmptyState title={empty.title} message={empty.message} />
      ) : (
        <>
          {/* STEP 3b: the list. Each product is its own card (ProductRow) with a gap between cards,
              so one product is easy to tell from the next. */}
          <ul className="space-y-4">
            {products.map((product, index) => (
              <ProductRow
                key={product.id}
                product={product}
                shopUrl={shopUrl}
                shopName={tenant.name}
                slug={tenant.slug}
                number={index + 1}
              />
            ))}
          </ul>
        </>
      )}

      {/* STEP 4: paging links. Both keep the filters and the search. */}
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

// =============================================================================
// PIECE BY PIECE
// =============================================================================
// PAGE_SIZE            : how many rows per page. Real life: how many items fit
//                        on one shelf before you start the next shelf
// UUID_PATTERN         : the shape of a real product id. Real life: a ticket
//                        number must look like a ticket number, or the clerk
//                        ignores it
// STATUS_STYLES        : colour stickers (green = on sale, grey = draft,
//                        amber = archived). An unknown status gets grey
// await searchParams   : reads ?cursor=... from the address bar
// cursor               : the bookmark. Only used if it looks like a real id
// serverGetPage(...)   : asks the API for this shop's products, on the server
// products.length === 0: nothing to show, so the friendly empty box appears
// formatKes(...)       : turns whole cents into shillings for display only
// product.sku || '—'   : no code? show a dash instead of "null"
// nextCursor           : the API's bookmark for the following page, or null
//                        when this is the last page
//
// Week 30 additions
// Edit link            : a normal link to /products/<id>/edit, the page that
//                        opens the form with the old values filled in. Real
//                        life: a pen mark beside a line in the stock book,
//                        "tap here to correct this one"
// DeleteProductButton  : the Delete button with the "are you sure?" step. This
//                        page stays a SERVER page and the button is one small
//                        CLIENT piece placed inside it. Real life: the shop
//                        window is the server, and the button is one little
//                        lever a customer can pull
// product.image_url   : the photo address the API now returns for each product
// <img src=...>        : draws the photo. A plain img because the picture is
//                        hosted at Cloudinary. Real life: the small photo
//                        stuck next to each line in a catalogue
// h-12 w-12 object-cover: a 48 px square; object-cover crops to fit without
//                        stretching. Real life: a passport-style crop
// loading="lazy"       : the phone fetches a photo only when it scrolls near.
//                        Saves data bundles on long lists
// grey box (no photo)  : keeps every row the same height and alignment
// alt={product.name}   : words for screen readers and for when the photo
//                        fails to load
// flex-wrap + w-full   : on a narrow phone the row would be too crowded with
//                        name, price, status, Edit and Delete. These drop the
//                        actions onto their own line under the product
// =============================================================================

// =============================================================================
// ADDED IN BATCH 4c-3b (Week 30 Day 3): STOCK ON EACH ROW
// =============================================================================
// product.stock_total / sizes_count / stock_label : three fields the API adds to every product in
//     this list (Batch 4c-3a). stock_total is the REAL number: this is the owner's own list.
// "Stock not counted" : a product with no sizes and no stock number. Soft grey, not "0 in stock",
//     because we do not know, and 0 would look like an emergency.
// <StockBadge label={...} /> : the shared tag. It draws "Sold out" or "Few left" and nothing for a
//     normal product, so a healthy list stays calm. (Same component the public shop page uses.)
// Nothing removed: photo, name, price, SKU, category, status tag, Edit and Delete are as before.

// =============================================================================
// ADDED IN PRODUCTS PAGE STEP 2b (Week 30 Day 3): THE NEW SCREEN
// =============================================================================
// This page was rewritten to match the approved mockup. What it does now:
//   parseProductsParams(await searchParams) : reads show / marketplace / stock / q / category / cursor safely
//   requireSession + buildShopUrl           : the shop's public address, built on the server from the session
//   serverGet('/products/summary')          : the numbers for the pills and the attention box
//   <ShopLinkBar>, <AttentionBox>, <ProductsToolbar>, <CategoryPills>, <ProductRow> : the pieces, each in its own file
//   emptyMessage(params)                    : the right words when nothing matches
// Paging links keep the filters and the search (the `keep` object).
// Moved or replaced from the old page (nothing is lost, it now lives elsewhere):
//   PAGE_SIZE                -> lib/productsView.js (PAGE_SIZE, used through listQuery)
//   UUID_PATTERN             -> lib/productsView.js (parseProductsParams checks the cursor)
//   STATUS_STYLES + status tag -> replaced by the "Visible to buyers" switch in ProductRow
//   the inline row markup    -> components/owner/ProductRow.js
//   the inline stock lines   -> rowView() in lib/productsView.js, drawn in ProductRow
// Not built yet: sorting (Newest / Low stock first / A-Z). The API pages by id, so sorting needs an API change.
// =============================================================================
