**FILE: apps/web/src/components/shop/ShopShareButton.js**

## RELATED FILES

- [apps/web/src/components/shop/ShopShareButton.js](../../../../src/components/shop/ShopShareButton.js) the file itself
- [apps/web/docs/src/components/shop/ShopShareButton.md](ShopShareButton.md) its guide
- [apps/web/src/lib/shopShare.js](../../../../src/lib/shopShare.js) the link and words
- [apps/web/src/hooks/useCopyLink.js](../../../../src/hooks/useCopyLink.js) the share sheet or copy
- [apps/web/src/components/shop/OrdersLink.js](../../../../src/components/shop/OrdersLink.js) its neighbour in the header (same look)
- [apps/web/src/app/shop/[slug]/page.js](../../../../src/app/shop/%5Bslug%5D/page.js) draws it in the header

## WHY THIS FILE EXISTS

the Share button in the shop header: opens the phone's share sheet, or copies the shop link on a laptop.

## WHY IMPORTANT

owners and shoppers spread the shop by sharing one link.

## DANGER

the link is built in the browser from the real address, so it works on any domain. It shares the clean shop address only.

## WHAT IT SOLVES

Real life: a customer taps Share, picks WhatsApp, and sends the shop to her friend.

## SYSTEM DESIGN

component layer, small client island (needs the browser). Header -> ShopShareButton -> useCopyLink (share or copy) + shopShareData (pure).

## SYSTEM DESIGN PRINCIPLE

reuse an existing hook (DRY); pure rule in lib.

## RULES

if the phone can share, open its share sheet; otherwise copy the link and say "Link copied" for a few seconds.

## HOW TO USE (worked example)

```js
<ShopShareButton slug={slug} name={shop.name} />
```

## REUSE IN FUTURE PROJECTS

a Share button on any public page. Copy the file (and its test), rename the words, run the test first.

## LINE BY LINE

```js
'use client';
```
Plain code: the lines above do the work described by the nearest comment; see the header sections of this guide for the reasons.

```js
import { useCopyLink } from '../../hooks/useCopyLink';
import { shopShareData } from '../../lib/shopShare';
```
Plain code: the lines above do the work described by the nearest comment; see the header sections of this guide for the reasons.

```js
export default function ShopShareButton({ slug, name }) {
  const { message, canShare, share, copy } = useCopyLink();
```
ShopShareButton({ slug, name }): the Share button.

```js
  function onClick() {
    const data = shopShareData(window.location.origin, slug, name);
    if (canShare) share(data);
    else copy(data.url);
  }
```
Plain code: the lines above do the work described by the nearest comment; see the header sections of this guide for the reasons.

```js
  return (
    <div className="relative">
      <button
        type="button"
        onClick={onClick}
        aria-label="Share this shop"
        className="flex min-h-[44px] shrink-0 flex-col items-center justify-center rounded-lg px-2 text-white transition hover:bg-white/10 active:bg-white/20"
      >
        {/* Tabler "share" shape, drawn inline. Decoration: the word below says it. */}
        <svg aria-hidden="true" viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
          <path d="M6 12m-3 0a3 3 0 1 0 6 0a3 3 0 1 0 -6 0" />
          <path d="M18 6m-3 0a3 3 0 1 0 6 0a3 3 0 1 0 -6 0" />
          <path d="M18 18m-3 0a3 3 0 1 0 6 0a3 3 0 1 0 -6 0" />
          <path d="M8.7 10.7l6.6 -3.4" />
          <path d="M8.7 13.3l6.6 3.4" />
        </svg>
        <span className="mt-0.5 text-[11px] font-semibold leading-none">Share</span>
      </button>
      {/* The little note: "Copied!" (from the hook). role=status so screen readers read it. */}
      {message && (
        <p role="status" className="absolute right-0 top-full z-40 mt-1 whitespace-nowrap rounded-lg bg-white px-3 py-1.5 text-xs font-semibold text-brand-navy shadow-md">
          {message === 'Copied!' ? 'Link copied' : message}
        </p>
      )}
    </div>
  );
}
```
Plain code: the lines above do the work described by the nearest comment; see the header sections of this guide for the reasons.

## WHEN SOMETHING GOES WRONG

nothing happens on tap -> the browser blocked clipboard access; the line "Could not copy" shows instead.

## IF YOU ONLY READ THIS PART

owners and shoppers spread the shop by sharing one link.

Use it like this: `<ShopShareButton slug={slug} name={shop.name} />`

## CHANGED (shop header)

The button is now a bordered row (icon and the word "Share" side by side) so it matches the new Orders button and the pair can be stacked, Share above Orders.
