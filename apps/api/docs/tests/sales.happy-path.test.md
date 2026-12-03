**FILE: apps/api/tests/sales.happy-path.test.js**

RELATED FILES: [sales.happy-path.test.js](../../tests/sales.happy-path.test.js); code [sales.controller.js](../../src/controllers/sales.controller.js), [salesStats.service.js](../../src/services/salesStats.service.js); world [salesKit.md](helpers/salesKit.md); two shops [sales.cross-tenant.test.md](isolation/sales.cross-tenant.test.md)

## WHAT THE TESTS DO
Eleven tests against the real database for `GET /v1/sales`, using the world in [salesKit.md](helpers/salesKit.md). Run: `npm test -- sales.happy-path`.

## HOW TO USE THIS WHEN A TEST FAILS
| Test read as a sentence | Who is hurt | Urgency | Fix first |
|---|---|---|---|
| today: only paid orders count | owner thinks she earned money she did not | highest | `COUNTED_STATUSES` |
| today: the average order is the total divided by the orders | wrong average on the page | medium | `averageCents` |
| today: the period before is yesterday | wrong "more than yesterday" | medium | the "period before" query |
| last 7 days: seven bars, zero-filled, right days | chart has gaps or wrong days | high | `generate_series` query, Nairobi date |
| no period means the last 7 days | the page opens on the wrong tab | medium | `parsePeriod` |
| last 30 days: thirty bars, old order stays out | old sales inflate the total | high | window dates |
| this month answers with at least today | the This month tab breaks | medium | `month` in `PERIOD_SQL` |
| a bad period is refused (400) naming period | typos silently change the numbers | medium | the controller check |
| best sellers are ranked, unpaid or old items out | wrong top products | high | best sellers query |
| a shop with no sales gets zeros | new shops see an error | high | divide by zero, empty lists |
| no login is refused (401) | money numbers are public | highest | mounting in `app.js` |

## WHEN SOMETHING GOES WRONG
Off by one order near midnight in Nairobi: re-run after midnight. Setup fails: `signup failed` means the test database is not running or not rebuilt from SCHEMA.sql.

## IF YOU ONLY READ THIS PART
Known world, known totals. If a total is wrong, add up the table in salesKit.md.
