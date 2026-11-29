# products.listing.cross-tenant.test.js: shop B cannot reach shop A's products, filters or counts

**FILE:** `apps/api/tests/isolation/products.listing.cross-tenant.test.js`   **Added in:** Week 30 Day 3, Products page, step 1
**RELATED FILES:** Code [products.listing.cross-tenant.test.js](../../../tests/isolation/products.listing.cross-tenant.test.js) · tests [products.controller.js](../../../src/controllers/products.controller.js) ([guide](../../src/controllers/products.controller.md)), [productCounts.service.js](../../../src/services/productCounts.service.js) ([guide](../../src/services/productCounts.service.md)), [productFilters.js](../../../src/services/productFilters.js) ([guide](../../src/services/productFilters.md)) · siblings [products.listing.test.js](../../../tests/products.listing.test.js) ([guide](../products.listing.test.md)), [products.cross-tenant.test.js](../../../tests/isolation/products.cross-tenant.test.js) · helper [categoryKit.js](../../../tests/helpers/categoryKit.js)

## 1. WHY THIS FILE EXISTS
The new filters, the search and the counts endpoint are new doors to the products table. Each one is tried from the wrong shop.

## 2. WHY IMPORTANT
A search that returned another shop's product, or a count that included it, would leak what a competitor sells and how much stock they hold.

## 3. DANGER
If the list or counts ever ran with `pool.query` instead of `req.db`, shop B would see everyone's data. These tests fail loudly if that happens.

## 4. WHAT IT SOLVES
Proves: B's search and filters never return A's product; B's counts do not move when A adds products; B cannot change A's marketplace switch; A's product is unchanged.

## 5. SYSTEM DESIGN
Layer: isolation test (HTTP -> controller -> row level security). Two logins (two shops) on one database. Must never share a cookie between the shops.

## 6. SYSTEM DESIGN PRINCIPLE
Defence in depth: the database is the lock; the tests prove it holds for every new door.

## 7. RULES
Always two real shops; B tries with A's real ids and words.

## 8. WHY IT IS USED / WHERE USED
`cd apps/api && npm run test:isolation` and the pre-push check.

## 9. PRACTICAL EXAMPLE
A sells "Kitenge dress" with 1 left. B searches "Kitenge" and gets nothing; B's "Low stock" pill does not change.

## 10. DECISIONS
B's counts are compared before and after A adds products (not against a fixed number), because a new shop starts with sample products.

## 11. TRADEOFFS
+ Proves the real lock. - Leaves two test shops behind.

## 12. HOW TO USE
`cd apps/api && npm test -- isolation/products.listing` -> expect 5 passed.

## 13. REUSE IN FUTURE PROJECTS
Any multi-shop app: for every new list, search or counts endpoint, copy this file and try A's id and A's words from B. (a) Salon app: B searching A's clients. (b) School app: B counting A's students.

## 14. HOW TO USE THIS WHEN A TEST FAILS
| # | Test says | Meaning | Urgency |
|---|---|---|---|
| 1 | B's search finds nothing, A finds it | search leaks across shops | CRITICAL: look for `pool.query` in the list |
| 2 | B's filters never include A's product | filters leak | CRITICAL |
| 3 | B's counts do not move when A adds | counts leak | CRITICAL: `productCounts.service.js` must use `req.db` |
| 4 | B cannot change A's switch (404) | write leak | CRITICAL: `updateProduct` must use `req.db` |
| 5 | A's product unchanged | the refused write still changed data | CRITICAL |

## 15. LINE BY LINE
```js
a = await signupTestShop('IsoListA'); b = await signupTestShop('IsoListB');
```
Two separate shops, each with its own login cookie.
```js
const asB = await request(app).get(`/v1/products?q=${q}`).set('Cookie', b.cookie);
expect(asB.body.data).toHaveLength(0);
```
B searches for A's name and A's code; B must get an empty list (not an error) because row level security hides the rows.
```js
const before = await summary(b.cookie); ...A adds a product... const after = await summary(b.cookie);
expect(after).toEqual(before);
```
All seven of B's numbers must be identical after A adds a marketplace product.
```js
const res = await request(app).patch(`/v1/products/${aProductId}`).set('Cookie', b.cookie).send({ listInMarketplace: false });
expect(res.status).toBe(404);
```
B uses A's real product id; the answer must be "not found", exactly as if it did not exist.

## 16. WHEN SOMETHING GOES WRONG
Any failure here is a security problem: stop, find the query that skips `req.db`, fix it before anything else ships. A 200 in test 4 means PATCH is not tenant-scoped.

## 17. IF YOU ONLY READ THIS PART
Five tests prove another shop cannot see, count or change your products through the new filters, search, counts and marketplace switch. A failure is critical.
