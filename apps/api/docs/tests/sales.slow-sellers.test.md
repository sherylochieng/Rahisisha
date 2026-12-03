# sales.slow-sellers.test.js: tests for the "Selling slowly" list

**FILE:** `apps/api/tests/sales.slow-sellers.test.js`   **Added in:** Week 30 Day 5

**RELATED FILES**
- [sales.slow-sellers.test.js](../../tests/sales.slow-sellers.test.js) (the code)
- [salesStats.service.js](../../src/services/salesStats.service.js) (`readSlowSellers`, what is tested) and [sales.controller.js](../../src/controllers/sales.controller.js) (adds `slowSellers` to the answer)
- [salesKit.js](../../tests/helpers/salesKit.js) (the world with known orders), [stockKit.js](../../tests/helpers/stockKit.js) (`makeProduct`), [orderKit.js](../../tests/helpers/orderKit.js) (`asShop`)
- Siblings: [sales.happy-path.test.js](../../tests/sales.happy-path.test.js), [sales.cross-tenant.test.js](../../tests/isolation/sales.cross-tenant.test.js)

## WHAT THIS IS
5 tests against the real database. They prove the owner's "Selling slowly" list: the products that sold least in the period, products that sold nothing first, at most five.

## WHY IT EXISTS / WHY IMPORTANT
A wrong list sends Amina to restock or discount the wrong product, or hides one that is gathering dust.

## DANGER
Drafts, deleted products and the three starter `Sample:` products (sku `SAMPLE-1..3`) must never show. Unpaid and cancelled orders must not make a product look sold. Another shop's product names must never appear (see the isolation test 5).

## SYSTEM DESIGN
Test layer: `test -> supertest -> app -> /v1/sales -> controller -> readSlowSellers -> Postgres with RLS`.

## HOW TO USE
`cd apps/api && npm test -- sales.slow-sellers` (expect 5 passed). The world: Kitenge dress 3 sold, Handbag 2 (one yesterday), Socks 1 and Old shoes 40 days ago, plus two products nobody bought (Denim jacket, Leather belt), a draft and a deleted product.

## HOW TO USE THIS WHEN A TEST FAILS
Read the test name as a sentence, find its row, see who is affected, fix the urgent one first.

| Test says | Who is hurt if it fails | Urgency |
| --- | --- | --- |
| 1. least sold first, no-sales on top, at most five | Amina restocks the wrong product | high |
| 2. drafts and deleted products never listed | she is told to restock something she does not sell | high |
| 3. the period tab changes the counts | Today tab shows the week's numbers | medium |
| 4. unpaid and cancelled orders do not make a product look sold | a never-paid product hides as a seller | high |
| 5. a brand new shop (only the starter samples) gets an empty list and no not-selling count | a new owner is told her placeholder products are not selling | medium |

## WHEN SOMETHING GOES WRONG
- Test 1 shows Kitenge dress in the list: the `LIMIT 5` or the order (`sold ASC, name`) changed.
- Test 2 shows Draft top or Gone item: the `status = 'active'` or `deleted_at IS NULL` filter was lost.
- Test 3 fails: the window for the period (see `salesPeriods.js`).
- Test 4 fails: `COUNTED_STATUSES` let an unpaid or cancelled order in.
- Test 5 shows `Sample: ...` names: the `SAMPLE-` sku filter was lost in `readSlowSellers` or `readNotSelling`.

## REUSE IN FUTURE PROJECTS
Salon app: "services nobody booked this month". Copy the shape: build items, build orders, check the order by hand.

## IF YOU ONLY READ THIS PART
Five tests: right order, no drafts or deleted, right period, only paid counts, empty shop is fine.
