**FILE: apps/web/src/components/shop/ShopTabs.js**

## RELATED FILES

- [apps/web/src/components/shop/ShopTabs.js](../../../../src/components/shop/ShopTabs.js) the file itself
- [apps/web/docs/src/components/shop/ShopTabs.md](ShopTabs.md) its guide
- [apps/web/src/lib/shopTabs.js](../../../../src/lib/shopTabs.js) SHOP_TABS and shopTabHref
- [apps/web/src/app/shop/[slug]/page.js](../../../../src/app/shop/%5Bslug%5D/page.js) draws it under the shop header

## WHY THIS FILE EXISTS

the Shop, About and Contact signs under the shop header.

## WHY IMPORTANT

shoppers learn who the shop is and how to reach it without leaving the shop link.

## DANGER

a wrong href opens the wrong tab or loses the search.

## WHAT IT SOLVES

Real life: the signs above the shop door.

## SYSTEM DESIGN

component layer, a set of links (no state). Page -> ShopTabs -> shopTabHref -> /shop/<slug>?tab=...

## SYSTEM DESIGN PRINCIPLE

separation of concerns, DRY (names live in lib/shopTabs.js).

## RULES

the active tab is marked (aria-current and a thick orange line); tabs are big enough for a thumb.

## HOW TO USE (worked example)

```js
<ShopTabs slug={slug} active={tab} />
```

## REUSE IN FUTURE PROJECTS

a salon app: Services / About / Contact; a school app: Fees / News / Contact. Copy the file (and its test), rename the words, run the test first.

## LINE BY LINE

```js
import Link from 'next/link';
```
Plain code: the lines above do the work described by the nearest comment; see the header sections of this guide for the reasons.

```js
import { SHOP_TABS, shopTabHref } from '../../lib/shopTabs';
```
Plain code: the lines above do the work described by the nearest comment; see the header sections of this guide for the reasons.

```js
export default function ShopTabs({ slug, active = 'shop' }) {
  return (
    <nav aria-label="Shop sections" className="border-b border-gray-200 bg-white">
      <ul className="mx-auto flex max-w-5xl px-4">
        {SHOP_TABS.map((t) => {
          const on = t.key === active;
          return (
            <li key={t.key} className="flex-1 sm:flex-none">
              <Link
                href={shopTabHref(slug, t.key)}
                aria-current={on ? 'page' : undefined}
                className={`block border-b-[3px] px-5 py-3 text-center text-base ${
                  on ? 'border-brand-orange font-bold text-brand-navy' : 'border-transparent font-medium text-gray-600 hover:text-brand-navy'
                }`}
              >
                {t.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
```
Plain code: the lines above do the work described by the nearest comment; see the header sections of this guide for the reasons.

## WHEN SOMETHING GOES WRONG

no tab highlighted -> `active` is not one of shop, about, contact.

## IF YOU ONLY READ THIS PART

shoppers learn who the shop is and how to reach it without leaving the shop link.

Use it like this: `<ShopTabs slug={slug} active={tab} />`

## CHANGED (shop header)

The signs now sit in the navy header colour: white words, an orange line under the one you are on, and the same orange line with a soft lighter background when you hover another. Only the colours and spacing changed; the links and the active rule are the same.

## CHANGED (centred tabs)

The signs are now centred (`justify-center`) and are drawn inside the navy header, so they scroll away with it instead of being pinned.
