# checkout.stock.test.js: 8 tests of the stock guard through the real public door

**FILE:** `apps/api/tests/checkout.stock.test.js`   **Added in:** Week 30 Day 3, Batch 4c-5a

## 1-3. WHY, IMPORTANT, DANGER
Proves the guard works through `POST /v1/storefront/:slug/checkout` with a real database: a real owner makes products and sets stock through the real sizes API; a stranger without a login tries to buy. Test 4 proves a refusal leaves no order; test 5 proves old products without counted stock stay buyable.

## 4-10. WHAT, PRINCIPLE, RULES, EXAMPLE, DECISIONS, WHERE, TRADEOFFS
Each test signs up its own shop with a **short label**. (A long shop name is cut when its link is made and could end in a dash, which the shop lookup refuses. This was found and fixed while writing the tests.) Uses `signupTestShop` and `readShopSlug` from `tests/helpers/categoryKit.js`. `afterAll` calls `pool.end()` so Jest exits cleanly.

## 11. HOW TO RUN
`cd apps/api && npm test -- checkout.stock`   Expect: **8 passed**.
Mutation check done: with the guard switched off, 6 of the 8 fail (tests 3 and 5 are the "still allowed" cases, which correctly keep passing).

## 12. PIECE BY PIECE
1 sold out gives 409 and names the product | 2 asking 3 when 2 left gives "only 2 left" | 3 asking exactly what exists gives 201 | 4 refusal leaves zero orders | 5 uncounted product still buyable | 6 privacy: 10 in stock, asked 11: no "10" anywhere in the answer | 7 one bad item refuses the whole basket | 8 S=1 and M=1 add up to 2.


---
## ADDED (Week 30 Day 3, Batch 2: safe stock at payment)
**Test 8 was changed on purpose.** It used to say "sizes of one product add up". With safe stock each size is its own stock, so the test now proves "each size is its own stock" using the size ids from the public product endpoint. Nothing else changed. Related: [checkout.holds.test.js](checkout.holds.test.md).
