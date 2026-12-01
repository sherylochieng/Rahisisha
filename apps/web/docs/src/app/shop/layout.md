**FILE: apps/web/src/app/shop/layout.js**

## RELATED FILES

- [apps/web/src/app/shop/layout.js](../../../../src/app/shop/layout.js) the file itself
- apps/web/docs/src/app/shop/layout.md its guide
- [apps/web/src/app/(market)/layout.js](../../../../src/app/%28market%29/layout.js) loads the same icon font for the marketplace
- [apps/web/src/components/market/SearchBar.js](../../../../src/components/market/SearchBar.js) uses the icons on a shop page too

## WHY THIS FILE EXISTS

shop pages now reuse marketplace parts (search bar, cards) that draw Tabler icons, and the icon font was only loaded for the marketplace.

## WHY IMPORTANT

without it the search magnifier and the pin icons are blank on every shop page.

## DANGER

none beyond a few extra kilobytes of CSS on shop pages.

## WHAT IT SOLVES

Real life: the same signs on every street of the mall.

## SYSTEM DESIGN

a pass-through layout (it draws its children unchanged). Route /shop/** -> THIS -> page.

## SYSTEM DESIGN PRINCIPLE

DRY: one stylesheet import per route group.

## HOW TO USE (worked example)

```js
nothing to call; Next.js applies it to every page under /shop.
```

## REUSE IN FUTURE PROJECTS

any route group that needs a stylesheet its sibling groups do not. Copy the file (and its test), rename the words, run the test first.

## LINE BY LINE

```js
import '@tabler/icons-webfont/dist/tabler-icons.min.css';
```
Plain code: the lines above do the work described by the nearest comment; see the header sections of this guide for the reasons.

```js
export default function ShopLayout({ children }) {
  return children;
}
```
Plain code: the lines above do the work described by the nearest comment; see the header sections of this guide for the reasons.

## WHEN SOMETHING GOES WRONG

icons missing on a shop page -> this file was removed or the package is not installed.

## IF YOU ONLY READ THIS PART

without it the search magnifier and the pin icons are blank on every shop page.

Use it like this: `nothing to call; Next.js applies it to every page under /shop.`
