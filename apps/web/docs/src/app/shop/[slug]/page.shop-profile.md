**FILE: apps/web/src/app/shop/[slug]/page.js** (shop profile additions; add to the existing page.md guide if you have one)

## RELATED FILES

- [apps/web/src/app/shop/[slug]/page.js](../../../../../src/app/shop/%5Bslug%5D/page.js) the file itself
- [apps/web/src/components/shop/ShopTabs.js](../../../../../src/components/shop/ShopTabs.js) the Shop, About, Contact signs
- [apps/web/src/components/shop/ShopSearchArea.js](../../../../../src/components/shop/ShopSearchArea.js) search bar, sort chips and category chips
- [apps/web/src/components/market/ProductCard.js](../../../../../src/components/market/ProductCard.js) the shared product card
- [apps/web/src/lib/shopCard.js](../../../../../src/lib/shopCard.js) turns a product into a card
- [apps/web/src/lib/shopParams.js](../../../../../src/lib/shopParams.js) reads q, sort and tab from the address

## CHANGED (shop profile)

This guide describes only what the shop profile work changed on the shop page. The page already had a long header in the file itself; it was kept.

- The address now carries `?q=` (search), `?sort=` (price_asc, price_desc) and `?tab=` (about, contact). Each is read with `parseSearch`, `parseSort` and `parseTab`, so a hand-edited address never crashes the page.
- `fetchStorefront` is asked with the search and sort; the API does the filtering inside this one shop.
- **Shop tab:** the marketplace-style search area, then the products as `ProductCard` with `photo="tall"` (the whole photo, nothing cut off), no shop name, and the existing `CardAction` button (Add, Choose size or Sold out) under each card. "More products" keeps the search, sort and category.
- **About tab:** the About text (or the one-line description). **Contact tab:** location, delivery areas, hours and delivery note. Phone numbers are never on this page; they are shown only after payment.
- The old row of category pills and the hand-built card were replaced (`CategoryPills.js` is kept as a file).

## WHEN SOMETHING GOES WRONG

| Symptom | Likely cause | Where to look |
|---|---|---|
| A tab shows the Shop tab | the `tab` word is not shop, about or contact | `parseTab` in shopParams.js |
| Search finds nothing | the API has no match, or `q` is over 60 letters | storefront search tests in the API |
| Icons missing | `app/shop/layout.js` was removed | [layout guide](../layout.md) |

## IF YOU ONLY READ THIS PART

The shop page is now three tabs. The Shop tab has the marketplace-style search and tall cards with an Add button. About and Contact show public text only.

## CHANGED (About and Contact page)

- The tabs, and on the Shop tab the search box and chips, sit in one pinned bar (`ShopStickyBar`): they stay at the top while you scroll; on phones the chips tuck away after you scroll.
- About and Contact are one page (`?tab=about`): About text with the shop's aisle cards, then the Contact section. The Contact sign opens it at `#contact`. `?tab=contact` links still work.
- The About page asks the API for `featured` aisles; the header description goes through `tidyLine`.

## CHANGED (shop header)

- The navy board is shorter: shop name, town and the one-line description on the left, Share and Orders on the right. The old tagline line ("Shop online. Pay with M-Pesa.") was removed to save height.
- The Shop, About and Contact signs sit right under it in the same navy (they are the top row of the pinned bar), so header and signs look like one block.
- `ShopShareButton` copies or shares the clean shop link.

## CHANGED (tagline back)

The tagline "Shop online. Pay with M-Pesa." is back under the shop name (the earlier note about removing it is superseded). The town and the one-line description share one line ("Kitengela · Dresses and shoes"). Share sits above Orders, each with its word beside the icon (`OrdersLink variant="row"`).

## CHANGED (centred tabs)

Shop, About and Contact are centred inside the navy header and scroll away with it. On the Shop tab only the search box and the category chips are pinned (they stay while you scroll); the sort chips sit above the products and scroll with the page. The earlier slide-away behaviour is no longer used.
