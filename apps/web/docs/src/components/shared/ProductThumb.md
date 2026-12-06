**FILE: apps/web/src/components/shared/ProductThumb.js** (Week 30 Day 5, Batch C1b)

## RELATED FILES
- [apps/web/src/components/shared/ProductThumb.js](../../../../src/components/shared/ProductThumb.js) (the code)
- [StockRow.md](../owner/StockRow.md) (shows it first in each row)
- [photoUrl.md](../../lib/photoUrl.md) (`photoUrl`, the small Cloudinary picture)
- [stockView.md](../../lib/stockView.md) (`initialOf`)

## WHY THIS FILE EXISTS
You asked for the product photo to start every row. One tile used everywhere, so the Products page can reuse it.

## WHY IMPORTANT / DANGER
No photo must never mean a hole or a broken icon. A full-size photo in a small tile wastes a customer's data.

## WHAT IT SOLVES
Maasai shuka shows its picture; Cooking oil (no photo) shows a navy tile with a C.

## SYSTEM DESIGN
`StockRow -> ProductThumb -> <img>`. Presentational component, no state, no fetching. The 200px Cloudinary version keeps 20 rows light for 10,000 shops.

## RULES
Always 44 x 44 px, rounded; alt text is the name; image loads lazily; the letter tile is hidden from screen readers (the name is already next to it).

## LINE BY LINE
```js
const BOX = 'flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-lg';
```
The one size and shape so every row lines up.
```js
if (imageUrl) { return (<span ...><img src={photoUrl(imageUrl, 'thumb')} alt={name} loading="lazy" .../></span>); }
```
With a photo: the small version. `object-cover` crops instead of stretching.
```js
<span aria-hidden="true" className={`${BOX} bg-brand-navy ...`}>{initialOf(name)}</span>
```
Without a photo: navy tile with the first letter.

## HOW TO USE
`<ProductThumb name={item.name} imageUrl={item.imageUrl} />`

## REUSE IN FUTURE PROJECTS
A salon service list or a farm produce list: copy unchanged; change `bg-brand-navy` to your colour. Checklist: the file, `photoUrl`, `initialOf`.

## WHEN SOMETHING GOES WRONG
Grey square: the image link is dead (the letter tile only appears when the link is empty). Letter shows although a photo exists: the API sent `imageUrl: null`; check the product's `image_url`.

## IF YOU ONLY READ THIS PART
Photo if there is one, letter tile if not, always the same square.

---

## UPDATE (6 Dec, shared UI kit v1): moved to shared

This file moved from `components/owner/` to `components/shared/` (with `git mv`, so its history is kept) because other pages will use it. Its code did not change. The Stock page and `StockToolbar` import it from the new place.
