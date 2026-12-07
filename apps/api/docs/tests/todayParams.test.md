# **apps/api/tests/todayParams.test.js**: checks the safe words behind Today's filters

*(Week 31 Day 1)*

**RELATED FILES**
- [apps/api/tests/todayParams.test.js](../../tests/todayParams.test.js): the tests this guide explains.
- [todayParams.md](../src/services/todayParams.md): the file under test ([code](../../src/services/todayParams.js)).
- [today.happy-path.test.md](today.happy-path.test.md): proves the same words work against the real database.

## WHAT THIS IS
Pure unit tests (no database, no login). They run in milliseconds and prove every parsing rule.

## WHY IT EXISTS
A mistake here is either a security hole (a sort word reaching SQL) or a broken page (an old bookmark crashing). These tests catch both before the database is even involved.

## EACH TEST IN PLAIN WORDS
| # | Test | Who is hurt if it fails |
|---|---|---|
| 1 | nothing typed means all, no search, page 1 | every owner opening /today |
| 2 | unknown filter becomes all | an old bookmark would show an error |
| 3 | on all, sort/pill/category/page are ignored | the All tile would try to page |
| 4 | each kind has its default sort; a valid sort is kept | owners would not see the most urgent job first |
| 5 | a foreign or made-up sort falls back | a hole where text could reach ORDER BY |
| 6 | a valid pill is kept; unknown or foreign means all | wrong rows under a pill |
| 7 | category kept for orders, stock, costs; never chats | chats would be filtered by something they do not have |
| 8 | search trimmed and cut to 60 | a huge pasted text slowing the database |
| 9 | page must be a whole number 1 or more | page 9999999 or "abc" breaking the query |
| 10 | every kind has sorts and pills starting with all | a new kind added without a default |
| 11 | `%`, `_` and `\` are plain letters | "50%" matching every row |

## HOW TO USE THIS WHEN A TEST FAILS
Read the name as a sentence ("a sort word from another kind falls back"). Find its row. Tests 5 and 11 are security-related: fix them first. Tests 1 to 4 are page-breaking: fix next. Then open `todayParams.js` at the rule named in [todayParams.md](../src/services/todayParams.md).

## LINE BY LINE
Each `test(...)` calls `parseTodayQuery` (or `likePattern`) with one example address and uses `expect(...).toEqual(...)` on the whole options object, so an accidental extra or missing field also fails. `describe` groups the parser and the pattern helper. Test 10 loops over `KINDS` so a future kind is checked automatically.

## REUSE
Copy for any parser: one test per rule, one example each. Run: `node --experimental-vm-modules node_modules/jest-cli/bin/jest.js tests/todayParams.test.js`.

## IF YOU ONLY READ THIS PART
11 fast tests guard the door of the Today API. Failing 5 or 11 is urgent.

---

## UPDATE (Week 31 Day 1, All tile)
*Added or adjusted, nothing removed.* Tests 1 and 3 now expect `sort: 'kind'` on All, and test 3 shows that All keeps `newest` but drops `name` and the pill `old`. New test 12 proves All keeps `kind/newest/oldest` and `today/overdue/big`, and a made-up word falls back. If 12 fails, a typed word could reach the All query: fix first.
