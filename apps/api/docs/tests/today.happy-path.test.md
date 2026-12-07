# **apps/api/tests/today.happy-path.test.js**: the Today page against a real database

*(Week 31 Day 1, the "Needs you today" page, API part)*

**RELATED FILES**
- [today.happy-path.test.js](../../tests/today.happy-path.test.js): the tests. [today.service.md](../src/services/today.service.md): the SQL under test. [today.controller.md](../src/controllers/today.controller.md), [today.routes.md](../src/routes/today.routes.md).
- Shop builders: [orderKit.js](../../tests/helpers/orderKit.js) (`makeOrder`, `asShop`) and [categoryKit.js](../../tests/helpers/categoryKit.js) (`signupTestShop`).
- [today.shape.test.md](today.shape.test.md): the pure rules.

## WHAT THIS IS
10 tests that sign in a real test shop and call `GET /v1/today`. The shop has: 2 paid orders (Mary waited 2 days, John is new) plus packed, unpaid and cancelled orders that must NOT be listed; 3 chats (only Brian's last message is his); 5 products (2 low or out are listed; plenty, draft and no-sizes are not); and sales with and without a cost. Run: `cd apps/api && node --experimental-vm-modules node_modules/jest-cli/bin/jest.js tests/today.happy-path.test.js --runInBand` (needs the test database with migrations to 043).

## WHY IT EXISTS, WHY IMPORTANT
It proves the four SQL reads pick the right rows and agree with the numbers the Overview shows. A wrong row sends the owner to the wrong place.

## HOW TO USE THIS WHEN A TEST FAILS
| # | Test says | Who is hurt | Urgency | Fix first |
|---|---|---|---|---|
| 1 | pack: only paid, longest wait first | a parcel is forgotten | high | the `pack` query `WHERE`/`ORDER BY` |
| 2 | reply: only open chats with the customer last | an answered customer shows as waiting | high | the `LATERAL` join and `inbound` check |
| 3 | low: active, counted, 0 to 3 in total, emptiest first | wrong restock list | high | the `low` query |
| 4 | cost: real sales in 30 days without a cost | profit gaps are hidden or invented | medium | the `cost` query and `COUNTED_STATUSES` |
| 5 | counts agree with `/v1/dashboard` | Overview says 3, page lists 2 | high | whichever rule drifted |
| 6 | `all` is the sum (9) | the All tile is wrong | medium | `shapeToday` |
| 7 | no phone numbers | privacy leak | highest | the SELECT lists |
| 8 | an empty shop gets zeros | new shops crash | high | defaults |
| 9 | cap of 20 rows with an exact count | huge answers | medium | `LIMIT` and `COUNT(*) OVER ()` |
| 10 | no cookie gives 401 | anyone can read a shop | highest | the mount in `app.js` |

## WHEN SOMETHING GOES WRONG
Test 5 failing means an older rule changed (`readOrdersWaiting`, `readWaitingReplies`, `countStockAttention`): decide which is right, then make both agree. "signup failed: 503" means the test database is not running.

## IF YOU ONLY READ THIS PART
The page's four lists match the Overview's counts and stay inside the rules above.
