# shop/[slug]/page.js: The Public Shop Window

**File:** `apps/web/src/app/shop/[slug]/page.js`
**Doc:** `apps/web/docs/src/app/shop.page.md`
**Added:** Week 29 Day 4 follow-up

---

## WHY THIS FILE EXISTS

This is the shop window: the public page a customer sees when they open a shop's link (`brio-hardware.rahisishabiashara.com`). It shows the shop's name and the products it is selling, with prices.

## WHY IMPORTANT

This is the page the owner shares on WhatsApp. It is the first thing a customer sees, and the base the cart and checkout will grow from.

## DANGER

- Without it the shop link opens the main Rahisisha landing page.
- If this page ever called a private endpoint it would show private data to strangers. It only uses `publicApi.js`.

## WHAT IT SOLVES

Shows the shop name board, a product grid, "More products" paging, a friendly empty state, and a not-found screen for unknown shops.

## SYSTEM DESIGN PRINCIPLE

Server Component, public data only: the server asks the API and sends finished HTML, which is fast on a cheap phone and good for link previews. Paging works like the Orders page: the page reads `?cursor=` from the address and shows a link to the next page, so no client JavaScript is needed.

## RULES

1. Use `fetchStorefront` only (public, no cookie). Never `serverGet`.
2. Validate the cursor shape before sending it on.
3. Show only what the API sends: name, description, price.
4. Prices go through `formatKes`. No money maths in the page.
5. A missing shop is `notFound()`, never a blank page.

## THE CODE, PIECE BY PIECE

### CURSOR_PATTERN: is this bookmark shaped like ours?

Letters, numbers, `-` and `_` only, up to 300 characters. Anything else is ignored and the first page is shown.

### getPage(params, searchParams)

Next.js 16 gives `params` and `searchParams` as promises, so we `await` them. Both `generateMetadata` and the page need the same answer.

### generateMetadata: the sign over the door

Sets the browser tab and link-preview title to the shop's name. A WhatsApp preview then says "Brio Hardware".

### The header: the shop's name board

A navy band with the name in the display font and the line "Shop online. Pay with M-Pesa."

### The grid: the shelves

One card per product: a coloured tile with the product's first letter (there are no photos yet), the name, up to two lines of description, and the price in KES. Two columns on a phone, three and four on larger screens.

### The empty state: nothing in the window yet

"Nothing for sale yet" for a new shop, or "No more products" at the end of a long list.

### "More products" and "Back to the first products"

The first link only appears when the API gave a `nextCursor`; the second when you are on a later page.

## PRACTICAL EXAMPLES

| Address | What you see |
|---|---|
| `brio-hardware.localhost:3001` | `proxy.js` rewrites `/` to this page: the shop window |
| `localhost:3001/shop/brio-hardware` | The same page on the main address |
| `...?cursor=<bookmark>` | The next page of products |
| `localhost:3001/shop/nobody` | The not-found screen |

## DECISIONS (and WHY)

- No product photos yet (the database has none), so a letter tile stands in.
- No add-to-cart button yet. The cart is the next step.
- The title is the shop's name so link previews are useful.

## WHERE USED

Opened through `proxy.js` (a shop's own address) or directly at `/shop/<slug>`. Linked from the dashboard's shop link card.

## TRADEOFFS

+ Simple, fast, no client JavaScript. - No search, categories, photos or cart yet.

## HOW TO USE

Nothing to call. Open `/shop/<slug>` or a shop's own address. Only products with status "active" appear.

## COMMON MISTAKES

- Expecting drafts to show: they never do.
- Putting private data in this page "just for the owner": owners have the dashboard for that.

## AI AUDIT NOTE

Written by AI at Sheryl's request. Declared in `AI_AUDIT_week_29_day4.md` (follow-up section).

## TEST LOG

Checked on 18 November 2026: in the AI's sandbox (a shop with 30 products paged 24 + 6 with nothing skipped, the draft hidden, a garbage bookmark showing page one, unknown shop 404), and by Sheryl in the browser (`localhost:3001/shop/brio-hardware` and the shop's own address). No automated browser test yet.

## ADDED IN BATCH 4a-2 (Week 30 Day 3): AISLE BUTTONS

- Reads `?category=` from the address; the word is checked by `parseCategory` (`lib/shopParams.js`: lowercase words joined by dashes, up to 60 characters); anything else means All.
- Shows `<CategoryPills>` above the shelves (only aisles this shop uses).
- "More products" and "Back to the first products" use `shopHref`, so they keep the chosen aisle.
- An empty aisle shows "Nothing in this category" with a hint to try All (an old link never errors).
- Nothing removed.

## ADDED IN BATCH 4b (Week 30 Day 3): THE SHOP'S BUSINESS CARD

- The dark header now also shows the shop's **town** and its **one-line description**, but only when the owner has filled them in (`shop.town`, `shop.description` from the storefront API).
- The owner's WhatsApp number is never shown here. The public API does not send it.
- Nothing removed; an owner who has not filled in the card sees the page exactly as before.

## ADDED IN BATCH 4c-4a (Week 30 Day 3): STOCK ON THE SHELF

What a shopper now sees on every product card (data comes from the storefront API fields `stock_label` and `options`, added in Batch 4c-2b):

