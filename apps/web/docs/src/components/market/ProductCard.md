**FILE: apps/web/src/components/market/ProductCard.js**

## RELATED FILES

- [apps/web/docs/src/components/market/ProductCard.md](ProductCard.md) (its guide)
- [apps/web/src/lib/marketplaceView.js](../../../../src/lib/marketplaceView.js) (cardView prepares the words)
- [apps/web/src/app/(market)/page.js](../../../../src/app/%28market%29/page.js) (print grids of these)
- [apps/web/src/lib/photoUrl.js](../../../../src/lib/photoUrl.js) (the small photo address)

## WHY THIS FILE EXISTS

One product card for every marketplace grid: photo, name, price, shop with the verified tick, town, and a "Few left" tag.

## WHY IMPORTANT

The card is the shop window. It is also the door: tapping it opens the product on the shop page.

## DANGER

If the card showed the exact stock number or the WhatsApp number it would leak what the API deliberately hides. It shows only words.

## WHAT IT SOLVES

Real life: "Ankara wrap dress, KES 2,800, Amina Boutique (verified), Nairobi" with a Few left tag when stock is low.

## SYSTEM DESIGN

Layer: component (thin shell; all words come from cardView). page.js -> cardView(row) -> <ProductCard card=... />. Must never: fetch data, hold state or add to a basket (a card has no basket by design). Scaling: pure rendering of one page of data, so 1 shop or 10,000 shops costs the same here.

## SYSTEM DESIGN PRINCIPLE

Functional core, imperative shell. DRY. Data minimisation.

## RULES

The whole card is ONE link (big tap target). Photo has alt text. No basket button. No WhatsApp number.

## HOW TO USE

<ProductCard card={cardView(apiProduct)} />

## REUSE IN FUTURE PROJECTS

Farm marketplace: same card, change the money words. Salon directory: image + name + town. Copy the file and cardView; keep the single-link rule.

## WHEN SOMETHING GOES WRONG

Symptom: tapping a card gives a 404. Cause: card.href is null because the API row had no shop.slug. Look at cardView and the API row.

## LINE BY LINE (each piece of code, then its explanation)

```js
import Link from 'next/link';
import { photoUrl } from '../../lib/photoUrl';
```
Plain code: it follows from the explanation above it.

```js
export default function ProductCard({ card }) {
  // No address means a broken row; show nothing rather than a dead link.
  if (!card.href) return null;
```
ProductCard({ card }) What: one tappable product tile. card comes from cardView().

```js
  return (
    <Link
      href={card.href}
      className="block overflow-hidden rounded-xl border border-slate-300 bg-white transition hover:border-brand-orange"
    >
      {/* The photo area. The marketplace only lists products WITH a photo, so this is always filled. */}
      <div className="relative h-32 bg-slate-200 sm:h-40">
        {card.imageUrl && (
          // A plain img: the photo comes from the shop's own upload address.
          // eslint-disable-next-line @next/next/no-img-element
          <img src={photoUrl(card.imageUrl, 'card')} alt={card.name} loading="lazy" className="h-full w-full object-cover" />
        )}
        {/* "Few left" only when stock is low. A word, never a number. */}
        {card.stockWord && (
          <span className="absolute left-1.5 top-1.5 rounded-full bg-amber-100 px-2 py-0.5 text-[11px] text-amber-800">{card.stockWord}</span>
        )}
      </div>
```
Plain code: it follows from the explanation above it.

```js
      <div className="px-2.5 pb-2.5 pt-2">
        <p className="truncate text-sm font-medium text-brand-navy">{card.name}</p>
        <p className="mt-0.5 text-sm font-medium text-orange-600">{card.price}</p>
        {/* Shop name with the green verified tick, then the town. */}
        <p className="mt-1 flex items-center gap-1 text-xs text-slate-600">
          <span className="truncate">{card.shopName}</span>
          {card.verified && <i className="ti ti-rosette-discount-check text-green-700" role="img" aria-label="Verified shop" />}
        </p>
        {card.town && (
          <p className="mt-0.5 flex items-center gap-0.5 text-[11px] text-slate-500">
            <i className="ti ti-map-pin" aria-hidden="true" />{card.town}
          </p>
        )}
      </div>
    </Link>
  );
}
```
Plain code: it follows from the explanation above it.

## WHEN SOMETHING GOES WRONG, RECAP

Symptom: tapping a card gives a 404. Cause: card.href is null because the API row had no shop.slug. Look at cardView and the API row.

## IF YOU ONLY READ THIS PART

One product card for every marketplace grid: photo, name, price, shop with the verified tick, town, and a "Few left" tag.

<ProductCard card={cardView(apiProduct)} />

## ADDED (shop profile)

Three optional props so a shop's own page uses the same card: `photo="tall"` (a 4:5 frame showing the whole photo), `showShop={false}` and `action` (a button under the link, outside it). The marketplace passes none and looks as before. The root is now a `div` holding the link and the action.

## CHANGED (cards in full)

The tall photo frame is now 10 by 11 instead of 4 by 5: a little shorter, still showing the whole photo, so more products fit on a phone screen.
