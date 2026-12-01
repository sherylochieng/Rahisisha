**FILE: apps/api/src/services/storefrontList.service.js**

## RELATED FILES

- [apps/api/src/services/storefrontList.service.js](../../../src/controllers/storefront.controller.js) the file itself
- [apps/api/src/controllers/storefront.controller.js](../../../src/controllers/storefront.controller.js) the only caller
- [apps/api/src/services/marketplaceFilters.js](../../../src/services/marketplaceFilters.js) SORT_WORDS and bookmarks reused
- [apps/api/tests/storefront.search.test.js](../../../tests/storefront.search.test.js) the tests

## WHY THIS FILE EXISTS

One page of a shop's active products with search (?q) and sort (?sort), for the shop page's marketplace-style search area.

## WHY IMPORTANT / DANGER

The ORDER BY text comes from the fixed ORDERS table, never from the request: building it from ?sort would allow SQL injection. db must be the shop-locked connection (req.db) or the search would cover every shop.

## SYSTEM DESIGN

Shopper phone -> route -> controller (checks ?q, ?sort, ?cursor) -> listShelf -> Postgres (RLS). Keyset bookmark, no OFFSET, at most 48 rows.

## HOW TO USE (worked example)

```
const { rows, nextCursor } = await listShelf(req.db, { likeQ: likePattern('dress'), category: null, sort: 'price_asc', limit: 24, cursor: null });
```

## REUSE IN FUTURE PROJECTS

Salon app: search one salon's services by price. Copy the file, change table and columns, keep the ORDERS idea. First test: "price paging neither repeats nor skips".

## LINE BY LINE

`ORDERS` maps each sort word to its fixed ORDER BY and "after the bookmark" condition. `listShelf` runs one query: $1/$2 are the bookmark value and id, $3 the limit plus one spare row, $4 the category word, $5 the search pattern. If a spare row came back there is another page, and the bookmark is built in the old shape for "newest" (so shared links keep working) or the sort-bound shape for price sorts.

## WHEN SOMETHING GOES WRONG

| Symptom | Cause |
|---|---|
| Page 2 repeats or skips after changing sort | the web page kept the old bookmark; it must drop it when the sort changes (the API answers 400 for a mismatch) |
| Searching 50% finds everything | likePattern was bypassed |

## IF YOU ONLY READ THIS PART

One query, fixed sort text, shop-locked connection, spare row for paging.
