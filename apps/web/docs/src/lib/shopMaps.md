**FILE: apps/web/src/lib/shopMaps.js**

## RELATED FILES

- [apps/web/src/lib/shopMaps.js](../../../src/lib/shopMaps.js) the file itself
- [apps/web/docs/src/lib/shopMaps.md](shopMaps.md) its guide
- [apps/web/tests/shopMaps.test.mjs](../../../tests/shopMaps.test.mjs) tests it
- [apps/web/src/components/shop/ShopContactTab.js](../../../src/components/shop/ShopContactTab.js) draws the "Open in Maps" link with it

## WHY THIS FILE EXISTS

builds the "Open in Maps" address from the shop's name and town.

## WHY IMPORTANT

a shopper who wants to visit the shop needs one tap to see where it is.

## DANGER

the address must be safely encoded; a town with & or # in it must not break the link. Online-only shops have no town, so the link must be left out (empty text), never a map of nothing.

## WHAT IT SOLVES

Real life: a customer taps the address on a shop's flyer and the phone's map opens on that place.

## SYSTEM DESIGN

lib layer, pure function. Contact section -> mapsHref({ name, town }) -> text. Takes only public card fields.

## SYSTEM DESIGN PRINCIPLE

pure function, no side effects, easy to test; encode at the edge.

## RULES

no town = empty text (draw no link). Name plus town are searched together so the right shop is found. Always the official Google Maps search address.

## HOW TO USE (worked example)

```js
const href = mapsHref({ name: shop.name, town: shop.town }); if (href) <a href={href}>Open in Maps</a>
```

## REUSE IN FUTURE PROJECTS

a salon booking site or a school page: any place with a name and a town. Copy the file (and its test), rename the words, run the test first.

## LINE BY LINE

```js
export function mapsHref({ name = '', town = '' } = {}) {
  const place = typeof town === 'string' ? town.trim() : '';
  if (!place) return '';
  const shop = typeof name === 'string' ? name.trim() : '';
  const query = shop ? `${shop}, ${place}` : place;
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`;
}
```
Plain code: the lines above do the work described by the nearest comment; see the header sections of this guide for the reasons.

## WHEN SOMETHING GOES WRONG

the link opens the wrong place -> the owner's town is too vague; ask them to write the town and estate.

## IF YOU ONLY READ THIS PART

a shopper who wants to visit the shop needs one tap to see where it is.

Use it like this: `const href = mapsHref({ name: shop.name, town: shop.town }); if (href) <a href={href}>Open in Maps</a>`
