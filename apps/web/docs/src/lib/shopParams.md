# shopParams.js

**FILE:** `apps/web/src/lib/shopParams.js` (Week 30 Day 3, Batch 4a-2 DRY pass)

## WHY THIS FILE EXISTS
The vocabulary of a public shop address: which aisle and where in the list. It holds the two rules: how to READ an aisle word safely (`parseCategory`) and how to WRITE the `?category=...&cursor=...` tail (`shopQuery`). Real life: the post office's rule for how an address is written.

## WHY IMPORTANT
The page that reads the address, the link builder and the API call all need the same rules. Before this file the tail was built in two places.

## DANGER
One place accepting an aisle word the other would reject, or links written differently from API calls.

## WHAT IT SOLVES
`parseCategory('shoes')` gives `'shoes'`; a bad word gives `null` (shown as All). `shopQuery({category:'shoes', cursor:'abc'})` gives `?category=shoes&cursor=abc`; empty gives `''`.

## SYSTEM DESIGN PRINCIPLE
DRY and separation of concerns: pure functions, no React, no network. Same slug rule as the API (lowercase words joined by dashes, up to 60).

## RULES
Never trust an aisle word from the address: parseCategory it. Never build `?category=` text by hand: use shopQuery.

## WHERE USED
`lib/shopHref.js`, `lib/publicApi.js`, `app/shop/[slug]/page.js`.

## TRADEOFFS
+ One place to change. - The slug rule also exists in the API and database (other programs, so it cannot be shared directly).

## HOW TO USE
`import { parseCategory, shopQuery } from '../lib/shopParams';`

## ADDED IN BATCH 4a-3 (Week 30 Day 3)

- `NO_CATEGORY = 'none'`: the reserved word the owner's Products page uses for "products with no category". It is slug-shaped, so `parseCategory` lets it through.
- `shopQuery` also accepts `limit` (how many rows the owner's Products page asks for). Nothing removed.

## ADDED IN PRODUCTS PAGE STEP 2a (Week 30 Day 3)
`shopQuery` now also accepts `show`, `marketplace`, `stock` and `q` (the new filters). Each is written to the address only when it has a value, after `cursor`, so every old address stays exactly the same. Real life: `shopQuery({ stock: 'low' })` gives `?stock=low`; a search like `blue dress` is encoded as `?q=blue%20dress`. Nothing removed.

## ADDED (shop profile)

`shopQuery` also writes `sort` and `tab` (only when given). New `parseSort` (newest, price_asc, price_desc; anything else is newest), `parseSearch` (trimmed words, or null for empty, array or over 60 letters) and `parseTab` (shop, about, contact; anything else is shop). Tested in [shopTabs.test.mjs](../../tests/shopTabs.test.md).

## ADDED (About and Contact page)

`parseTab('contact')` now returns `'about'`, so old `?tab=contact` links open the merged About and Contact page.
