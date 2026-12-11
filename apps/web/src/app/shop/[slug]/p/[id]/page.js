// ═══════════════════════════════════════════════════════════
// FILE: apps/web/src/app/shop/[slug]/p/[id]/page.js
// ═══════════════════════════════════════════════════════════
//
// WHY THIS FILE EXISTS
//   The public PRODUCT PAGE: what a shopper sees after tapping a card on a
//   shop page. Big photo with small thumbnails, name, price, sizes, Buy now /
//   Add to basket, and the description behind "More details".
//   Address: /shop/<shop>/p/<product id>.
//
// WHY IMPORTANT
//   This is the page that turns looking into buying. It is also the page a
//   seller shares on WhatsApp for one item, so it must load fast and make
//   sense to a stranger who has never seen the shop.
//
// DANGER
//   1. This page is PUBLIC. It only shows what the API sends (active products,
//      stock WORDS, no raw stock numbers). Never add a field here that the API
//      does not already treat as public.
//   2. A missing product must be a clean "not found" page, not an error. A
//      draft, a removed product, a made-up id and another shop's product all
//      look the same to the stranger (the API answers the same 404).
//   3. Never show the owner's phone. The API does not send it; do not add it.
//
// WHAT IT SOLVES
//   - A server-drawn page (fast, shareable, readable by link previews).
//   - Its own title and description for the browser tab and WhatsApp previews.
//   - The interactive bits (photos, sizes, buttons) are small client
//     components; the page itself stays a server component.
//
// SYSTEM DESIGN PRINCIPLE
//   Server component for data and structure, small client components for the
//   interaction ("islands"). Separation of concerns: this file FETCHES and
//   LAYS OUT; ProductGallery draws photos; ProductBuyBox owns the buying
//   decision; lib/productPage.js owns the rules.
//
// RULES
//   1. A null product from the API becomes notFound() (the friendly 404).
//   2. Everything that needs the basket lives inside <CartProvider slug=...>.
//   3. Keep the look: Inter and Plus Jakarta Sans (already global), navy
//      #0F172A, orange #F97316, white and cream, solid colours, no gradients.
//   4. The description sits behind "More details" (<details>), so the buying
//      area stays short on a phone.
//
// PRACTICAL EXAMPLE
//   /shop/brio-hardware/p/4f0c...  -> the Cement 50kg page of Brio Hardware.
//   /shop/brio-hardware/p/nope     -> "This page could not be found".
//
// DECISIONS
//   - Two columns on a computer (photos left, buying right); one column on a
//     phone (photos, then price, then buying).
//   - The header repeats the shop's name board (with the basket chip), so the
//     shopper always knows whose product this is and can go back.
//   - "More details" uses the browser's own <details>: no JavaScript, works
//     for keyboards and screen readers, and shows the text when printed.
//
// WHERE USED
//   Linked from the cards on app/shop/[slug]/page.js through productHref().
//
// TRADEOFFS
//   + Simple, fast, shareable. - The page is fetched twice (once for the tab
//     title, once to draw), the same pattern as the shop page. Next.js can
//     de-duplicate later if it ever matters.
//
// HOW TO USE
//   Nothing to call: Next.js shows it for /shop/<slug>/p/<id>.
//
// ═══════════════════════════════════════════════════════════
// PIECE BY PIECE (real life: the shop assistant holding up one item)
// ═══════════════════════════════════════════════════════════
//   getProduct        = asking the stockroom for this one item.
//   notFound()        = "sorry, we do not have that" (the friendly 404 page).
//   generateMetadata  = the label on the tab and the WhatsApp preview.
//   header            = the shop's name board, with a way back.
//   ProductGallery    = the photos on the counter.
//   price + name      = the price tag.
//   ProductBuyBox     = "which size? buy it now or put it in your basket".
//   <details>         = the little card with the longer description, folded.
//   buy bar           = the bar at the bottom (inside ProductBuyBox): Add to
//                       basket and Buy now, always in thumb reach on a phone.
//                       "View basket" in it opens the basket panel.
// ═══════════════════════════════════════════════════════════
//
// UPDATE (Week 31 Day 4, Interest and visits)
//   Draws <TrackView> (apps/web/src/components/shop/TrackView.js) counting a visit and a view of this product. Nothing was removed.

// (Week 31 Day 5, Open Graph) LINK PREVIEW CARD
//   generateMetadata now also returns the WhatsApp / Facebook / X card, built by
//   apps/web/src/lib/shareMeta.js (guide: apps/web/docs/src/lib/shareMeta.md).
//   The card keeps the product cover photo (as before) and now also carries the title, sentence and address; with no photo it uses the Rahisisha picture. The browser tab title is unchanged.
//   Tested by apps/web/tests/shareWiring.test.mjs.
//   If the card is wrong: paste the link into the Facebook Sharing Debugger, which also clears WhatsApp's old copy.

import Link from 'next/link';
import { tidyText } from '../../../../../lib/tidyText';
import { notFound } from 'next/navigation';

