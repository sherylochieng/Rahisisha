// =============================================================================
// FILE: apps/web/src/components/market/ProductCard.js   (Week 30 Day 3, marketplace pages, batch 1)
// =============================================================================
//
// RELATED FILES
//   apps/web/docs/src/components/market/ProductCard.md  (its guide)
//   apps/web/src/lib/marketplaceView.js  (cardView prepares the words)
//   apps/web/src/app/(market)/page.js and explore/page.js  (print grids of these)
//   apps/web/src/lib/photoUrl.js  (the small photo address)
//   apps/web/src/lib/shopCard.js  (a shop's own page prepares its cards with this; uses photo="tall", showShop=false and an action button)
//
// WHY THIS FILE EXISTS
//   One product card for every marketplace grid: photo, name, price, shop with the verified
//   tick, town, and a "Few left" tag.
//
// WHY IMPORTANT
//   The card is the shop window. It is also the door: tapping it opens the product on the shop
//   page.
//
// DANGER
//   If the card showed the exact stock number or the WhatsApp number it would leak what the API
//   deliberately hides. It shows only words.
//
// WHAT IT SOLVES
//   Real life: "Ankara wrap dress, KES 2,800, Amina Boutique (verified), Nairobi" with a Few
//   left tag when stock is low.
//
// SYSTEM DESIGN
//   Layer: component (thin shell; all words come from cardView). page.js -> cardView(row) ->
//   <ProductCard card=... />. Must never: fetch data, hold state or add to a basket (a card has
//   no basket by design). Scaling: pure rendering of one page of data, so 1 shop or 10,000 shops
//   costs the same here.
//
// SYSTEM DESIGN PRINCIPLE
//   Functional core, imperative shell. DRY. Data minimisation.
//
// RULES
//   The whole card is ONE link (big tap target). Photo has alt text. No basket button. No
//   WhatsApp number.
//
// HOW TO USE
//   <ProductCard card={cardView(apiProduct)} />
//
// REUSE IN FUTURE PROJECTS
//   Farm marketplace: same card, change the money words. Salon directory: image + name + town.
//   Copy the file and cardView; keep the single-link rule.
//
// WHEN SOMETHING GOES WRONG
//   Symptom: tapping a card gives a 404. Cause: card.href is null because the API row had no
//   shop.slug. Look at cardView and the API row.
// =============================================================================
import Link from 'next/link';
import { photoUrl } from '../../lib/photoUrl';

// ProductCard({ card, photo, showShop, action })
// What: one tappable product tile. card comes from cardView() (marketplace) or toShopCard() (a shop's own page).
// (Shop profile) Three OPTIONAL extras, so a shop's own page can use the very same card (DRY):
//   photo    = 'wide' (default, the marketplace: cropped to fill) or 'tall' (a shop: a 4:5 frame that shows the WHOLE
//              photo, nothing cut off, with soft grey behind any spare space).
//   showShop = false hides the shop name and town (on a shop's own page the whole page is already that shop).
//   action   = a button drawn UNDER the tappable part (a shop's Add / Choose size / Sold out). It is outside the link on
//              purpose: a button inside a link is not allowed in HTML, and a tap on Add must not open the product page.
// The marketplace passes none of them and looks exactly as before.
export default function ProductCard({ card, photo = 'wide', showShop = true, action = null }) {
  if (!card.href) return null;
  const tall = photo === 'tall';

  return (
    <div className="flex h-full flex-col overflow-hidden rounded-xl border border-slate-300 bg-white transition hover:border-brand-orange">
      <Link href={card.href} className="block flex-1">
        {/* The photo area. wide: the marketplace only lists products WITH a photo, so it is always filled.
            tall: the whole photo, uncropped (a little shorter frame, 10 by 11 instead of 4 by 5, so more cards fit on screen); a product without a photo gets a letter tile. A sold-out photo is dimmed. */}
        <div className={`relative ${tall ? 'aspect-[10/11] bg-slate-50' : 'h-32 bg-slate-200 sm:h-40'} ${card.soldOut ? 'opacity-60' : ''}`}>
          {card.imageUrl ? (
            <img
              src={photoUrl(card.imageUrl, 'card')}
              alt={card.name}
              loading="lazy"
              className={`h-full w-full ${tall ? 'object-contain' : 'object-cover'}`}
            />
          ) : (
            tall && (
              <div aria-hidden="true" className="flex h-full w-full items-center justify-center bg-orange-50 font-display text-5xl font-bold text-brand-orange">
                {String(card.name || '?').trim().charAt(0).toUpperCase()}
              </div>
            )
          )}
          {/* "Few left" only when stock is low. A word, never a number. */}
          {card.stockWord && (
            <span className="absolute left-1.5 top-1.5 rounded-full bg-amber-100 px-2 py-0.5 text-[11px] text-amber-800">{card.stockWord}</span>
          )}
        </div>

        <div className="px-2.5 pb-2.5 pt-2">
          <p className={`${tall ? 'break-words' : 'truncate'} text-sm font-medium text-brand-navy`}>{card.name}</p>
          <p className="mt-0.5 text-sm font-medium text-orange-600">
            {card.from && <span className="mr-1 text-xs font-normal text-slate-500">From</span>}
            {card.price}
          </p>
          {/* Shop name with the green verified tick, then the town. Hidden on a shop's own page. */}
          {showShop && (
            <p className="mt-1 flex items-center gap-1 text-xs text-slate-600">
              <span className="truncate">{card.shopName}</span>
              {card.verified && <i className="ti ti-rosette-discount-check text-green-700" role="img" aria-label="Verified shop" />}
            </p>
          )}
          {showShop && card.town && (
            <p className="mt-0.5 flex items-center gap-0.5 text-[11px] text-slate-500">
              <i className="ti ti-map-pin" aria-hidden="true" />{card.town}
            </p>
          )}
        </div>
      </Link>

      {/* (Shop profile) the optional button under the link */}
      {action && <div className="px-2.5 pb-2.5">{action}</div>}
    </div>
  );
}
