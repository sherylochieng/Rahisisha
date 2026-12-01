**FILE: apps/web/src/lib/shopShare.js**

## RELATED FILES

- [apps/web/src/lib/shopShare.js](../../../src/lib/shopShare.js) the file itself
- [apps/web/docs/src/lib/shopShare.md](shopShare.md) its guide
- [apps/web/tests/shopShare.test.mjs](../../../tests/shopShare.test.mjs) tests it
- [apps/web/src/components/shop/ShopShareButton.js](../../../src/components/shop/ShopShareButton.js) uses it
- [apps/web/src/hooks/useCopyLink.js](../../../src/hooks/useCopyLink.js) copies the link or opens the phone's share sheet

## WHY THIS FILE EXISTS

builds the address a shopper shares for a shop, and the words that go with it.

## WHY IMPORTANT

owners share one link with customers; the shared link must always be the clean shop address, never one with a search, page or tab in it.

## DANGER

the address must never carry the shopper's search or basket details. Only the origin and the shop word.

## WHAT IT SOLVES

Real life: "send me your shop link" and the shopper taps Share instead of copying from the address bar.

## SYSTEM DESIGN

lib layer, pure function. ShopShareButton -> shopShareData(origin, slug, name) -> { title, text, url } -> navigator.share or copy.

## SYSTEM DESIGN PRINCIPLE

functional core, thin button around it.

## RULES

url = origin without a trailing slash + /shop/<slug>. No query words. The text names the shop.

## HOW TO USE (worked example)

```js
const data = shopShareData(window.location.origin, 'aminas', 'Aminas Boutique');
```

## REUSE IN FUTURE PROJECTS

any page a person wants to send to a friend: a salon profile, a farm stall, a school page. Copy the file (and its test), rename the words, run the test first.

## LINE BY LINE

```js
export function shopShareData(origin, slug, name) {
  const base = String(origin || '').replace(/\/+$/, '');
  return {
    title: name,
    text: `Shop at ${name} and pay with M-Pesa.`,
    url: `${base}/shop/${slug}`,
  };
}
```
Plain code: the lines above do the work described by the nearest comment; see the header sections of this guide for the reasons.

## WHEN SOMETHING GOES WRONG

the shared link opens a 404 -> the slug is wrong; the link has extra words -> something other than this function built it.

## IF YOU ONLY READ THIS PART

owners share one link with customers; the shared link must always be the clean shop address, never one with a search, page or tab in it.

Use it like this: `const data = shopShareData(window.location.origin, 'aminas', 'Aminas Boutique');`
