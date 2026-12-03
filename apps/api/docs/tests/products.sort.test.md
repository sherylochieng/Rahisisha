**FILE: apps/api/tests/products.sort.test.js**

RELATED FILES
- [products.sort.test.js](../../tests/products.sort.test.js) the tests
- [products.controller.js](../../src/controllers/products.controller.js) `listProducts`, the code under test, guide [products.controller.md](../src/controllers/products.controller.md)
- [productFilters.js](../../src/services/productFilters.js) `SORT_SQL`, guide [productFilters.md](../src/services/productFilters.md)
- [productFilters.test.js](../../tests/productFilters.test.js) the pure sort rules

## WHAT THESE TESTS DO
They build a shop with four products made one after another, then check the list order and Load more against the real database. Run: `cd apps/api && npm test -- products.sort`. Expect 6 passed.

## HOW TO USE THIS WHEN A TEST FAILS
| Test read as a sentence | Who is hurt | Urgency | Fix first |
|---|---|---|---|
| with no sort word the newest product comes first | owner cannot find the product just added | high | `ORDER BY` of `newest` in `SORT_SQL` |
| sort=oldest lists the first product made first | Oldest first button shows the wrong order | medium | `ORDER BY` of `oldest` |
| sort=newest is the same as the default | the web switch and the default disagree | medium | `DEFAULT_SORT` |
| Load more walks newest first with nothing skipped or repeated | owner thinks a product vanished | high | cursor comparison direction in `newest` |
| Load more walks oldest first with nothing skipped or repeated | same, in oldest order | high | cursor comparison in `oldest` |
| an unknown sort word is refused (400) naming sort | a typo lists silently | low | `parseProductFilters` |

## LINE BY LINE
- `pause(15)` waits 15 ms between creations so each `created_at` differs.
- `keys(res)` returns names in returned order (not sorted), because order is what we test.
- `walk(sort)` asks for one product per page and follows `nextCursor`, collecting names; a loop cap of 10 stops an endless loop.

## WHEN SOMETHING GOES WRONG
- All tests fail with "column does not exist": the database was not built from SCHEMA.sql (run scripts/reset-db.sh).
- Order flips randomly: two products got the same `created_at`; raise the pause.

## IF YOU ONLY READ THIS PART
Newest first by default, oldest on request, and Load more continues exactly where the page stopped.
