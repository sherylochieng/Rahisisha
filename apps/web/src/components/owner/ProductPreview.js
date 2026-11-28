// =============================================================================
// FILE: apps/web/src/components/owner/ProductPreview.js   (Week 30 Day 3, Batch 4c-3b)
// =============================================================================
//
// WHY THIS FILE EXISTS
//   Card 5, "How it will look": a small copy of the product card a buyer will see on the shop
//   page, updated live as the owner types, plus the "Link to share" box.
//
// WHY IMPORTANT
//   Owners are nervous about what buyers will see. Seeing the photo, the name, the price and
//   "Only 2 left in L" before pressing Add product removes that worry, and catches typing
//   mistakes (a price of 28000 instead of 2800) while they are still easy to fix.
//
// DANGER
//   1. It is a PREVIEW, not the real page. It must show only what buyers can see: no SKU, no
//      exact stock, no status. Keep it matching components of the real shop page.
//   2. The product link and the Copy / Share buttons are NOT working yet: the product page
//      they point to does not exist until the shopper batch. They are shown disabled and
//      labelled "Coming soon". Never show a link that leads to a "not found" page.
//   3. All numbers shown here come from what the owner typed. Money goes through formatKes;
//      no money maths here.
//
// WHAT IT SOLVES
//   Props:
//     name         what she typed (may be empty)
//     priceCents   the price in whole cents, or null when it is not a valid price yet
//     imageUrl     the photo address, or null
//     shopName     the shop's name (for "by Mama Njeri Fashions")
//     stockNote    one line such as "Only 2 left in L", "Sold out", or null
//
// SYSTEM DESIGN PRINCIPLE
//   A presentational component fed ready-made values by the form. It calculates nothing, so
//   it cannot disagree with what is saved.
//
// RULES
//   1. Empty name shows a soft placeholder ("Your product name"), not a blank.
//   2. A missing price shows "KES -" until a valid price is typed.
//   3. The note is amber ("Only N left ...") or grey ("Sold out").
//   4. The link buttons are `disabled` and say "Coming soon".
//
// PRACTICAL EXAMPLE
//   She types "Ankara wrap dress" and 2800. The card shows "Ankara wrap dress" and "KES 2,800.00".
//   She sets L to 2 in the sizes table: an amber note "Only 2 left in L" appears under the price.
//
// DECISIONS
//   - Honest "coming soon" instead of a fake link. The Copy and WhatsApp buttons are drawn so
//     the owner sees what is planned, but they cannot be pressed.
//   - The shop page's photo box is square and fits the whole picture (object-contain); the
//     preview does the same so what she sees is what buyers get.
//
// WHERE USED
//   components/owner/ProductForm.js (card 5).
//
// TRADEOFFS
//   + Instant feedback, no network.
//   - A second place that draws a product card (the real one is in app/shop/[slug]/page.js).
//     If the shop card's look changes a lot, update this file too.
//
// HOW TO USE
//   <ProductPreview name={name} priceCents={cents} imageUrl={imageUrl} shopName={shopName} stockNote={note} />
//
// =============================================================================
// PIECE BY PIECE
//   photo box     = THE PICTURE IN THE SHOP WINDOW (or a letter tile when there is no photo).
//   stockNote     = THE LITTLE STICKER "Only 2 left in L".
//   link block    = THE "TELL YOUR FRIENDS" CARD: drawn, but switched off until it works.
// =============================================================================

import { formatKes } from '../../lib/format';

export default function ProductPreview({ name, priceCents, imageUrl, shopName, stockNote }) {
  const title = name.trim();
  const soldOut = stockNote === 'Sold out';

  return (
    <div>
      {/* THE CARD (looks like the shop page card) */}
      <div className="overflow-hidden rounded-lg border border-gray-200">
        {imageUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={imageUrl}
            alt={title ? `Photo of ${title}` : 'Product photo'}
            className="aspect-square w-full bg-gray-50 object-contain"
          />
        ) : (
          <div
            aria-hidden="true"
            className="flex aspect-square items-center justify-center bg-brand-cream font-display text-4xl font-bold text-brand-orange"
          >
            {title ? title.charAt(0).toUpperCase() : 'P'}
          </div>
        )}
        <div className="p-3">
          <p className={`text-sm font-bold break-words ${title ? 'text-brand-navy' : 'text-gray-400'}`}>
            {title || 'Your product name'}
          </p>
          <p className="mt-0.5 text-[15px] font-bold text-brand-navy">
            {priceCents === null ? 'KES -' : formatKes(priceCents)}
          </p>
          {shopName && <p className="mt-0.5 text-xs text-gray-600">by {shopName}</p>}
          {stockNote && (
            <p className="mt-2">
              <span
                className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                  soldOut ? 'bg-gray-200 text-gray-700' : 'bg-amber-100 text-amber-800'
                }`}
              >
                {stockNote}
              </span>
            </p>
          )}
        </div>
      </div>

      {/* THE LINK TO SHARE (coming soon) */}
      <div className="mt-4">
        <label htmlFor="product-link" className="mb-1 block text-sm font-semibold text-gray-800">
          Link to share
        </label>
        <input
          id="product-link"
          readOnly
          disabled
          value="Your product link is coming soon"
          className="min-h-[44px] w-full rounded-lg border border-gray-300 bg-gray-50 px-3 text-sm text-gray-500"
        />
        <div className="mt-2 flex flex-wrap gap-2">
          <button
            type="button"
            disabled
            className="min-h-[44px] cursor-not-allowed rounded-lg border border-gray-300 bg-white px-4 text-sm font-semibold text-gray-400"
          >
            Copy link
          </button>
          <button
            type="button"
            disabled
            className="min-h-[44px] cursor-not-allowed rounded-lg bg-gray-200 px-4 text-sm font-semibold text-gray-500"
          >
            Share on WhatsApp
          </button>
        </div>
        <p className="mt-2 text-sm leading-relaxed text-gray-600">
          Copying and sharing a link to this one product is coming soon. For now, share your whole
          shop link from the Dashboard.
        </p>
      </div>
    </div>
  );
}
