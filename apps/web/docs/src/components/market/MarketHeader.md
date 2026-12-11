**FILE: apps/web/src/components/market/MarketHeader.js**

## RELATED FILES

- [apps/web/docs/src/components/market/MarketHeader.md](MarketHeader.md) (its guide)
- [apps/web/src/components/market/SearchBar.js](../../../../src/components/market/SearchBar.js) (the compact search it reveals)
- [apps/web/src/hooks/useScrolledPast.js](../../../../src/hooks/useScrolledPast.js) (tells it when you have scrolled)
- [apps/web/src/app/(market)/layout.js](../../../../src/app/%28market%29/layout.js) (renders it on every marketplace page)

## WHY THIS FILE EXISTS

The marketplace top bar: brand, written links Explore products and Explore shops, Login, Become a seller. It stays on top, and after you scroll down it also shows a compact search and the categories.

## WHY IMPORTANT

It is the navigation of the whole marketplace. Search and categories must be one tap away however far down the shopper has scrolled.

## DANGER

Without it a shopper on a long page has to scroll all the way back up to search. If it were not sticky, Login and Become a seller would be out of reach.

## WHAT IT SOLVES

Real life: you scroll through 40 dresses, want shoes instead, and the search and category chips are right there at the top.

## SYSTEM DESIGN

Layer: component (client: needs to know about scrolling). Shopper scrolls -> useScrolledPast(260) -> true -> compact search + chips appear. Must never: fetch data (the categories arrive as props from the server layout). Scaling: pure rendering of one page of data, so 1 shop or 10,000 shops costs the same here.

## SYSTEM DESIGN PRINCIPLE

Reuse the existing hook (no new scroll code). Server fetches, client only toggles visibility.

## RULES

sticky top-0 with a z-index above cards. The compact part uses the same SearchBar as the page. No bag icon yet (the baskets page comes in batch 2).

## HOW TO USE

<MarketHeader categories={categories} /> once, in the marketplace layout.

## REUSE IN FUTURE PROJECTS

Any catalogue site: pass your own links and categories; keep the scroll-reveal idea. Copy the file and useScrolledPast.

## WHEN SOMETHING GOES WRONG

Symptom: the search bar never appears while scrolling. Cause: the page scrolls inside a div (not the window), so useScrolledPast never fires. Keep marketplace pages scrolling on the window.

## LINE BY LINE (each piece of code, then its explanation)

```js
'use client';
```
Plain code: it follows from the explanation above it.

```js
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useScrolledPast } from '../../hooks/useScrolledPast';
import SearchBar from './SearchBar';
import { categoryIcon } from '../../lib/marketplaceView';
```
Plain code: it follows from the explanation above it.

```js
function NavLink({ href, here, children }) {
  return (
    <Link href={href} className={`whitespace-nowrap border-b-2 py-1 text-[13px] text-brand-navy hover:text-orange-600 ${here ? 'border-brand-orange font-medium' : 'border-transparent'}`}>
      {children}
    </Link>
  );
}
```
NavLink: a written link. The page you are on gets an orange underline.

```js
export default function MarketHeader({ categories = [] }) {
  const pathname = usePathname();
  // True once you have scrolled 260px: then the compact search and chips slide in.
  const scrolled = useScrolledPast(260);
```
MarketHeader({ categories })

```js
  return (
    <header className="sticky top-0 z-40 bg-white shadow-[0_1px_0_#E2E8F0]">
      {/* ROW 1: brand on the left, Login + Become a seller on the right. */}
      <div className="mx-auto flex max-w-5xl items-center justify-between gap-3 px-4 pb-1.5 pt-2.5 md:py-2.5">
        <div className="flex items-center gap-6">
          <Link href="/" className="font-display text-[15px] font-semibold text-brand-navy">Rahisisha Biashara</Link>
          {/* On a computer the two links sit next to the brand. */}
          <nav aria-label="Marketplace" className="hidden items-center gap-5 md:flex">
            <NavLink href="/explore" here={pathname === '/explore'}>Explore products</NavLink>
            <NavLink href="/shops" here={pathname === '/shops'}>Explore shops</NavLink>
          </nav>
        </div>
        <div className="flex items-center gap-3">
          <Link href="/login" className="text-[13px] text-brand-navy hover:text-orange-600">Login</Link>
          <Link href="/sell" className="rounded-lg bg-brand-orange px-3 py-1.5 text-xs font-medium text-white hover:bg-brand-orange-dark md:px-3.5 md:text-[13px]">Become a seller</Link>
        </div>
      </div>
```
Plain code: it follows from the explanation above it.

```js
      {/* ROW 2 (phones only): the two written links, under the brand. */}
      <nav aria-label="Marketplace" className="mx-auto flex max-w-5xl gap-5 px-4 pb-1 md:hidden">
        <NavLink href="/explore" here={pathname === '/explore'}>Explore products</NavLink>
        <NavLink href="/shops" here={pathname === '/shops'}>Explore shops</NavLink>
      </nav>
```
Plain code: it follows from the explanation above it.

