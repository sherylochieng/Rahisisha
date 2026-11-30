**FILE: apps/web/src/app/(market)/layout.js**

## RELATED FILES

- [apps/web/docs/src/app/(market)/layout.md](layout.md) (its guide)
- [apps/web/src/components/market/MarketHeader.js](../../../../src/components/market/MarketHeader.js) 
- [apps/web/src/components/market/MarketBottomBar.js](../../../../src/components/market/MarketBottomBar.js) 
- [apps/web/src/components/shared/BackToTopButton.js](../../../../src/components/shared/BackToTopButton.js) (existing; gained a bottomClass prop)
- [apps/web/src/lib/marketplaceApi.js](../../../../src/lib/marketplaceApi.js) 

## WHY THIS FILE EXISTS

The shared frame of every marketplace page: sticky header, the page itself, the orange bottom bar and the Back to top button. The (market) folder name does not appear in the address: /, /explore and /shops all use it.

## WHY IMPORTANT

One frame means the header, bottom bar and icons are identical everywhere and change in one place.

## DANGER

Without it each page repeats the frame. Also the icon stylesheet is loaded here only, so owner pages and shop pages do not pay for it.

## WHAT IT SOLVES

Real life: you open /shops and the same header, bottom bar and Back to top button are there.

## SYSTEM DESIGN

Layer: layout (server). Request -> (market)/layout -> fetch categories -> header + page + bars. Must never: break when the API is down: no categories just means no chips. Scaling: pure rendering of one page of data, so 1 shop or 10,000 shops costs the same here.

## SYSTEM DESIGN PRINCIPLE

Route groups for separation of concerns: marketplace chrome apart from owner pages ((authed)) and shop pages (/shop/[slug]).

## RULES

pb-16 keeps the last content above the fixed bottom bar. Back to top sits above the bar (bottom-16).

## HOW TO USE

Put any new marketplace page inside the (market) folder. It gets the frame for free.

## REUSE IN FUTURE PROJECTS

Any public section of an app with its own chrome: a route group with a layout. Copy the folder shape, swap the header and bar.

## WHEN SOMETHING GOES WRONG

Symptom: icons show as empty squares. Cause: the Tabler package is not installed. Fix: npm install @tabler/icons-webfont@3.19.0 --save-exact in apps/web.

## LINE BY LINE (each piece of code, then its explanation)

```js
import '@tabler/icons-webfont/dist/tabler-icons.min.css';
```
Plain code: it follows from the explanation above it.

```js
import MarketHeader from '../../components/market/MarketHeader';
import MarketBottomBar from '../../components/market/MarketBottomBar';
import BackToTopButton from '../../components/shared/BackToTopButton';
import { fetchMarketplaceCategories } from '../../lib/marketplaceApi';
```
Plain code: it follows from the explanation above it.

```js
export default async function MarketLayout({ children }) {
  // Categories for the header chips. null (API down) becomes an empty list.
  const categories = (await fetchMarketplaceCategories()) || [];
```
Plain code: it follows from the explanation above it.

```js
  return (
    <div className="min-h-screen bg-white pb-16 text-brand-navy">
      <MarketHeader categories={categories} />
      {children}
      <MarketBottomBar />
      {/* Show after 300px; sit above the orange bar. */}
      <BackToTopButton after={300} bottomClass="bottom-16" />
    </div>
  );
}
```
Plain code: it follows from the explanation above it.

## WHEN SOMETHING GOES WRONG, RECAP

Symptom: icons show as empty squares. Cause: the Tabler package is not installed. Fix: npm install @tabler/icons-webfont@3.19.0 --save-exact in apps/web.

## IF YOU ONLY READ THIS PART

The shared frame of every marketplace page: sticky header, the page itself, the orange bottom bar and the Back to top button. The (market) folder name does not appear in the address: /, /explore and /shops all use it.

Put any new marketplace page inside the (market) folder. It gets the frame for free.
