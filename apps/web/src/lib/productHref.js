// ═══════════════════════════════════════════════════════════
// FILE: apps/web/src/lib/productHref.js
// ═══════════════════════════════════════════════════════════
//
// WHY THIS FILE EXISTS
//   Builds the web address of ONE product's page: /shop/<shop>/p/<product id>.
//   The shop cards link to it, and the product page itself uses it.
//
// WHY IMPORTANT
//   If every screen writes its own "/shop/" + slug + "/p/" + id, one typo
//   gives a broken link on one screen only. One function, one truth (DRY).
//
// DANGER
//   Never put an unchecked value straight into an address. The product id
//   comes from our own API, but encodeURIComponent keeps even a strange value
//   from breaking out of the path.
//
// WHAT IT SOLVES
//   productHref('brio-hardware', '4f0c...') -> '/shop/brio-hardware/p/4f0c...'
//
// SYSTEM DESIGN PRINCIPLE
//   Single source of truth for addresses (same idea as shopHref.js for the
//   shop page). A pure function with no imports, so it is trivial to test.
//
// RULES
//   1. The shape is always /shop/<slug>/p/<id>. If the route folder under
//      app/shop/[slug]/p/[id] is ever renamed, change it HERE only.
//   2. Both parts are encoded.
//
// PRACTICAL EXAMPLE
//   <Link href={productHref(slug, product.id)}>...</Link>
//
// DECISIONS
//   Its own tiny file (not inside shopHref.js) so a plain `node --test` can
//   import it: shopHref.js imports without the .js ending, which plain Node
//   cannot resolve.
//
// WHERE USED
//   app/shop/[slug]/page.js (the cards) and the product page.
//
// TRADEOFFS
//   + Tiny and safe. - One more small file.
//
// HOW TO USE
//   import { productHref } from '../lib/productHref';
//
// PIECE BY PIECE
//   encodeURIComponent = putting the address in an envelope so odd characters
//   cannot tear it open. The slash and the "p" are fixed text; only the two
//   variable parts are encoded.
// ═══════════════════════════════════════════════════════════

export function productHref(slug, productId) {
  return `/shop/${encodeURIComponent(slug)}/p/${encodeURIComponent(productId)}`;
}