```js
      {/* COMPACT ROW: only after scrolling. Search + category chips. */}
      {scrolled && (
        <div className="border-t border-slate-200 bg-white">
          <div className="mx-auto max-w-5xl px-4 py-2">
            <SearchBar categories={categories} size="sm" />
            <div className="mt-2 flex gap-1.5 overflow-x-auto pb-0.5">
              {categories.map((c) => (
                <Link key={c.slug} href={`/explore?category=${encodeURIComponent(c.slug)}`} className="inline-flex shrink-0 items-center gap-1 rounded-full border border-slate-300 bg-white px-3 py-1 text-xs text-brand-navy hover:border-brand-orange">
                  <i className={`ti ti-${categoryIcon(c.slug)}`} aria-hidden="true" />{c.name}
                </Link>
              ))}
              <Link href="/explore" className="inline-flex shrink-0 items-center gap-1 rounded-full border border-slate-300 bg-white px-3 py-1 text-xs text-brand-navy hover:border-brand-orange">
                <i className="ti ti-layout-grid" aria-hidden="true" />See all
              </Link>
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
```
Plain code: it follows from the explanation above it.

## WHEN SOMETHING GOES WRONG, RECAP

Symptom: the search bar never appears while scrolling. Cause: the page scrolls inside a div (not the window), so useScrolledPast never fires. Keep marketplace pages scrolling on the window.

## IF YOU ONLY READ THIS PART

The marketplace top bar: brand, written links Explore products and Explore shops, Login, Become a seller. It stays on top, and after you scroll down it also shows a compact search and the categories.

<MarketHeader categories={categories} /> once, in the marketplace layout.

## UPDATED (Week 30 Day 3, baskets): the bag

The top row now has [BagButton](BagButton.md) (a shopping-bag icon with an orange number of items across all shops) between the links and "Login". It links to `/baskets`. Nothing else in the header changed. The bag is a small client component of its own, so the header's scroll behaviour is untouched.

## UPDATE (Week 31 Day 5, roomier phone header)

- **Problem:** on a phone, row 1 held four things (brand, bag, Login, Become a seller) and the whole header felt crowded.
- **Now, on a phone:** row 1 holds the brand and the orange **Become a seller** button. Row 2 holds **Explore products**, **Explore shops**, the bag ([BagButton](BagButton.md)) and **Login**, spread with equal gaps from the left edge to the right edge (`justify-between`). The links' `nav` uses `contents`, so all four items are direct children of that one row.
- **On a computer nothing changes:** brand and the two links on the left, the bag, Login and Become a seller on the right.
- **How it is written:** the bag and Login are defined once as `bagAndLogin` and drawn twice, in a wrapper that is `hidden md:flex` on row 1 (computer) and in a row that is `md:hidden` (phone). One definition means they can never drift apart. The wrappers are switched by CSS only, so the browser shows one of them and the other costs nothing visible.
- **Real life:** an owner opens the site on a phone and sees a clean top row with one orange button. A shopper finds the bag and Login together at the right end of the links row.
- **When something goes wrong:** if Login or the bag disappear on a phone, check that the row-2 `md:hidden` wrapper still contains `{bagAndLogin}`. If they show twice on a computer, the row-2 wrapper lost `md:hidden`. The checks are in [marketHeaderPhone.test](../../../tests/marketHeaderPhone.test.md).
- **Truly removed from the code (the lines were rewritten, content kept):** the old right-hand group on row 1 (bag, Login, Become a seller in one group) and the old phone-only links row. Every link, the bag and the button are still on the page, in their new places.

Nothing else was removed from this guide by this update.

## UPDATE (Week 31 Day 5, your logo)

RELATED: [BrandLogo.js](../../../../src/components/shared/BrandLogo.js) ([guide](../shared/BrandLogo.md)) · [brandLogo.js](../../../../src/lib/brandLogo.js) · [wiring test](../../../../tests/brandLogoWiring.test.mjs)

**What changed.** The plain text "Rahisisha Biashara" brand is now your own logo, drawn by the shared BrandLogo component (lockup).

**LINE BY LINE (the new code).**

```jsx
<Link href="/" aria-label="Rahisisha Biashara home" className="flex items-center"><BrandLogo variant="lockup" height={30} priority /></Link>
```

Reading it: `variant` chooses the picture for the background ('lockup' for white, 'tile' for navy), `height` is how tall it is in pixels (the width follows the real shape, so it is never stretched), `decorative` means the name is already written next to it so a screen reader does not say it twice, and `priority` loads the logo at once at the top of a page.

**Real life.** A shopper opens the marketplace on a phone and sees your bag and name at the top.

**When something goes wrong.** Symptom: the header looks empty. Cause: BrandLogo import removed or the PNG missing from public/brand.

**Reuse in another project.** Use the same component with your own logo files; only brandLogo.js and the PNGs change.

Nothing was removed from this guide by this update. The removed lines in the code were the old text brand or orange R circle that the logo replaces.
