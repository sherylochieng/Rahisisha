**FILE: apps/web/src/components/shop/ShopStickyBar.js**

## RELATED FILES

- [apps/web/src/components/shop/ShopStickyBar.js](../../../../src/components/shop/ShopStickyBar.js) the file itself
- [apps/web/docs/src/components/shop/ShopStickyBar.md](ShopStickyBar.md) its guide
- [apps/web/src/app/shop/[slug]/page.js](../../../../src/app/shop/%5Bslug%5D/page.js) puts the tabs, search and chips inside it
- [apps/web/src/components/shop/ShopTabs.js](../../../../src/components/shop/ShopTabs.js) the Shop, About, Contact signs (passed in as tabs)
- [apps/web/src/components/shop/ShopSearchArea.js](../../../../src/components/shop/ShopSearchArea.js) the search box and the chip rows (passed in)
- [apps/web/src/hooks/useScrolledPast.js](../../../../src/hooks/useScrolledPast.js) tells it when you have scrolled down

## WHY THIS FILE EXISTS

keeps the tabs and the search bar pinned to the top while you scroll the shelves, like the marketplace.

## WHY IMPORTANT

a shopper who has scrolled through 30 products can search or switch category without going back to the top.

## DANGER

it must be a direct child of the tall page wrapper, or "sticky" stops working. The chips are hidden on phones after you scroll, so the pinned bar does not fill the screen.

## WHAT IT SOLVES

Real life: the menu board that stays at the top of the shop window while you walk along the racks.

## SYSTEM DESIGN

component layer, client island (needs scroll). Server page -> ShopStickyBar({ tabs, search, chips }) -> children are server-rendered nodes passed in, so only this small shell runs in the browser.

## SYSTEM DESIGN PRINCIPLE

thin client shell around server-rendered content; DRY (the same bar for the Shop and About pages).

## RULES

tabs always pinned. search shown when given. chips shown at the top of the page; once scrolled past 120px they hide on phones (sm and wider keep them).

## HOW TO USE (worked example)

```js
<ShopStickyBar tabs={<ShopTabs .../>} search={<ShopSearchBox .../>} chips={<ShopChipRows .../>} />
```

## REUSE IN FUTURE PROJECTS

any long listing page: pin a filter bar and collapse the extras on small screens. Copy the file (and its test), rename the words, run the test first.

## LINE BY LINE

```js
'use client';
```
Plain code: the lines above do the work described by the nearest comment; see the header sections of this guide for the reasons.

```js
import { useScrolledPast } from '../../hooks/useScrolledPast';
```
Plain code: the lines above do the work described by the nearest comment; see the header sections of this guide for the reasons.

```js
export default function ShopStickyBar({ tabs, search = null, chips = null }) {
  const scrolled = useScrolledPast(120);
```
ShopStickyBar({ tabs, search, chips }): the pinned block. true once you have scrolled 120px down

```js
  return (
    <div className="sticky top-0 z-30 bg-white shadow-sm">
      {tabs}
      {search && <div className="mx-auto max-w-5xl px-4 pt-3">{search}</div>}
      {/* The sort and category chips: on phones they tuck away after you scroll, on bigger screens they stay. */}
      {chips && <div className={`mx-auto max-w-5xl px-4 pb-3 ${scrolled ? 'hidden sm:block' : ''}`}>{chips}</div>}
      {/* a little room under a search bar that has no chips below it */}
      {search && !chips && <div className="pb-3" />}
    </div>
  );
}
```
sticky top-0 = stays at the top of the screen; z-30 = above the product cards; the shadow shows it is floating.

## WHEN SOMETHING GOES WRONG

it scrolls away -> a parent has overflow set, or it is not a direct child of the page wrapper. Chips never hide -> useScrolledPast is not firing (check the browser console).

## IF YOU ONLY READ THIS PART

a shopper who has scrolled through 30 products can search or switch category without going back to the top.

Use it like this: `<ShopStickyBar tabs={<ShopTabs .../>} search={<ShopSearchBox .../>} chips={<ShopChipRows .../>} />`

## CHANGED (cards in full)

The whole bar now slides up out of view while you scroll down and glides back when you scroll up (`useHideOnScrollDown`, rule in `lib/stickyBar.js`). While the search box has focus it always stays, so typing is never interrupted.

## CHANGED (centred tabs)

The bar now pins ONLY the search box and the category chips; the tabs moved into the navy header. It no longer slides away (so search is always reachable) and it needs no browser state, so it is a plain server-safe component. `useHideOnScrollDown` and `lib/stickyBar.js` are kept as files in case a slide-away bar is wanted again; nothing uses them now.
