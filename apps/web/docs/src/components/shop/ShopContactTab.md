**FILE: apps/web/src/components/shop/ShopContactTab.js**

## RELATED FILES

- [apps/web/src/components/shop/ShopContactTab.js](../../../../src/components/shop/ShopContactTab.js) the file itself
- [apps/web/docs/src/components/shop/ShopContactTab.md](ShopContactTab.md) its guide
- [apps/web/src/app/shop/[slug]/page.js](../../../../src/app/shop/%5Bslug%5D/page.js) draws it when ?tab=contact
- [apps/web/src/components/shop/ShopContactCard.js](../../../../src/components/shop/ShopContactCard.js) the numbers, shown only after payment
- [apps/api/src/services/shopProfile.service.js](../../../../../api/src/services/shopProfile.service.js) readPublicCard: area, hours, delivery note (no numbers)

## WHY THIS FILE EXISTS

the Contact tab: where the shop is, when it is open and how delivery works.

## WHY IMPORTANT

shoppers decide to buy when they know the delivery rules and hours.

## DANGER

the shop's phone numbers must NEVER appear here: they are only given to someone who has paid.

## WHAT IT SOLVES

Real life: the sign on the door: "Open Mon-Sat 8 to 6. We deliver in Nairobi."

## SYSTEM DESIGN

component layer, server-safe. Shop page -> ShopContactTab(shop). Public text only.

## SYSTEM DESIGN PRINCIPLE

least exposure, separation of concerns.

## RULES

show only boxes that are filled; always say numbers are shared after payment; a friendly line when nothing is filled in.

## HOW TO USE (worked example)

```js
<ShopContactTab shop={shop} />
```

## REUSE IN FUTURE PROJECTS

any shop-like site: a "Visit us" tab. Copy the file (and its test), rename the words, run the test first.

## LINE BY LINE

```js
function Row({ label, value }) {
  if (!value) return null;
  return (
    <div className="py-3">
      <dt className="text-xs font-semibold uppercase tracking-wide text-gray-500">{label}</dt>
      <dd className="mt-0.5 whitespace-pre-line break-words text-base text-gray-800">{value}</dd>
    </div>
  );
}
```
Plain code: the lines above do the work described by the nearest comment; see the header sections of this guide for the reasons.

```js
export default function ShopContactTab({ shop }) {
  const any = shop.town || shop.area || shop.hours || shop.deliveryNote;
```
Plain code: the lines above do the work described by the nearest comment; see the header sections of this guide for the reasons.

```js
  return (
    <section className="rounded-lg border border-gray-200 bg-white p-5">
      <h2 className="font-display text-lg font-bold text-brand-navy">Contact {shop.name}</h2>
      {any ? (
        <dl className="mt-2 divide-y divide-gray-100">
          <Row label="Location" value={shop.town} />
          <Row label="Delivery areas" value={shop.area} />
          <Row label="Opening hours" value={shop.hours} />
          <Row label="Delivery" value={shop.deliveryNote} />
        </dl>
      ) : (
        <p className="mt-3 text-sm text-gray-600">This shop has not added its details yet.</p>
      )}
      <p className="mt-4 rounded-lg bg-gray-50 p-3 text-sm text-gray-700">
        The shop&apos;s phone and WhatsApp numbers are shared with you on your receipt after you pay.
      </p>
    </section>
  );
}
```
Plain code: the lines above do the work described by the nearest comment; see the header sections of this guide for the reasons.

## WHEN SOMETHING GOES WRONG

only the payment line shows -> the owner has not filled in area, hours or delivery note.

## IF YOU ONLY READ THIS PART

shoppers decide to buy when they know the delivery rules and hours.

Use it like this: `<ShopContactTab shop={shop} />`

## ADDED (About and Contact page)

Now the Contact SECTION of the merged page (`id="contact"`). It draws `ShopContactButtons` (Show contact, WhatsApp) from `shop.contacts`, the location with an "Open in Maps" link (only when the shop has a town), and the hours, areas and delivery note through `tidyLine`/`tidyText`. The older "numbers never here" rule now reads: only draw `shop.contacts`, which the API sends only while the owner's switch is on. The line about numbers coming on the receipt shows only when there are no public numbers.

## UPDATE (Week 31 Day 4, Interest and visits)

New optional prop slug, passed to ShopContactButtons so the Contact tab taps are counted. Nothing was removed.
