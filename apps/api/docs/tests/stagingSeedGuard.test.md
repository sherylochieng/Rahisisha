**FILE: apps/api/tests/stagingSeedGuard.test.js**

## RELATED FILES

- [apps/api/tests/stagingSeedGuard.test.js](../../tests/stagingSeedGuard.test.js) (the code this guide explains)
- apps/api/docs/tests/stagingSeedGuard.test.md (its guide)
- [apps/api/scripts/stagingSeedGuard.js](../../scripts/stagingSeedGuard.js) (the rules these tests check)
- [apps/api/scripts/seed-daraja-staging.js](../../scripts/seed-daraja-staging.js) (the script that obeys the rules)

## WHY THIS FILE EXISTS

The staging seed writes payment keys to a hosted database. Its safety rules are the only thing standing between a typo and
a wrong write, so each rule has a test. They are pure, so no database or secret is needed.

## WHY IMPORTANT

If a rule silently stops working, a seed run could write to the wrong database or save a dead callback address.

## DANGER

Loosening a test hides exactly the mistakes the guard exists to catch.

## WHAT IT SOLVES

Each test is one promise, for example "an ngrok callback address is refused".

## SYSTEM DESIGN

Layer: unit test of a script helper. No database, no network, no environment reading. In: plain values. Out: assertions.

## SYSTEM DESIGN PRINCIPLE

Test the functional core with plain data; one behaviour per test.

## RULES

Every test has a REAL LIFE comment and a sentence-like name.

## DECISIONS

A helper builds a fully valid input so each test breaks exactly one thing.

## WHERE USED

`npm test` in apps/api and CI.

## TRADEOFFS

Does not run the script against a database (that would need a real staging database); the script is a thin shell over these rules.

## HOW TO USE (worked example)

```js
cd apps/api ; npm test   (this file alone: node --experimental-vm-modules node_modules/jest-cli/bin/jest.js tests/stagingSeedGuard.test.js)
```

## REUSE IN FUTURE PROJECTS

Any guarded seed or migration script: copy the "valid input, break one thing" helper. First test: "valid input has no problems".

## WHEN SOMETHING GOES WRONG

Read the failing test name as a sentence, see who is hurt in the guide, fix the guard rule rather than the test.

## LINE BY LINE

### The helper
`valid(over)` builds a fully correct input with a made-up Neon host and no real password. Each test changes one field.

### The 11 tests
| Test name | Who is hurt if it fails |
|---|---|
| valid input has no problems | the correct run is blocked and staging testing cannot start |
| a missing or wrong confirmation word is refused | a run from history or by accident writes to staging |
| a localhost database is refused | a laptop database mistaken for staging (or the reverse) |
| a host that only contains neon.tech in the middle is refused | a look-alike host is trusted |
| a missing or unreadable database address is refused | a crash or a silent pass instead of a clear stop |
| a shop outside the allow-list is refused, and so is an empty list | a real shop gets test keys |
| an ngrok or local callback address is refused | payments start but never confirm once the tunnel is gone |
| a trailing slash on the live address is forgiven | the correct address is blocked over a slash |
| every problem is reported together | you fix mistakes one at a time instead of all at once |
| no message ever contains the password or the user | a password lands in a screenshot or log |
| returns only the host name (hostOf) | the printed host line leaks a password |

### How to use this when a test fails
1. Read the test name as a sentence: that is the promise that broke.
2. Find its row: anything about the host, shop list, callback address or passwords is URGENT (it protects a real database).
3. Open `scripts/stagingSeedGuard.js`, find the question named in the test, fix the RULE not the test.
4. Run `node --experimental-vm-modules node_modules/jest-cli/bin/jest.js tests/stagingSeedGuard.test.js`, then the full `npm test`.

### Mutation proof
Four breakages were tried (`includes` instead of `endsWith`, callback check off, empty list allowed, confirmation check off); each made at least one test fail.

## WHEN SOMETHING GOES WRONG, RECAP

See "How to use this when a test fails" in the LINE BY LINE section above.

## IF YOU ONLY READ THIS PART

11 plain tests prove the guard stops a wrong confirmation, a wrong or look-alike host, a wrong shop, and a dead callback address, and never prints a password.

## Added (Week 30 Day 3): 7 tests for the staging password reset rules

| Test name | Who is hurt if it fails |
|---|---|
| valid input has no problems (reset) | the shop owner stays locked out |
| a missing, wrong or seed confirmation word is refused | a login is changed by accident or from history |
| a localhost or look-alike database is refused | the wrong database is changed |
| a shop outside the allow-list is refused | a real customer's login is changed |
| a password outside 8 to 72 characters is refused | the owner is locked out again by a password the login cannot use |
| every problem is reported together (reset) | you fix mistakes one at a time |
| no message ever contains the password | a password lands in a screenshot |

Total in this file is now 18 tests. Mutation proof: three breakages (no minimum length, no allow-list, host check always true) each made tests fail.