# **apps/api/tests/orderLineSql.test.js**: checks the shared SQL pieces

*(Week 31 Day 1)*

**RELATED FILES**
- [apps/api/tests/orderLineSql.test.js](../../tests/orderLineSql.test.js): the tests. [orderLineSql.md](../src/services/orderLineSql.md): the file under test.

## WHAT THIS IS / WHY
Five fast tests (no database) for `bag`, `categoryCondition`, `localDate` and `LINE_CATEGORY`, which Today and Sales share.

| # | Test | Who is hurt if it fails |
|---|---|---|
| 1 | bag hands out `$1, $2, $3` in order | the search word lands where the page size should |
| 2 | each bag starts again at `$1` | a second query fails to run |
| 3 | `categoryCondition`: none is plain, a slug is bound | wrong category filter, or an injection hole |
| 4 | `localDate` uses the Nairobi clock | a late sale counted on the wrong day |
| 5 | `LINE_CATEGORY` defines `lv`, `lp`, `lc` and the name fallback | phone sales lose their category |

## HOW TO USE THIS WHEN A TEST FAILS
Read the name as a sentence, find its row, see who is hurt. 1 to 3 are urgent (wrong values or injection). Then open [orderLineSql.md](../src/services/orderLineSql.md).

## LINE BY LINE
Each test calls the helper with a small example and checks the exact text or list returned (`toBe`, `toEqual`). Test 3 checks that a slug is never joined into the text: it appears only in `b.list`.

## REUSE
Copy for any SQL helper: one tiny example per rule. Run: `node --experimental-vm-modules node_modules/jest-cli/bin/jest.js tests/orderLineSql.test.js`.

## IF YOU ONLY READ THIS PART
Five tests guard the pieces Today and Sales share. Failing 1 to 3 is urgent.
