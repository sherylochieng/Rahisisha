# storefrontProduct.cross-tenant.test.js: one shop can never see another's product page

**FILE:** `apps/api/tests/isolation/storefrontProduct.cross-tenant.test.js`   **Added in:** Week 30 Day 3, Feature 3b
**Tests:** 3. The isolation suite is now 12 suites / 169 tests.

## 1. WHY THIS FILE EXISTS
Tenant isolation is the rule the whole platform stands on. Every endpoint that reads a shop's data gets its own cross-tenant test.

## 2. WHY IMPORTANT
One missing lock and a private draft could be read from another shop's address by anyone who guessed an id.

## 3. DANGER (what breaks without it)
A change to the query or the guards could open a hole while all the normal tests stay green.

## 4. WHAT IT SOLVES
| # | What it proves |
|---|---|
| 1 | Shop A's product through shop B's address is a 404 (and the reverse) |
| 2 | Each shop still sees its own product |
| 3 | A draft stays hidden, on its own address and on the other shop's |

## 5. SYSTEM DESIGN PRINCIPLE
Defence in depth: the database lock (row security) must hold even if a query's WHERE were wrong. The test goes through the whole stack.

## 6. RULES
Runs with the other isolation tests before every push (`npm run test:isolation`, and the pre-push hook).

## 7. PRACTICAL EXAMPLE
Shop A sells "Same dress". Shop B asks `/v1/storefront/<B>/products/<A's id>` and gets 404.

## 8. DECISIONS
The same product name in both shops, so a mix-up could not hide behind a different name.

## 9. WHERE USED
`npm run test:isolation`, the pre-push hook, CI.

## 10. TRADEOFFS
+ Small and decisive.

## 11. HOW TO USE
`cd apps/api ; npm run test:isolation`


## 12. PIECE BY PIECE (read the code with real life beside it)

The test file has the same explanations as comments right above each piece of code. Here they are in one place to read away from the code.

### The tools and ready-made data

| Piece | What it is, in simple words |
|---|---|
| `let a;` | Two separate shops, A and B, created by the real signup. This is the multi-tenant test: one shop must never see or expose another's data. |
| `const make = async` | Helper: a given shop creates a product through the real API. |
| `const getPublic` | Helper: a shopper's request for 'this shop address + this product id'. |
| `beforeAll(` | Builds A's product, A's draft, and B's product with the SAME name 'Same dress'. Same name shows nothing leaks by name. |
| `afterAll(` | Closes the database pool. |

### The checks, one by one

| Check | Real life |
|---|---|
| 1. shop A | Shop A's product through shop B's address is a 404, and the reverse. A shopper cannot use one shop's link to read another's product. |
| 2. each shop still sees | Each shop's own product still works on its own address, so the lock does not block real shoppers. |
| 3. a draft stays hidden | A's draft is hidden on A's address and on B's. Hidden stays hidden everywhere. |

### How to use this when a test fails

Read the failing test name as a sentence, then find its row above. The "Real life" column tells you which shopper or shop owner would have been hurt, so you know how urgent it is.
