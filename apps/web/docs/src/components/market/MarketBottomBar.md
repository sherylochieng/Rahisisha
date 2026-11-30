**FILE: apps/web/src/components/market/MarketBottomBar.js**

## RELATED FILES

- [apps/web/docs/src/components/market/MarketBottomBar.md](MarketBottomBar.md) (its guide)
- [apps/web/src/app/(market)/layout.js](../../../../src/app/%28market%29/layout.js) (shows it on every marketplace page)
- [apps/web/src/app/sell/page.js](../../../../src/app/sell/page.js) (where Start selling leads)

## WHY THIS FILE EXISTS

The orange bar stuck to the bottom of the screen: "Open an account and start selling. No commission." with a navy Start selling button, as in your design.

## WHY IMPORTANT

It is the constant door for sellers while shoppers browse.

## DANGER

A fixed bar covers the last bit of the page. The layout adds bottom space so the footer content is never hidden behind it.

## WHAT IT SOLVES

Real life: a seller who arrived as a shopper can open an account from any marketplace page.

## SYSTEM DESIGN

Layer: component (static markup). layout -> <MarketBottomBar /> Must never: hold state. Scaling: pure rendering of one page of data, so 1 shop or 10,000 shops costs the same here.

## SYSTEM DESIGN PRINCIPLE

One shared chrome piece, not repeated per page (DRY).

## RULES

position fixed, z-index above the cards, below the header. The Back to top button sits above it.

## HOW TO USE

Render it once in the marketplace layout.

## REUSE IN FUTURE PROJECTS

Any site with a standing offer: change the text and the link.

## WHEN SOMETHING GOES WRONG

Symptom: content hidden behind the bar. Fix: keep pb-16 on the layout wrapper.

## LINE BY LINE (each piece of code, then its explanation)

```js
import Link from 'next/link';
```
Plain code: it follows from the explanation above it.

```js
export default function MarketBottomBar() {
  return (
    <div className="fixed inset-x-0 bottom-0 z-30 flex items-center justify-between gap-3 bg-brand-orange px-4 py-2.5">
      <span className="text-[13px] font-medium text-brand-navy">Open an account and start selling. No commission.</span>
      <Link href="/sell" className="whitespace-nowrap rounded-lg bg-brand-navy px-3.5 py-2 text-sm font-medium text-white">Start selling</Link>
    </div>
  );
}
```
Plain code: it follows from the explanation above it.

## WHEN SOMETHING GOES WRONG, RECAP

Symptom: content hidden behind the bar. Fix: keep pb-16 on the layout wrapper.

## IF YOU ONLY READ THIS PART

The orange bar stuck to the bottom of the screen: "Open an account and start selling. No commission." with a navy Start selling button, as in your design.

Render it once in the marketplace layout.
