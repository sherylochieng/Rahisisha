**FILE: apps/web/src/components/shop/ShopCategoryCards.js**

## RELATED FILES

- [apps/web/src/components/shop/ShopCategoryCards.js](../../../../src/components/shop/ShopCategoryCards.js) the file itself
- [apps/web/docs/src/components/shop/ShopCategoryCards.md](ShopCategoryCards.md) its guide
- [apps/web/src/lib/shopFeatured.js](../../../../src/lib/shopFeatured.js) prepares the cards (toCategoryCards)
- [apps/web/src/components/shop/ShopAbout.js](../../../../src/components/shop/ShopAbout.js) draws it under the About text
- [apps/web/src/lib/shopTabs.js](../../../../src/lib/shopTabs.js) shopTabHref: the "See everything" link

## WHY THIS FILE EXISTS

the "what we sell" cards on the About section: a photo and a name per aisle, each leading to that aisle's shelf.

## WHY IMPORTANT

it gives a shopper a quick picture of the shop without making the owner upload extra photos.

## DANGER

an aisle without a photo must still look fine (letter tile). The cards are links, so keep them plain text and an image, no buttons inside.

## WHAT IT SOLVES

Real life: the signboards at a shop door: Dresses, Shoes, Menswear. You point at one and walk to it.

## SYSTEM DESIGN

component layer, server-safe, no state. Page -> fetchStorefront(featured) -> toCategoryCards -> ShopCategoryCards.

## SYSTEM DESIGN PRINCIPLE

separation of concerns (rules in lib, drawing here); reuse of data the shop already has.

## RULES

draws nothing when there are no cards. At most 6 (the lib decides). "See everything" always leads to the Shop tab.

## HOW TO USE (worked example)

```js
<ShopCategoryCards slug={slug} cards={toCategoryCards(slug, page.featured)} />
```

## REUSE IN FUTURE PROJECTS

a salon site: "Braids", "Nails", "Facials" cards from the services list. Copy the file (and its test), rename the words, run the test first.

## LINE BY LINE

```js
import Link from 'next/link';
```
Plain code: the lines above do the work described by the nearest comment; see the header sections of this guide for the reasons.

```js
import { shopTabHref } from '../../lib/shopTabs';
```
Plain code: the lines above do the work described by the nearest comment; see the header sections of this guide for the reasons.

```js
export default function ShopCategoryCards({ slug, cards = [] }) {
  if (!cards.length) return null;
```
ShopCategoryCards({ slug, cards }): the grid of aisle cards plus a "See everything" link.

```js
  return (
    <div className="mt-6">
      <h3 className="text-sm font-bold uppercase tracking-wide text-gray-500">What we sell</h3>
      <ul className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3">
        {cards.map((c) => (
          <li key={c.key}>
            {/* The whole card is one link to that aisle's shelf. */}
            <Link href={c.href} className="block overflow-hidden rounded-lg border border-gray-200 bg-white hover:border-brand-orange">
              <div className="aspect-[4/3] bg-gray-100">
                {c.cover ? (
                  <img src={c.cover} alt="" loading="lazy" className="h-full w-full object-cover" />
                ) : (
                  <div className="flex h-full w-full items-center justify-center text-3xl font-bold text-gray-300">
                    {c.name.slice(0, 1).toUpperCase()}
                  </div>
                )}
              </div>
              <div className="p-3">
                <p className="truncate text-sm font-semibold text-brand-navy">{c.name}</p>
                <p className="text-xs text-gray-500">{c.countText}</p>
              </div>
            </Link>
          </li>
        ))}
      </ul>
      <div className="mt-4 text-center">
        <Link href={shopTabHref(slug, 'shop')} className="inline-block rounded-lg bg-brand-orange px-5 py-2.5 text-sm font-semibold text-white hover:bg-brand-orange-dark">
          See everything
        </Link>
      </div>
    </div>
  );
}
```
eslint-disable-next-line @next/next/no-img-element no photo: a calm letter tile

## WHEN SOMETHING GOES WRONG

no cards -> the shop has no active products in a category yet. Grey letter tiles -> those aisles have no product photos.

## IF YOU ONLY READ THIS PART

it gives a shopper a quick picture of the shop without making the owner upload extra photos.

Use it like this: `<ShopCategoryCards slug={slug} cards={toCategoryCards(slug, page.featured)} />`
