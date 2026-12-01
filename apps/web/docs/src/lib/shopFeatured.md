**FILE: apps/web/src/lib/shopFeatured.js**

## RELATED FILES

- [apps/web/src/lib/shopFeatured.js](../../../src/lib/shopFeatured.js) the file itself
- [apps/web/docs/src/lib/shopFeatured.md](shopFeatured.md) its guide
- [apps/web/tests/shopFeatured.test.mjs](../../../tests/shopFeatured.test.mjs) tests it
- [apps/web/src/components/shop/ShopCategoryCards.js](../../../src/components/shop/ShopCategoryCards.js) draws the cards with it
- [apps/web/src/lib/shopTabs.js](../../../src/lib/shopTabs.js) categoryChipHref: where a card leads
- [apps/web/src/lib/photoUrl.js](../../../src/lib/photoUrl.js) the small photo address
- [apps/api/src/services/categories.service.js](../../../../api/src/services/categories.service.js) listFeaturedCategories: where the aisles come from

## WHY THIS FILE EXISTS

turns the API's featured aisles into ready-to-draw cards.

## WHY IMPORTANT

the About section's cards must lead to the right filtered shelf and never crash on an aisle without a photo.

## DANGER

the API answer is untrusted; a missing list or a half-filled row must give fewer cards, not an error.

## WHAT IT SOLVES

Real life: the signboards "Dresses (12)", "Shoes (8)" at the shop door, each pointing to its rack.

## SYSTEM DESIGN

lib layer, pure. API ?featured=1 -> fetchStorefront -> toCategoryCards(slug, list) -> ShopCategoryCards. Never reads the database.

## SYSTEM DESIGN PRINCIPLE

functional core, thin component shell; defensive parsing at the edge.

## RULES

at most 6 cards; each needs a slug and a name; the cover is shrunk with photoUrl(card) and may be empty (the card shows a letter tile); the count is turned into "12 items".

## HOW TO USE (worked example)

```js
const cards = toCategoryCards('aminas', page.featured);
```

## REUSE IN FUTURE PROJECTS

a farm produce marketplace: "Vegetables (14)", "Fruit (9)" cards on the farm's about page. Copy the file (and its test), rename the words, run the test first.

## LINE BY LINE

```js
import { categoryChipHref } from './shopTabs.js';
import { photoUrl } from './photoUrl.js';
```
Plain code: the lines above do the work described by the nearest comment; see the header sections of this guide for the reasons.

```js
export const MAX_CARDS = 6;
```
The most cards the About section shows.

```js
export function countLabel(n) {
  return n === 1 ? '1 item' : `${Number.isInteger(n) && n > 0 ? n : 0} items`;
}
```
countLabel(n) -> '1 item' | '12 items'.

```js
export function toCategoryCards(slug, list) {
  if (!Array.isArray(list)) return [];
  const cards = [];
  for (const c of list) {
    if (!c || typeof c.slug !== 'string' || typeof c.name !== 'string' || !c.slug || !c.name) continue;
    cards.push({
      key: c.slug,
      name: c.name,
      href: categoryChipHref(slug, c.slug),
      cover: typeof c.cover === 'string' && c.cover ? photoUrl(c.cover, 'card') : null,
      countText: countLabel(c.count),
    });
    if (cards.length === MAX_CARDS) break;
  }
  return cards;
}
```
toCategoryCards(slug, list) -> [{ key, name, href, cover, countText }] (never throws).

## WHEN SOMETHING GOES WRONG

no cards appear -> the shop has no active products in a category, or ?featured=1 was not sent.

## IF YOU ONLY READ THIS PART

the About section's cards must lead to the right filtered shelf and never crash on an aisle without a photo.

Use it like this: `const cards = toCategoryCards('aminas', page.featured);`
