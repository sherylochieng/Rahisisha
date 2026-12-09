// ═══════════════════════════════════════════════════════════
// FILE: apps/web/src/lib/publicApi.js
// ═══════════════════════════════════════════════════════════
//
// WHY THIS FILE EXISTS
//   The public shop page has no logged-in owner. serverApi.js always sends
//   the login cookie and redirects to /login when there is none, which is
//   exactly wrong for a customer. This file is the public twin: it calls
//   the API's public door (GET /v1/storefront/:slug) with NO cookie and
//   never redirects to login.
//
// WHY IMPORTANT
//   If the public page used serverApi.js, every customer would be thrown
//   to the login page. If it forwarded a cookie, an owner's login would
//   leak into a public request. Keeping the two files apart makes both
//   mistakes impossible.
//
// DANGER (what breaks without it)
//   - Customers see the login page instead of the shop.
//   - Someone "fixes" serverApi.js to allow no cookie, and a private page
//     becomes reachable without login.
//
// WHAT IT SOLVES
//   One small, tested place that fetches a shop's public products, and
//   turns the API's answers into three clear results for the page:
//     - the shop and its products,
//     - null (no such shop, so the page shows "not found"),
//     - or an error (the page's error screen).
//
// SYSTEM DESIGN PRINCIPLE
//   "Public and private code paths never share a fetch helper." The
//   private helper trusts a cookie; the public helper trusts nothing and
//   asks only for public data.
//
// RULES (never break these)
//   1. NEVER attach a cookie or token here.
//   2. NEVER redirect to /login from this file.
//   3. Always cache: 'no-store'. A shop owner who just hid a product must
//      not see it still on sale for an hour.
//   4. encodeURIComponent on anything that goes into the URL.
//   5. Only call /storefront/... from this file. Private endpoints belong
//      in serverApi.js.
//
// PRACTICAL EXAMPLES
//   const page = await fetchStorefront('brio-hardware');
//   page.shop.name, page.products, page.nextCursor
//   const next = await fetchStorefront('brio-hardware', page.nextCursor);
//   await fetchStorefront('nobody')   // -> null
//
// DECISIONS
//   - A bad bookmark (400) is not shown as an error to a customer. We show
//     them the first page instead, because they most likely edited the
//     address or an old link went stale.
//   - Any other failure (500, 503, network) throws, so Next.js shows the
//     error screen and the owner can see something is wrong.
//
// WHERE YOU WILL USE THIS
//   app/shop/[slug]/page.js now. Later the cart and checkout pages.
//
// TRADEOFFS
//   + Tiny and easy to read.
//   - No caching, so every visit asks the API. Fine for now; later we can
//     cache for a few seconds.
//
// HOW TO USE
//   import { fetchStorefront } from '../../../lib/publicApi';
//
// AI AUDIT NOTE
//   Written by AI at Sheryl's request (follow-up to Week 29 Day 4).
//   Declared in docs/AI_AUDIT_week_29_day4.md.
//
// ═══════════════════════════════════════════════════════════
// EXPLAINED PIECE BY PIECE (real life + where / when / how)
// ═══════════════════════════════════════════════════════════
//
// 1. API_URL  =  "THE ADDRESS OF THE WAREHOUSE"
//    NEXT_PUBLIC_API_URL already ends in /v1, so we add /storefront/...
//
// 2. fetch(..., { cache: 'no-store' })  =  "ALWAYS LOOK AT THE SHELF NOW"
//    Real life: a shopkeeper who sold the last cement bag does not want a
//    customer shown a photo from yesterday.
//
// 3. status 404 -> null  =  "NO SUCH SHOP"
//    The page turns null into Next.js's not-found screen.
//
// 4. status 400 -> try again without the bookmark  =  "START FROM PAGE ONE"
//    A stale or edited link is not the customer's fault.
//
// 5. !res.ok -> throw  =  "SOMETHING IS REALLY WRONG"
//    A server fault is not hidden behind a friendly lie.
// ═══════════════════════════════════════════════════════════

