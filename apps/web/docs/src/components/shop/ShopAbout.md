**FILE: apps/web/src/components/shop/ShopAbout.js**

## RELATED FILES

- [apps/web/src/components/shop/ShopAbout.js](../../../../src/components/shop/ShopAbout.js) the file itself
- [apps/web/docs/src/components/shop/ShopAbout.md](ShopAbout.md) its guide
- [apps/web/src/app/shop/[slug]/page.js](../../../../src/app/shop/%5Bslug%5D/page.js) draws it when ?tab=about
- [apps/api/src/services/shopProfile.service.js](../../../../../api/src/services/shopProfile.service.js) readPublicCard: where about, description and town come from

## WHY THIS FILE EXISTS

the About tab: what the shop says about itself.

## WHY IMPORTANT

shoppers trust a shop that says who it is.

## DANGER

it must show only public text (the API never sends phone numbers here).

## WHAT IT SOLVES

Real life: the "Our story" board on a shop wall.

## SYSTEM DESIGN

component layer, server-safe. Shop page -> ShopAbout(shop). Reads only fields the public card carries.

## SYSTEM DESIGN PRINCIPLE

separation of concerns, least exposure.

## RULES

About text first; the one-line description if there is no longer text; a friendly line when neither exists. Line breaks the owner typed are kept.

## HOW TO USE (worked example)

```js
<ShopAbout shop={shop} />
```

## REUSE IN FUTURE PROJECTS

any shop-like site: an "About us" tab. Copy the file (and its test), rename the words, run the test first.

## LINE BY LINE

```js
export default function ShopAbout({ shop }) {
  const text = shop.about || shop.description || '';
```
Plain code: the lines above do the work described by the nearest comment; see the header sections of this guide for the reasons.

```js
  return (
    <section className="rounded-lg border border-gray-200 bg-white p-5">
      <h2 className="font-display text-lg font-bold text-brand-navy">About {shop.name}</h2>
      {shop.town && <p className="mt-1 text-sm text-gray-600">{shop.town}</p>}
      {text ? (
        <p className="mt-3 whitespace-pre-line break-words text-base text-gray-800">{text}</p>
      ) : (
        <p className="mt-3 text-sm text-gray-600">This shop has not added its story yet.</p>
      )}
    </section>
  );
}
```
Plain code: the lines above do the work described by the nearest comment; see the header sections of this guide for the reasons.

## WHEN SOMETHING GOES WRONG

the friendly empty line shows -> the owner has not filled in About or the one-line description.

## IF YOU ONLY READ THIS PART

shoppers trust a shop that says who it is.

Use it like this: `<ShopAbout shop={shop} />`

## ADDED (About and Contact page)

The section has `id="about"` (where the About sign jumps to), shows the text through `tidyText` (clean sentences; the saved words are untouched) and draws `ShopCategoryCards` under the text (the shop's biggest aisles, from `?featured=1`). New props: `slug`, `cards`.
