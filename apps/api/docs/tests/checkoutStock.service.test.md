# checkoutStock.service.test.js: 8 tests for the stock rule (no database)

**FILE:** `apps/api/tests/checkoutStock.service.test.js`   **Added in:** Week 30 Day 3, Batch 4c-5a

## 1-3. WHY, IMPORTANT, DANGER
Locks the pure rules of `services/checkoutStock.service.js` in milliseconds. Test 4 protects the privacy rule (real stock number only when 3 or fewer).

## 4-10. WHAT, PRINCIPLE, RULES, EXAMPLE, DECISIONS, WHERE, TRADEOFFS
Numbers in, problems out; the one database call is faked with `jest.fn()`. Example: stock 10, shopper asks 11: reason `not_enough`, `left` is `null`, sentence "Kitenge dress: not enough in stock".

## 11. HOW TO RUN
`cd apps/api && npm test -- checkoutStock.service`   Expect: **8 passed**.

## 12. PIECE BY PIECE
1 sold out | 2 not enough (shows how many left when low) | 3 enough is allowed | 4 privacy | 5 not tracked always allowed | 6 only bad products reported in basket order | 7 the sentences | 8 the shell asks the database once.
