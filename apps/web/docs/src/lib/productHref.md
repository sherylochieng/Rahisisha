# productHref.js: the address of one product's page

**FILE:** `apps/web/src/lib/productHref.js`   **Added in:** Week 30 Day 3, Feature 3b
**Tests:** `apps/web/tests/productHref.test.mjs` (4 tests)

## 1. WHY THIS FILE EXISTS
It builds `/shop/<shop>/p/<product id>`. The shop cards link to it and the product page uses it.

## 2. WHY IMPORTANT
If every screen writes its own "/shop/" + slug + "/p/" + id, one typo breaks the link on one screen only. One function, one truth (DRY).

## 3. DANGER
Never put an unchecked value straight into an address. `encodeURIComponent` keeps even a strange value from breaking out of the path.

## 4. WHAT IT SOLVES
`productHref('brio-hardware', '4f0c...')` returns `/shop/brio-hardware/p/4f0c...`.

## 5. SYSTEM DESIGN PRINCIPLE
A single source of truth for addresses, like `shopHref.js` for the shop page. A pure function with no imports.

## 6. RULES
1. The shape is always `/shop/<slug>/p/<id>`. If the folder `app/shop/[slug]/p/[id]` is ever renamed, change it HERE only.
2. Both variable parts are encoded.

## 7. PRACTICAL EXAMPLE
`<Link href={productHref(slug, p.id)}>...</Link>`

## 8. DECISIONS
It is its own tiny file (not inside `shopHref.js`) so a plain `node --test` can import it: `shopHref.js` imports without the `.js` ending, which plain Node cannot resolve.

## 9. WHERE USED
`app/shop/[slug]/page.js` (the cards).

## 10. TRADEOFFS
+ Tiny and safe. - One more small file.

## 11. HOW TO USE
`import { productHref } from '../lib/productHref';`

## PIECE BY PIECE
`encodeURIComponent` is putting the address in an envelope so odd characters cannot tear it open. The slash and the `p` are fixed; only the two variable parts are encoded.
