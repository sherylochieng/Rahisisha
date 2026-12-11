# app/shop/[slug]/p/[id]/page.js: the public product page

**FILE:** `apps/web/src/app/shop/[slug]/p/[id]/page.js`   **Added in:** Week 30 Day 3, Feature 3b
**Address:** `/shop/<shop>/p/<product id>`

## 1. WHY THIS FILE EXISTS
What a shopper sees after tapping a card: a big photo with small thumbnails, the name, price, sizes, Buy now and Add to basket, and the description behind "More details".

## 2. WHY IMPORTANT
It turns looking into buying. It is also the page a seller shares on WhatsApp for one item, so it must load fast and make sense to a stranger.

## 3. DANGER
1. The page is PUBLIC: it shows only what the API sends (active products, stock words, no raw numbers). Never add a field the API does not already treat as public.
2. A missing product must be a clean "not found" page, not an error. A draft, a removed product, a made-up id and another shop's product all look the same to a stranger.
3. Never show the owner's phone.

## 4. WHAT IT SOLVES
A server-drawn page (fast, shareable, link previews work) with its own title and description. Only the interactive parts (photos, sizes, buttons) are small client components.

## 5. SYSTEM DESIGN PRINCIPLE
Server component for data and structure, small client components as "islands". This file FETCHES and LAYS OUT; `ProductGallery` draws photos; `ProductBuyBox` owns the buying decision; `lib/productPage.js` owns the rules.

## 6. RULES
1. A `null` product becomes `notFound()`.
2. Everything that needs the basket is inside `<CartProvider slug=...>`.
3. Keep the look (Inter and Plus Jakarta Sans, navy `#0F172A`, orange `#F97316`, white and cream, solid colours, no gradients).
4. The description sits behind "More details" (`<details>`), so the buying area stays short on a phone.

## 7. PRACTICAL EXAMPLE
`/shop/brio-hardware/p/4f0c...` shows the Cement 50kg page. `/shop/brio-hardware/p/nope` shows "not found".

## 8. DECISIONS
- Two columns on a computer (photos left, buying right); one column on a phone.
- The header repeats the shop's name board with the basket chip, so the shopper always knows whose product it is and can go back.
- `<details>` is the browser's own folding box: no JavaScript, works for keyboards and screen readers. `whitespace-pre-line` keeps the owner's line breaks.
- The cover photo (card size) is the WhatsApp link preview image.

## 9. WHERE USED
Linked from the cards on `app/shop/[slug]/page.js` through `productHref()`.

## 10. TRADEOFFS
+ Simple, fast, shareable. - The page is fetched twice (tab title and drawing), the same pattern as the shop page. Next.js can de-duplicate later if it matters.

## 11. HOW TO USE
Nothing to call: Next.js shows it for that address.

## PIECE BY PIECE (real life: the assistant holding up one item)
`getProduct` asks the stockroom. `notFound()` is "sorry, we do not have that". `generateMetadata` is the label on the tab and the WhatsApp preview. The header is the shop's name board with a way back. `ProductGallery` is the photos on the counter. Name and price are the price tag. `ProductBuyBox` is "which size? buy now or add to basket". `<details>` is the folded card with the longer description. The buy bar (inside `ProductBuyBox`) is the bar at the bottom: Add to basket and Buy now, fixed in thumb reach on a phone, with "View basket" that opens the basket panel. This page deliberately has no `BasketBar` of its own: two bars at the bottom would overlap.


---
## ADDED (Week 30 Day 3, Batch 2: size prices shown)
The big price line was removed from this page file on purpose and now renders inside `ProductBuyBox` (it must follow the chosen size). The page title and metadata still use the product price. Related: [ProductBuyBox guide](../components/shop/ProductBuyBox.md).

## Week 31 Day 3 additions (shopper side of How customers buy)

The page now reads the shop's buying answer (`fetchStorefrontBuying`) and passes it to ProductBuyBox. The line under the buttons reads 'Contact the shop to order.' when the shop takes no web orders.

## UPDATE (Week 31 Day 4, Interest and visits)

Draws <TrackView> (apps/web/src/components/shop/TrackView.js) counting a visit and a view of this product. Nothing was removed.

## UPDATE (Week 31 Day 5, Open Graph: the WhatsApp link-preview card)

RELATED: [shareMeta.js](../../../src/lib/shareMeta.js) · [its guide](../lib/shareMeta.md) · [shareWiring test](../../../tests/shareWiring.test.mjs)

**What changed.** The product card keeps the cover photo you already had (the small 'card' size) and now also carries the title, the sentence, the page address and the X card. With no photo it uses the Rahisisha picture, so the card is never empty. The old hand-written openGraph block was replaced by this, which contains everything it had.

**LINE BY LINE (the new code).**

```js
const { slug, id, found } = await getProduct(params);
...
...shareMeta({
  title: `${product.name} | ${shop.name}`,
  description,
  path: productHref(slug, id),
  image: cover ? photoUrl(cover, 'card') : null,
}),
```

Reading it: `shareMeta(...)` returns two objects, `openGraph` (read by WhatsApp and Facebook) and `twitter` (read by X). The three dots (`...`) spread them into the metadata, next to the title and description you already had. Because they are added beside the old lines, your browser tab title did not change.

**Real life.** Someone pastes this page's link in a WhatsApp group. WhatsApp reads these tags and draws a card with the title, one sentence and the picture, instead of a bare address.

**When something goes wrong.** Symptom: the card shows the Rahisisha picture although the product has a photo. Cause: the photo address is not a full https address, or galleryUrls returned nothing. WhatsApp and Facebook keep an old copy of a card for a while: paste the link into the Facebook Sharing Debugger and press "Scrape Again" to refresh it.

**Reuse in another project.** Any Next.js site with a shareable page (a salon booking page, a school fee portal): import a helper like shareMeta and spread it in generateMetadata. Copy shareMeta.js, siteUrl.js and one 1200x630 picture.

Nothing was removed from this guide by this update.
