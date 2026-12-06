# products/page.js: The Products List

**File:** `apps/web/src/app/(authed)/products/page.js`
**Doc:** `apps/web/docs/src/app/products.page.md`
**Added:** Week 29 Day 4 follow-up

---

## WHY THIS FILE EXISTS

The page behind the sidebar's Products link: a paged list of the shop's products with name, price, SKU and status, and an Add product button.

## WHY IMPORTANT

Products are what customers buy. The owner needs to see all of them, not only the five newest on the dashboard.

## DANGER

- Server Component: no `'use client'`, no database, no pool.
- Money arrives as cents and is shown with `formatKes`.
- The cursor from the address bar is accepted only if it looks like a UUID, otherwise page one is shown.
- If the API fails, `serverGetPage` throws, so an empty list that looks real is never shown.

## WHAT IT SOLVES

A paged, read-only list drawn on the server, with the shared empty state for a new shop.

## SYSTEM DESIGN PRINCIPLE

The page never touches the database. It calls `GET /v1/products`, and the tenant-scoped connection keeps other shops out.

## RULES

- 20 products per page.
- Only Next page and Back to first page (the products API pages forward by id).
- No SKU shows a dash, not `null`.

## PRACTICAL EXAMPLE

Brio Hardware sees `Cement 50kg  KES 750.00  active` and `Hammer  KES 450.00  active`.

## TRADEOFFS

+ Simple and fast. - No search, filter, edit or delete yet.

## PIECE BY PIECE (simple words, real-life examples)

### PAGE_SIZE and UUID_PATTERN

Rows per page, and the shape a real bookmark must have.

### STATUS_STYLES

Colour stickers: green for active, grey for draft, amber for archived.

### The header

The title on the left and the Add product button on the right; the button drops under the title on a small screen.

### The list

Name, price and SKU on the left, status tag on the right.

### The paging links

Back to first page and Next page, shown only when they make sense.

---

*Written by AI at Sheryl's request (declared in `AI_AUDIT_week_29_day4.md`, follow-up section). Last updated 18 November 2026.*

## ADDED IN BATCH 4a-3 (Week 30 Day 3): CATEGORIES ON THE OWNER'S LIST

- Filter buttons above the list: All, each aisle the shop uses, and "No category" when some product still needs filing (`CategoryPills` with `hrefFor`). No buttons appear until at least one product is filed.
- Each row shows the aisle name as a small tag, or a soft "No category".
- `?category=` is read with `parseCategory`; "Next page" and "Back to first page" keep it (`productsHref`). An empty filter shows "No products in this category".
- Two requests, asked together: the products and `/products/categories`. Nothing removed.

---

## ADDED IN BATCH 4c-3b (Week 30 Day 3): STOCK ON EACH ROW

Each product row now has a stock line under the category tag: "12 in stock" (or "12 in stock in 3 choices" when it has several sizes), or a soft grey "Stock not counted" when the product has no sizes and no number. A `StockBadge` ("Few left" / "Sold out") is shown beside it when relevant. The numbers come from the API's list (`stock_total`, `sizes_count`, `stock_label`, added in Batch 4c-3a); the owner sees the real total because this is her own list. Nothing was removed: photo, name, price, SKU, category, status tag, Edit and Delete are unchanged.

## ADDED IN FEATURE 3 (Week 30 Day 3): SMALLER PHOTOS IN THE LIST

Each row's photo now uses `photoUrl(product.image_url, 'thumb')`: Cloudinary sends a small 200 px copy instead of the full 3 to 5 MB picture, so the list loads faster and uses less data. `image_url` is still the cover (the first of the product's photos). Nothing was removed; the grey box for "no photo" is unchanged.

## ADDED IN PRODUCTS PAGE STEP 2b (Week 30 Day 3): THE NEW SCREEN
The page now draws the approved mockup in the project theme: the shop link bar ([ShopLinkBar](../components/owner/ShopLinkBar.md)), "Needs your attention" ([AttentionBox](../components/owner/AttentionBox.md)), filter pills with counts and a search ([ProductsToolbar](../components/owner/ProductsToolbar.md)), the category pills, and one [ProductRow](../components/owner/ProductRow.md) per product (two switches, six equal-size buttons, quick stock panel). All rules come from [productsView](../lib/productsView.md).
**What the page does:** reads the address safely (`parseProductsParams`), builds the shop address from the login session, asks the API for the list, the pill numbers (`/products/summary`) and the categories at the same time, and keeps filters and search when you change category or turn the page.
**Moved or replaced (nothing lost):** `PAGE_SIZE` and the cursor check moved to productsView; the coloured status tag became the Visible to buyers switch; the inline row and stock lines became ProductRow and `rowView`.
**Not built:** sorting (Newest / Low stock first / A-Z) needs an API change because the API pages by id.
**If something looks wrong:** pills show no numbers = `/products/summary` failed; share buttons grey on a visible product = `ROOT_DOMAIN` or the shop word; a filter does nothing = the word is not one of the lists in productsView.

## UPDATE (Week 30 Day 5, products page revamp, batch A)
**What the page does now (nothing removed):** under the shop link bar it draws [ProductsOverviewCards](../components/owner/ProductsOverviewCards.md) (four cards from the same counts as the pills; only when the shop has products). The search, pills and aisle signs are in one **pinned** block (`sticky top-0 z-20`, page background colour, a thin line under it), so they stay in view while the products scroll. The search is the Explore shops look and now receives the categories for its dropdown (`categories={aisleButtons}`); `CategoryPills` gets `spacing="mb-0"`. Each product gets `number={index + 1}`.
**Why each pinned class:** `sticky top-0` pins it; `z-20` keeps it above the cards; `bg-gray-50` matches the page so cards do not show through; `-mx-4 px-4 sm:-mx-8 sm:px-8` cancels and re-adds the page padding so the bar spans the full width; `border-b` marks its edge; `space-y-3` (was 6) keeps it short.
**Not pinned on purpose:** the overview cards (too tall on a phone) and the "Needs your attention" box.
**If something looks wrong:** the bar does not stick = a parent got `overflow: hidden/auto` (sticky stops working inside those); the products show through behind the bar = `bg-gray-50` was removed; clicking a pill lands too high = `scroll-mt-4` on the anchor.


---

## UPDATE (Week 30 Day 5): sort

`keep` now includes `sort`, so Next page, Back to first page and the aisle signs keep the chosen order. The category row is now a flex row: the aisle signs on the left, and [ProductsSortSelect](../components/owner/ProductsSortSelect.md) at the far right (only when the shop has products). The page asks the API with `listQuery(params)`, which adds `?sort=oldest` when chosen.

## UPDATE (6 Dec, Products page on the shared UI kit): shared kit layout

The page is now: [PageHeader](../components/shared/PageHeader.md) with Add product, the shop link bar, four [StatTile](../components/shared/StatTile.md) filters, the pinned search and pills, the grey [ColumnHeaderBar](../components/shared/ColumnHeaderBar.md) and one ProductRow card per product. Removed from the page (files kept in the repo, unused here): the Needs your attention box (the tiles and pills carry the counts and each card has its own red or orange strip), the aisle pills (the category picker holds the aisles) and the separate sort box (moved into the toolbar). Paging links and the footnote are unchanged.
