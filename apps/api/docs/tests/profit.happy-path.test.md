# profit.happy-path.test.js: the profit route against a real database

**File:** `apps/api/tests/profit.happy-path.test.js`   **Guide:** `apps/api/docs/tests/profit.happy-path.test.md`   **Added:** Week 30 Day 7 (Batch C3)

**RELATED FILES**
- [profit.happy-path.test.js](../../tests/profit.happy-path.test.js): the tests
- [profit.service.md](../src/services/profit.service.md), [profit.controller.md](../src/controllers/profit.controller.md): the code under test
- [profit.shape.test.md](profit.shape.test.md): the arithmetic tests
- [profit.cross-tenant.test.md](isolation/profit.cross-tenant.test.md): two shops

## WHY THIS FILE EXISTS
It runs the real route against a real database with a small shop whose costs are known, so the SQL (statuses, dates, cost filters) is proven.

## THE WORLD IT BUILDS
Dress 3 sold (cost 900 each, profit 180,000 cents), Bag 1 (profit 40,000), Hat 3 sold with 2 costed (profit 30,000), Socks 1 with NO cost, an unpaid and a cancelled order with costs (must not count), and a costed sale 40 days ago (outside every period). Expected 7-day totals: profit 250,000, costed sales 630,000, margin 40%, missing cost 2 products and 2 units.

## DANGER
Needs the test database with migration 043. Without it every test fails with a 500.

## HOW TO USE THIS WHEN A TEST FAILS
| Test | Who is hurt | Fix first |
|---|---|---|
| 1 totals | wrong profit on the card | SQL sums or statuses |
| 2 ranking | wrong best earner | sort and grouping |
| 3 missing cost | no-cost sales counted as free profit | the `FILTER (WHERE cost_cents IS NOT NULL)` lines |
| 4 unpaid and cancelled | money that never arrived counted | the status list |
| 5 old sale | profit from last quarter in this month | the date window |
| 6 limit | list too long or totals changed | `limit` and `slice` |
| 7 default period | different from the Sales page | `parsePeriod` |
| 8 bad period or limit | crash instead of a clear 400 | controller checks |
| 9 empty shop | fake 0% for new owners | `marginPercent` null |
| 10 signed in | anyone could read profit | route mounting in `app.js` |

## MUTATION CHECKS DONE
Missing cost counted as 0 (5 failed), all statuses counted (4), no date window (5), margin 0 instead of null (4). All caught, then restored.

## IF YOU ONLY READ THIS PART
Test 3 and test 4 are the most important: unknown cost is not free, and unpaid money is not profit.
