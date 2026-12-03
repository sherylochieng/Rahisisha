**FILE: apps/web/src/components/market/BagTabs.js**

## RELATED FILES

- [apps/web/src/components/market/BagTabs.js](../../../../src/components/market/BagTabs.js) (the code this guide explains)
- apps/web/docs/src/components/market/BagTabs.md (its guide)
- [apps/web/src/app/(market)/baskets/page.js](../../../../src/app/%28market%29/baskets/page.js) (shows the tabs above the baskets)
- [apps/web/src/app/(market)/my-orders/page.js](../../../../src/app/%28market%29/my-orders/page.js) (shows the tabs above the orders)
- [apps/web/src/components/market/BagButton.js](../../../../src/components/market/BagButton.js) (the bag icon that leads here)

## WHY THIS FILE EXISTS

The bag icon opens "Baskets" (not yet paid). Orders already started or paid live on "My orders". Two small tabs let the
shopper hop between them without hunting. One component so both pages share it (DRY).

## WHY IMPORTANT

If a shopper cannot find My orders, a paid order is as good as lost to them.

## DANGER

Wrong links here strand the shopper. Keep the two paths in step with the page folders.

## WHAT IT SOLVES

Amina paid and went back to the bag: she sees "Baskets | My orders" and taps My orders to add her delivery details.

## SYSTEM DESIGN

Layer: component (server-safe, no state). Flow: page -> BagTabs(active) -> two links. Must never fetch or read storage.

## SYSTEM DESIGN PRINCIPLE

DRY and separation of concerns: navigation in one place, data in the hooks.

## RULES

The active tab is not a link target change, it is marked with aria-current="page".

## DECISIONS

Tabs as plain links (not client state) so each page keeps its own URL and the back button works.

## WHERE USED

baskets/page.js and my-orders/page.js.

## TRADEOFFS

Gain: simple and shareable URLs. Cost: a page load per tab (small).

## HOW TO USE (worked example)

```js
<BagTabs active="orders" />   // active is 'baskets' or 'orders'
```

## REUSE IN FUTURE PROJECTS

Any two-view account area (a salon's "Upcoming | Past bookings"): rename the tabs and paths. Copy the file, keep aria-current.

## WHEN SOMETHING GOES WRONG

Symptom: both tabs look the same. Cause: active prop missing or misspelled. Symptom: 404 on tap: the page folder name changed.

## LINE BY LINE

### TABS
```js
const TABS = [
  { key: 'baskets', href: '/baskets', label: 'Baskets' },
  { key: 'orders', href: '/my-orders', label: 'My orders' },
];
```
The key matches the `active` prop; the href matches the page folder. One list, so adding a third tab later is one line.

### BagTabs({ active })
Draws a `nav` with a link per tab. The active tab gets `aria-current="page"`, navy text and an orange underline; the other is grey and darkens on hover. `-mb-px` lets the underline sit on top of the nav's grey line. Real life: the two labelled drawers under the bag icon.

## WHEN SOMETHING GOES WRONG, RECAP

See the WHEN SOMETHING GOES WRONG section above: read the symptom, check the cause, then the file named there.

## IF YOU ONLY READ THIS PART

Two links, one active. Used by both bag pages so they always match.

## ADDED (Week 30 Day 4, big rounded buttons)

The two tabs were small underlined text links that were hard to notice. They are now two big rounded buttons in a two-column grid (`max-w-lg`), the same size and shape as the tabs on an individual shop page, in the marketplace colours:
- the open tab: filled orange with white text (`bg-brand-orange text-white`);
- the other tab: white with an orange outline and orange text (`bg-white text-orange-700`, light orange on hover).

Only the look changed. The links, the `active` prop and `aria-current` work exactly as before. The mock-up also showed counts ("Baskets (1)"); they are not included, because showing them needs the basket and orders data loaded in this component. That can be added later with the existing hooks.