// (Batch 4a-2) the ?category=...&cursor=... tail is written by shopParams
import { shopQuery } from './shopParams';
// (Week 31 Day 3, How customers buy) cleanBuying turns the buying answer into a trusted object (falls back to Order now only).
import { cleanBuying } from './shopperBuying.js';

const API_URL = process.env.NEXT_PUBLIC_API_URL;

// (Week 30 Day 3, Batch 4a-2) `category` is an optional aisle word like 'shoes'.
// It filters the products and is remembered across "More products" pages.
// (Shop profile) `extra` = { q, sort }: the shopper's search words and sort word, both optional.
export async function fetchStorefront(slug, cursor = null, category = null, extra = {}) {
  const base = shopQuery({ category, cursor, q: extra.q ?? null, sort: extra.sort && extra.sort !== 'newest' ? extra.sort : null }); // one place writes the tail
  // (About and Contact page) extra.featured asks for the shop's biggest aisles with a cover photo (only the About section needs them).
  const qs = extra.featured ? `${base}${base ? '&' : '?'}featured=1` : base;

  const res = await fetch(
    `${API_URL}/storefront/${encodeURIComponent(slug)}${qs}`,
    { cache: 'no-store' }
  );

  // No such shop (or a closed one): the page shows "not found"
  if (res.status === 404) return null;

  // A stale or edited bookmark: start again from the first page
  if (res.status === 400 && cursor) return fetchStorefront(slug, null, category, extra);

  if (!res.ok) {
    throw new Error(`Storefront ${slug} failed with status ${res.status}`);
  }

  const json = await res.json();
  return {
    shop: json.data.shop,
    products: json.data.products,
    // (Batch 4a-2) the aisles this shop uses: [{ slug, name }] (empty = none)
    categories: json.data.categories ?? [],
    nextCursor: json.nextCursor ?? null,
    featured: json.data.featured ?? [],   // (About and Contact page) empty unless asked for
  };
}
// ═══════════════════════════════════════════════════════════
// (Feature 3b) fetchStorefrontProduct: ONE product for the public product page
// ═══════════════════════════════════════════════════════════
//   WHAT: asks GET /v1/storefront/<slug>/products/<id> and returns
//         { shop, product }, or null when the API says 404 (no such PUBLIC
//         product: a draft, a removed one, a made-up id, another shop's).
//   WHY null AND NOT AN ERROR: "not found" is a normal answer for a stranger
//         with an old link. The page turns null into the friendly 404 screen.
//         Any other failure (the API is down) throws, so Next.js shows the
//         error page instead of a wrong "not found".
//   WHY no-store: a price or stock change must show at once, the same rule
//         as the shop window above.
//   REAL LIFE: asking the assistant "do you have this one?" She either brings
//         it (the product) or says "no" (null); a fire alarm (a thrown error)
//         is a different thing.
export async function fetchStorefrontProduct(slug, productId) {
  const res = await fetch(
    `${API_URL}/storefront/${encodeURIComponent(slug)}/products/${encodeURIComponent(productId)}`,
    { cache: 'no-store' }
  );

  // A plain "no such product": the page shows its not-found screen.
  if (res.status === 404) return null;

  // Anything else that is not a success is a real problem.
  if (!res.ok) {
    throw new Error(`Product ${productId} of ${slug} failed with status ${res.status}`);
  }

  const json = await res.json();
  return { shop: json.data.shop, product: json.data.product };
}

// =============================================================================
// (Week 31 Day 3, How customers buy) fetchStorefrontBuying(slug) -> the shop's buying answer, always a trusted object.
// Real life: before drawing the buttons the page reads the shop window sign. If the sign cannot be read (network, an older API),
// cleanBuying() returns the old behaviour (Order now only), so a hiccup never closes a shop. Related: lib/shopperBuying.js.
// =============================================================================
export async function fetchStorefrontBuying(slug) {
  try {
    const res = await fetch(`${API_URL}/storefront/${encodeURIComponent(slug)}/buying`, { cache: 'no-store' });
    if (!res.ok) return cleanBuying(null);
    const json = await res.json();
    return cleanBuying(json && json.data);
  } catch {
    return cleanBuying(null);
  }
}
