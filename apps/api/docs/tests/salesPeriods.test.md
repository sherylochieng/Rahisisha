**FILE: apps/api/tests/salesPeriods.test.js**

RELATED FILES: [salesPeriods.test.js](../../tests/salesPeriods.test.js), code [salesPeriods.js](../../src/services/salesPeriods.js), guide [salesPeriods.md](../src/services/salesPeriods.md)

## WHAT THE TESTS DO
Five pure tests, no database. Run: `npm test -- salesPeriods`.

## HOW TO USE THIS WHEN A TEST FAILS
| Test read as a sentence | Who is hurt | Urgency | Fix first |
|---|---|---|---|
| no word means the last 7 days | the Sales page opens with an error | high | `DEFAULT_PERIOD`, `parsePeriod` |
| every allowed word is accepted | a tab shows an error | high | `PERIODS` |
| an unknown or repeated word is refused (null) | a typo silently shows another period | medium | `parsePeriod` |
| every period has its SQL pieces, and nothing extra | one tab crashes | high | `PERIOD_SQL` keys |
| every period uses the Nairobi clock | sales land on the wrong day | high | the time zone string |

## IF YOU ONLY READ THIS PART
Five rules about the period words. Fix the item in the last column.

---

## UPDATE (Week 31 Day 1, Sales page)
*Added.* Test 6: All time lists exactly the counted statuses and starts from the first order. If it fails, All time would start on the wrong day or skip a status.
