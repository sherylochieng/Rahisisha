# **apps/api/tests/today.shape.test.js**: the pure rules of the Today answer

*(Week 31 Day 1, the "Needs you today" page, API part)*

**RELATED FILES**
- [today.shape.test.js](../../tests/today.shape.test.js): the tests. [today.service.md](../src/services/today.service.md): `shapeToday`, the function tested.
- [today.happy-path.test.md](today.happy-path.test.md): the same feature against a real database.

## WHAT THIS IS
11 instant tests with made-up rows, no database. Run: `cd apps/api && node --experimental-vm-modules node_modules/jest-cli/bin/jest.js tests/today.shape.test.js`.

## WHY IT EXISTS, WHY IMPORTANT, DANGER
`shapeToday` is pure, so every rule about counts, order, caps and privacy is checked in milliseconds. A wrong count or a leaked phone number is seen by every owner on every visit. The rows are made up; the real SQL is tested in the happy-path file.

## HOW TO USE THIS WHEN A TEST FAILS
| # | Test says | Who is hurt | Urgency | Fix first |
|---|---|---|---|---|
| 1 | empty input gives zeros | a new shop's page crashes | high | `total()` and the `?? []` defaults |
| 2 | `all` is the sum, counts are numbers | the All tile is wrong | medium | the `counts` block |
| 3 | the count is exact when fewer rows are sent | owners think 20 orders is all of them | high | `total()` reads the first row |
| 4 | items come in page order | rows jump around | low | the order of the spread |
| 5 | pack row fields | wrong money or item count | medium | the `pack` map |
| 6 | missing name becomes null | the page shows "undefined" | medium | `?? null` |
| 7 | long message is cut | huge answers on phones | medium | `.slice(0, MESSAGE_PREVIEW_CHARS)` |
| 8 | no phone numbers | privacy leak | highest | never copy `phone` |
| 9 | 0 left is out, else low | wrong tag | medium | `state` line |
| 10 | cost row has no id, units as number | broken link or sum | low | the `cost` map |
| 11 | the cap is 20 | answer size changes by accident | low | `LIMIT_PER_KIND` |

## WHEN SOMETHING GOES WRONG
Read the test name as a sentence, find its row above, fix the service (not the test) unless you changed a rule on purpose; then update the test and this guide.

## IF YOU ONLY READ THIS PART
11 checks that the shaping rules hold, with no phone numbers and exact counts.

---

## UPDATE (Week 31 Day 1)
*Added, nothing removed.* `shapeToday` now receives `{ counts:{pack,reply,low,cost}, pack, reply, low, cost }`, so tests 1 to 3 and the order test pass `raw.counts`. Behaviour proved is unchanged: `all` is the sum of the four counts and rows keep their page order. If one fails now, the input shape given to `shapeToday` changed.
