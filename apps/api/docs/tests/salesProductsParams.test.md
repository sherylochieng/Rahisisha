# **apps/api/tests/salesProductsParams.test.js**: checks the safe words of the Sales table

*(Week 31 Day 1)*

**RELATED FILES**
- [apps/api/tests/salesProductsParams.test.js](../../tests/salesProductsParams.test.js): the tests. [salesProductsParams.md](../src/services/salesProductsParams.md): the file under test.

## WHAT THIS IS / WHY
Seven fast unit tests (no database): the sort word reaches an `ORDER BY`, so every parsing rule is proved here.

| # | Test | Who is hurt if it fails |
|---|---|---|
| 1 | nothing typed: 7d, sort sales, page 1 | every owner opening the table |
| 2 | every period accepted (incl. all); unknown is an error | wrong tab, or a 500 instead of a 400 |
| 3 | known sort kept, made-up sort becomes sales | an injection hole (urgent) |
| 4 | search trimmed and cut to 60 | a huge pasted text slows the database |
| 5 | page must be a whole number 1 to 1000 | page 9999999 or "abc" breaks the query |
| 6 | category kept and cut to 80 | an overlong value reaching the database |
| 7 | page size 20 and default sort first | website and API disagree |

## HOW TO USE THIS WHEN A TEST FAILS
Tests 3 and 4 first (security). Then read [salesProductsParams.md](../src/services/salesProductsParams.md) at the rule named in the test.

## LINE BY LINE
Each test calls `parseSalesProductsQuery` with one example address and compares the result (`toEqual`, `toBe`). Test 2 loops over all five period words. Test 3 includes `name; drop table orders` and a repeated word (array).

## REUSE
Copy for any parser. Run: `node --experimental-vm-modules node_modules/jest-cli/bin/jest.js tests/salesProductsParams.test.js`.

## IF YOU ONLY READ THIS PART
Seven fast tests guard the door of the Sales table endpoint. 3 and 4 are urgent.
