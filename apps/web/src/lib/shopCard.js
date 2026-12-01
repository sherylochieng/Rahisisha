// =============================================================================
// FILE: apps/web/src/lib/shopCard.js   (Week 30 Day 3, shop profile)
// =============================================================================
//
// RELATED FILES
//   apps/web/docs/src/lib/shopCard.md                 its guide
//   apps/web/src/components/market/ProductCard.js     the shared card this feeds
//   apps/web/src/lib/productPage.js                   displayPrice (the "From" price for sizes)
//   apps/web/src/lib/productHref.js                   the product page address
//   apps/web/src/lib/stockText.js                     "Few left" / "Sold out" words
//   apps/web/tests/shopCard.test.mjs                  tests this file
//
// WHY THIS FILE EXISTS: turns one of a shop's products (as the API sends it) into the plain "card" the shared ProductCard draws.
// WHY IMPORTANT: the marketplace and every shop draw the same card; this is the only shop-specific translation.
// DANGER: a wrong price here shows the shopper a price the checkout will not charge.
// WHAT IT SOLVES: Real life: the shelf label: name, price (From KES X when sizes differ) and a "Few left" sticker.
// SYSTEM DESIGN: lib layer, pure. Shop page -> THIS -> ProductCard. The server still prices the order.
// SYSTEM DESIGN PRINCIPLE: adapter pattern, DRY (one card for two pages).
// RULES: no shop name on a shop's own page; sold-out shows a word and the card is dimmed.
// HOW TO USE: toShopCard('aminas', product) -> { href, imageUrl, name, price, from, stockWord, soldOut }
// REUSE IN FUTURE PROJECTS: any one-vendor catalogue page that wants the marketplace look.
// WHEN SOMETHING GOES WRONG: no price shown -> the product has no price_cents; no badge -> stock_label missing.
// =============================================================================
import { productHref } from './productHref.js';
import { displayPrice } from './productPage.js';
import { stockText } from './stockText.js';
import { formatKes } from './format.js';

export function toShopCard(slug, product) {
  const shown = displayPrice(product, null);
  const stock = stockText(product.stock_label);
  return {
    href: productHref(slug, product.id),
    imageUrl: product.image_url || null,
    name: product.name,
    price: formatKes(shown.cents),
    from: shown.from,
    stockWord: stock ? stock.text : '',
    soldOut: product.stock_label === 'sold_out',
  };
}
