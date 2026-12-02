# **ownerSignedOut.test.mjs**

**FILE:** `apps/web/tests/ownerSignedOut.test.mjs`

## RELATED FILES

- [apps/web/tests/ownerSignedOut.test.mjs](../../tests/ownerSignedOut.test.mjs) : the tests themselves
- [apps/web/src/lib/ownerSignedOut.js](../../src/lib/ownerSignedOut.js) : the file under test

## WHAT THIS FILE IS

- FILE: apps/web/tests/ownerSignedOut.test.mjs
- RELATED FILES: src/lib/ownerSignedOut.js (tested here); docs/tests/ownerSignedOut.test.md (guide)
- WHY THIS FILE EXISTS: pins the one rule that decides when the owner is sent to the login page.
- DANGER: treating a server error as "signed out" would log owners out whenever the API hiccups.
- HOW TO USE: cd apps/web && node --test tests/ownerSignedOut.test.mjs
- WHEN SOMETHING GOES WRONG: read the test name as a sentence and fix src/lib/ownerSignedOut.js.

## HOW TO RUN

```powershell
cd apps/web
node --test tests/ownerSignedOut.test.mjs
```

## EVERY TEST, AND WHO IT PROTECTS

| Test (read it as a sentence) | Real life: who is hurt if it fails |
|---|---|
| a 401 error means signed out | an expired login (401) sends Amina to the login page. |
| other errors are not signed out | a server hiccup or a lost connection must never log the owner out. |
| null, text and numbers are not signed out | a broken catch block must not crash on null. |

## How to use this when a test fails

1. Read the test name as a sentence: it says what must be true.
2. Find its row above: the right-hand cell says who is hurt (the owner, a paying customer, the list).
3. Open the file under test and find the rule the name mentions; the comment above that piece explains the rule.
4. Fix the CODE, not the test, unless the rule itself was deliberately changed (then change the test and the guide of the code file together).
5. Urgency: tests about wrong messages, wrong fee wording or the signed-out rule come first; wording of labels last.

## If you only read this part

Run `node --test tests/ownerSignedOut.test.mjs`. All green = the rules in the file under test still hold. Red = read the failing name, find its row, fix the code.

---

*Written by AI at Sheryl's request, Week 30 Day 4 (owner Orders screen).*
