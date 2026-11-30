**FILE: apps/web/src/components/market/ShopCard.js**

## RELATED FILES

- [apps/web/docs/src/components/market/ShopCard.md](ShopCard.md) (its guide)
- [apps/web/src/lib/marketplaceView.js](../../../../src/lib/marketplaceView.js) (shopCardView prepares the words)
- [apps/web/src/app/(market)/shops/page.js](../../../../src/app/%28market%29/shops/page.js) (print lists of these)

## WHY THIS FILE EXISTS

One shop card: name, verified tick and town, how many products, a short line about the shop, and a Visit shop button.

## WHY IMPORTANT

Shops are how a shopper finds a seller they trust and returns to.

## DANGER

Without a shared card the home page and the shops page would show shops differently, and a wrong link would send shoppers to a missing shop.

## WHAT IT SOLVES

Real life: "Amina Boutique, Verified, Nairobi, 12 products" opening the shop page.

## SYSTEM DESIGN

Layer: component (thin shell). page.js -> shopCardView(row) -> <ShopCard shop=... />. Must never: fetch data or show a WhatsApp number. Scaling: pure rendering of one page of data, so 1 shop or 10,000 shops costs the same here.

## SYSTEM DESIGN PRINCIPLE

DRY and functional core.

## RULES

The whole card is one link. Verified shows a green tick plus the word Verified. The shop page opens at /shop/<slug>.

## HOW TO USE

<ShopCard shop={shopCardView(apiShop)} />

## REUSE IN FUTURE PROJECTS

Salon directory: same card for a salon. Farm marketplace: same card for a farm. Copy the file and shopCardView.

## WHEN SOMETHING GOES WRONG

Symptom: Visit shop gives 404. Cause: a shop without a slug in the API row. Look at shopCardView.

## LINE BY LINE (each piece of code, then its explanation)

```js
import Link from 'next/link';
```
Plain code: it follows from the explanation above it.

```js
export default function ShopCard({ shop, featured = false }) {
  return (
    <Link
      href={shop.href}
      className={`block rounded-xl bg-white p-3 transition hover:border-brand-orange ${featured ? 'border-2 border-brand-orange' : 'border border-slate-300'}`}
    >
      <p className="truncate text-[15px] font-medium text-brand-navy">{shop.name}</p>
      {/* Verified: green tick + word, then the town. An unverified shop shows just the town. */}
      <p className={`mt-1 flex items-center gap-1 text-xs ${shop.verified ? 'text-green-700' : 'text-slate-500'}`}>
        <i className={`ti ${shop.verified ? 'ti-rosette-discount-check' : 'ti-map-pin'}`} aria-hidden="true" />
        {shop.verified ? `Verified${shop.town ? `, ${shop.town}` : ''}` : shop.town}
      </p>
      {/* (shops filters) what the shop sells, as small tags. */}
      {shop.categories && shop.categories.length > 0 && (
        <p className="mt-1.5 flex flex-wrap gap-1">
          {shop.categories.map((name) => (
            <span key={name} className="rounded-full bg-orange-100 px-2 py-0.5 text-[11px] text-orange-800">{name}</span>
          ))}
        </p>
      )}
      {shop.about && <p className="mt-1.5 line-clamp-2 text-xs text-slate-600">{shop.about}</p>}
      <p className="mt-1.5 text-xs text-slate-500">{shop.countWords}</p>
      <span className="mt-2.5 inline-flex w-full items-center justify-center rounded-lg bg-brand-navy py-2 text-sm font-medium text-white">Visit shop</span>
    </Link>
  );
}
```
ShopCard({ shop, featured }) What: one shop tile. featured draws the orange border used for paid placement later.

## WHEN SOMETHING GOES WRONG, RECAP

Symptom: Visit shop gives 404. Cause: a shop without a slug in the API row. Look at shopCardView.

## IF YOU ONLY READ THIS PART

One shop card: name, verified tick and town, how many products, a short line about the shop, and a Visit shop button.

<ShopCard shop={shopCardView(apiShop)} />