import { fetchStorefrontProduct, fetchStorefrontBuying } from '../../../../../lib/publicApi';
import { formatKes } from '../../../../../lib/format';
import { galleryUrls } from '../../../../../lib/productPage';
import { photoUrl } from '../../../../../lib/photoUrl';
import { productHref } from '../../../../../lib/productHref';
import { shareMeta } from '../../../../../lib/shareMeta';   // (Week 31 Day 5) the link-preview card
import { shopHref } from '../../../../../lib/shopHref';
import { CartProvider } from '../../../../../components/shop/CartProvider';
import BasketLink from '../../../../../components/shop/BasketLink';
import OrdersLink from '../../../../../components/shop/OrdersLink';
import ShopFooter from '../../../../../components/shop/ShopFooter';
import ProductGallery from '../../../../../components/shop/ProductGallery';
import ProductBuyBox from '../../../../../components/shop/ProductBuyBox';
import TrackView from '../../../../../components/shop/TrackView';   // (Week 31 Day 4, Interest and visits) counts the visit and this product view

// Ask the API for this one product. null = no such public product.
async function getProduct(params) {
  const { slug, id } = await params;
  const found = await fetchStorefrontProduct(slug, id);
  return { slug, id, found };
}

// The browser tab title and the WhatsApp link preview.
export async function generateMetadata({ params }) {
  const { slug, id, found } = await getProduct(params);
  if (!found) return { title: 'Product not found' };
  const { shop, product } = found;
  // The cover photo makes a nicer link preview (a small version, not the original).
  const cover = galleryUrls(product)[0];
  const description = `${product.name} for ${formatKes(product.price_cents)} at ${shop.name}. Pay with M-Pesa.`;
  return {
    title: `${product.name} | ${shop.name}`,
    description,
    // (Week 31 Day 5) shareMeta keeps the cover photo as the card picture (as before) and adds the title, sentence, address and the Twitter card.
    // With no photo the default Rahisisha picture is used, so the card is never empty.
    ...shareMeta({
      title: `${product.name} | ${shop.name}`,
      description,
      path: productHref(slug, id),
      image: cover ? photoUrl(cover, 'card') : null,
    }),
  };
}

export default async function ProductPage({ params }) {
  const { slug, found } = await getProduct(params);

  // The friendly 404 for anything that is not a public product.
  if (!found) notFound();

  const { shop, product } = found;
  const photos = galleryUrls(product);
  // (Week 31 Day 3, How customers buy) which buttons this shop shows; never throws (falls back to Order now only).
  const buying = await fetchStorefrontBuying(slug);

  return (
    <CartProvider slug={slug} shopName={shop.name}>
      {/* (Week 31 Day 4) draws nothing; counts a visit (once a day) and a view of THIS product (once every 30 minutes). */}
      <TrackView slug={slug} events={[{ kind: 'visit' }, { kind: 'product_view', productId: product.id }]} />
      <div className="min-h-screen bg-gray-50 flex flex-col">
        {/* THE SHOP'S NAME BOARD, with a way back to the whole shop */}
        <header className="bg-brand-navy text-white">
          <div className="mx-auto flex max-w-5xl items-center justify-between gap-4 px-4 py-4">
            <Link
              href={shopHref(slug)}
              className="min-w-0 truncate font-display text-lg font-bold hover:underline"
            >
              {shop.name}
            </Link>
            {/* (Batch 1) Orders replaces the Basket chip; the basket opens from "View basket" below. */}
            <OrdersLink slug={slug} />
          </div>
        </header>

        <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-5 sm:py-8">
          {/* THE WAY BACK */}
          <Link href={shopHref(slug)} className="text-sm text-gray-600 hover:text-brand-navy hover:underline">
            ← Back to {shop.name}
          </Link>

          {/* Photos on the left (computer) or on top (phone); the buying part beside or below. */}
          <div className="mt-4 grid gap-6 md:grid-cols-2 md:gap-10">
            <ProductGallery photos={photos} name={product.name} />

            <div>
              <h1 className="font-display text-2xl font-bold text-brand-navy break-words sm:text-3xl">
                {product.name}
              </h1>
              <p className="mt-1 text-sm text-gray-500">by {shop.name}</p>
              {/* (Batch 2) The big price now lives inside ProductBuyBox, because it follows the
                  chosen size. Metadata above still uses formatKes. */}

              {/* THE CHOICE AND THE BUTTONS (client component: it remembers the size) */}
              <ProductBuyBox slug={slug} product={product} buying={buying} shopName={shop.name} />

              {/* THE LONGER TEXT, folded away until the shopper wants it */}
              {product.description && (
                <details className="mt-6 rounded-lg border border-gray-200 bg-white p-4">
                  <summary className="cursor-pointer text-sm font-semibold text-brand-navy">
                    More details
                  </summary>
                  {/* whitespace-pre-line keeps the owner's line breaks */}
                  <p className="mt-3 whitespace-pre-line break-words text-sm text-gray-700">
                    {/* (About and Contact page) shown through tidyText: clean sentences, whatever the owner typed */}
                    {tidyText(product.description)}
                  </p>
                </details>
              )}

              <p className="mt-6 text-xs text-gray-500">{buying.checkout ? 'Pay with M-Pesa. Delivery details come after payment.' : 'Contact the shop to order.'}</p>
            </div>
          </div>
        </main>

        <ShopFooter clearBar="mobile" />

        {/* No BasketBar here on purpose: this page has its own bar at the bottom (Add to basket
            and Buy now, inside ProductBuyBox). Two bars would sit on top of each other. The
            shopper reaches the basket with "View basket" in that bar, or the Basket chip above. */}
      </div>
    </CartProvider>
  );
}
