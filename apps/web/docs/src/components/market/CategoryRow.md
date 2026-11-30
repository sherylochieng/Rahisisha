**FILE: apps/web/src/components/market/CategoryRow.js**

## RELATED FILES

- [apps/web/docs/src/components/market/CategoryRow.md](CategoryRow.md) (its guide)
- [apps/web/src/lib/marketplaceView.js](../../../../src/lib/marketplaceView.js) (categoryIcon picks each icon)
- [apps/web/src/app/(market)/page.js](../../../../src/app/%28market%29/page.js) (shows it under the search bar)
- [apps/web/src/app/(market)/layout.js](../../../../src/app/%28market%29/layout.js) (loads the categories once)

## WHY THIS FILE EXISTS

The round orange category icons under the search bar, from your homepage design.

## WHY IMPORTANT

Categories are the quickest way to browse for someone who does not know what to type.

## DANGER

If the icons were hard-coded, a category head office adds tomorrow would never appear. The list comes from the API so it always matches what is really for sale.

## WHAT IT SOLVES

Real life: tapping the shoe icon opens /explore?category=shoes.

## SYSTEM DESIGN

Layer: component (server, no state). layout/page -> categories from the API -> <CategoryRow />. Must never: invent categories that have no products. Scaling: pure rendering of one page of data, so 1 shop or 10,000 shops costs the same here.

## SYSTEM DESIGN PRINCIPLE

Data-driven UI. Single source of truth: the API list (only categories that have a listed product).

## RULES

At most `max` icons then a See all icon. Icon from categoryIcon(slug). Labels are short (the first words of the name).

## HOW TO USE

<CategoryRow categories={categories} max={5} />

## REUSE IN FUTURE PROJECTS

Any directory: pass your own list. Copy the file and categoryIcon; adjust the icon names to your icon set.

## WHEN SOMETHING GOES WRONG

Symptom: the row is empty. Cause: no category has a listed product yet, or the API is down (null). The page then hides the row.

## LINE BY LINE (each piece of code, then its explanation)

```js
import Link from 'next/link';
import { categoryIcon } from '../../lib/marketplaceView';
```
Plain code: it follows from the explanation above it.

```js
const shortName = (name) => name.split(' ').slice(0, 2).join(' ');
```
shortName: "Women's fashion" -> "Women's fashion" is long for a small icon label, so use the first two words.

```js
export default function CategoryRow({ categories = [], max = 5 }) {
  if (categories.length === 0) return null;
  const shown = categories.slice(0, max);
```
CategoryRow({ categories, max })

```js
  return (
    <nav aria-label="Categories" className="flex justify-between gap-2 overflow-x-auto px-4 pb-1.5 pt-2.5">
      {shown.map((c) => (
        <Link key={c.slug} href={`/explore?category=${encodeURIComponent(c.slug)}`} className="flex w-[70px] shrink-0 flex-col items-center gap-1 text-center text-xs text-brand-navy">
          <i className={`ti ti-${categoryIcon(c.slug)} flex h-11 w-11 items-center justify-center rounded-full bg-orange-100 text-xl text-orange-700`} aria-hidden="true" />
          {shortName(c.name)}
        </Link>
      ))}
      {/* See all: every product, no category. */}
      <Link href="/explore" className="flex w-[70px] shrink-0 flex-col items-center gap-1 text-center text-xs text-brand-navy">
        <i className="ti ti-layout-grid flex h-11 w-11 items-center justify-center rounded-full bg-orange-100 text-xl text-orange-700" aria-hidden="true" />
        See all
      </Link>
    </nav>
  );
}
```
Plain code: it follows from the explanation above it.

## WHEN SOMETHING GOES WRONG, RECAP

Symptom: the row is empty. Cause: no category has a listed product yet, or the API is down (null). The page then hides the row.

## IF YOU ONLY READ THIS PART

The round orange category icons under the search bar, from your homepage design.

<CategoryRow categories={categories} max={5} />
