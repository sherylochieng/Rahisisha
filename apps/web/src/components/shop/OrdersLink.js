// =============================================================================
// FILE: apps/web/src/components/shop/OrdersLink.js   (Batch 1, single-shop flow)
// =============================================================================
// RELATED FILES
//   - apps/web/docs/src/components/shop/OrdersLink.md      its guide
//   - apps/web/src/app/shop/[slug]/page.js                  shop header uses it
//   - apps/web/src/app/shop/[slug]/p/[id]/page.js           product header uses it
//   - apps/web/src/app/shop/[slug]/orders/page.js           where it leads (this shop's baskets and orders)
//   - apps/web/src/components/shop/BasketLink.js            the old header Basket pill (no longer used)
//
// WHY THIS FILE EXISTS: the header now holds ONE thing, Orders. The basket lives in the bar below.
// WHY IMPORTANT: two basket buttons competed for space and confused shoppers.
// DANGER: if it linked to checkout again, shoppers would land on a payment page when they want a receipt.
// WHAT IT SOLVES: Real life: the "receipts" hook behind a shop counter, always in the same place.
// SYSTEM DESIGN: component layer, server-safe (no state). Header -> OrdersLink -> /my-orders.
//   Must never read the basket. Used by every shop page header.
// SYSTEM DESIGN PRINCIPLE: single responsibility; DRY (one icon link for all headers).
// RULES: icon + word "Orders" (an icon alone is not clear); at least 44px tall; inline SVG so it
//   works on shop pages, which do not load the icon font.
// HOW TO USE: <OrdersLink />  inside the header's right side.
// REUSE IN FUTURE PROJECTS: a school fee app's "Receipts" link; a farm marketplace's "My deliveries".
//   Change the href, label and icon path.
// WHEN SOMETHING GOES WRONG: icon missing -> the SVG path was edited; link 404 -> my-orders route moved.
// =============================================================================
import Link from 'next/link';

// (single-shop flow) `slug` sends the shopper to THIS shop's own orders page, not the marketplace.
// (shop header) variant="row": the icon and the word side by side in a bordered button, used in the stacked Share / Orders pair.
export default function OrdersLink({ slug, variant = 'stack' }) {
  if (variant === 'row') {
    return (
      <Link
        href={`/shop/${slug}/orders`}
        aria-label="My orders"
        className="flex min-h-[36px] min-w-[96px] items-center gap-2 rounded-lg border border-white/30 px-3 text-white transition hover:bg-white/10 active:bg-white/20"
      >
        <svg aria-hidden="true" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
          <path d="M5 21v-16a2 2 0 0 1 2 -2h10a2 2 0 0 1 2 2v16l-3 -2l-2 2l-2 -2l-2 2l-2 -2l-3 2" />
          <path d="M9 7h6m-6 4h6m-2 4h2" />
        </svg>
        <span className="text-xs font-semibold">Orders</span>
      </Link>
    );
  }
  return (
    <Link
      href={`/shop/${slug}/orders`}
      aria-label="My orders"
      className="flex min-h-[44px] shrink-0 flex-col items-center justify-center rounded-lg px-2 text-white transition hover:bg-white/10 active:bg-white/20"
    >
      {/* A receipt (Tabler "receipt" shape), drawn inline. Decoration: the word below says it. */}
      <svg aria-hidden="true" viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <path d="M5 21v-16a2 2 0 0 1 2 -2h10a2 2 0 0 1 2 2v16l-3 -2l-2 2l-2 -2l-2 2l-2 -2l-3 2" />
        <path d="M9 7h6m-6 4h6m-2 4h2" />
      </svg>
      <span className="mt-0.5 text-[11px] font-semibold leading-none">Orders</span>
    </Link>
  );
}