| Piece | Where | Behaviour |
|---|---|---|
| `<StockBadge />` | top-left corner of the photo | "Sold out" or "Few left"; nothing when in stock |
| dimmed photo | the photo box | `opacity-60` when the product is sold out, so the shelf looks closed |
| `<SizeChips />` | under the name and description | the sizes, crossed out when sold out, "Only 3 left" when low; display only |
| `<AddToBasket soldOut />` | under the price | a disabled grey "Sold out" button when the whole product is sold out |

### What changed in the code
1. Three imports (`StockBadge`, `SizeChips`) next to the basket imports.
2. The photo (or letter tile) is now wrapped in `<div className="relative ...">`. `relative` makes the box the anchor so the badge can sit in its corner (`absolute left-2 top-2`). The photo and tile code inside are unchanged.
3. `<SizeChips options={p.options} />` is placed before the price.
4. `soldOut={p.stock_label === 'sold_out'}` is passed to `AddToBasket`.
5. The header notes (TRADEOFFS, PIECE BY PIECE) were updated to describe the new pieces. Nothing was removed.

### Not done yet (on purpose)
- Sizes cannot be chosen: the basket does not carry a size until Batch 5.
- The server does not yet refuse a sold-out product at checkout (Batch 4c-5).

## ADDED IN FEATURE 3b (the product page): THE CARD BECAME A LINK

What changed in `app/shop/[slug]/page.js` (12 lines added, the removed lines are the parts that moved to the product page):
1. Each card is now ONE `<Link>` to `productHref(slug, p.id)`: photo, name, `by <shop>` and price. The `<li>` gained a gentle hover (`hover:shadow-md`).
2. The card photo uses `photoUrl(p.image_url, 'card')` (the 600 px copy) instead of the original.
3. The description line, the size tags (`SizeChips`) and the `Add` button (`AddToBasket`) left the card. A button on the card could not ask "which size?", so choosing a size and buying moved to the product page.
4. Imports: `productHref`, `photoUrl` added; `AddToBasket` and `SizeChips` imports removed (their files stay in the project, unused here). `StockBadge`, `BasketBar`, `BasketLink`, `CategoryPills` and everything else are unchanged.
5. A note in the header explains the change.

Nothing else on the page was touched (header, category pills, paging, empty states, footer).
## ADDED IN FEATURE 3b (second step): THE CARD BUTTON

Each card now has ONE button of the same size under the photo and words, so the grid stays even:
| The product | The button |
|---|---|
| No sizes entered by the owner | **Add** (solid orange). After a tap it becomes the small `− 1 +` control, in the same box, so the card never changes height. |
| Has sizes | **Choose size** (orange outline). It opens the product page, because a card button cannot ask "which size?". |
| Sold out | A grey disabled **Sold out**. |

The decision is `cardAction(product)` in `lib/productPage.js`; the drawing is `components/shop/CardAction.js`. The button sits BELOW the card's link, not inside it (a button inside a link is invalid HTML and a tap on Add would also open the product page). The `<li>` became a flex column so the button stays at the bottom of every card. The earlier note that "the Add button left the card" is replaced by this: the Add button is back, but smarter. Nothing else on the page changed.


---
## ADDED (Week 30 Day 3, Batch 2: size prices shown)
The card price now reads "From KES x" when a product's sizes cost different amounts (`displayPrice(p, null)`), and the plain price otherwise. Rules: [productPage.md](../lib/productPage.md).

## UPDATE (Week 31 Day 4, Interest and visits)

Draws <TrackView> (apps/web/src/components/shop/TrackView.js) so a visit is counted once per shopper per day, and passes slug to ShopContactTab. Nothing was removed.

## UPDATE (Week 31 Day 5, Open Graph: the WhatsApp link-preview card)

RELATED: [shareMeta.js](../../../src/lib/shareMeta.js) · [its guide](../lib/shareMeta.md) · [shareWiring test](../../../tests/shareWiring.test.mjs)

**What changed.** generateMetadata now also reads slug and adds the card. The card title is the shop's name, the address is the plain shop page (no filters), and the picture is the Rahisisha default (shops have no cover picture yet; when they do, pass it as image).

**LINE BY LINE (the new code).**

```js
const { slug, page } = await getPage(params, searchParams);
...
...shareMeta({ title: page.shop.name, description, path: shopHref(slug) }),
```

Reading it: `shareMeta(...)` returns two objects, `openGraph` (read by WhatsApp and Facebook) and `twitter` (read by X). The three dots (`...`) spread them into the metadata, next to the title and description you already had. Because they are added beside the old lines, your browser tab title did not change.

**Real life.** Someone pastes this page's link in a WhatsApp group. WhatsApp reads these tags and draws a card with the title, one sentence and the picture, instead of a bare address.

**When something goes wrong.** Symptom: the card shows the wrong address. Cause: slug missing in generateMetadata, or shopHref changed. WhatsApp and Facebook keep an old copy of a card for a while: paste the link into the Facebook Sharing Debugger and press "Scrape Again" to refresh it.

**Reuse in another project.** Any Next.js site with a shareable page (a salon booking page, a school fee portal): import a helper like shareMeta and spread it in generateMetadata. Copy shareMeta.js, siteUrl.js and one 1200x630 picture.

Nothing was removed from this guide by this update.
