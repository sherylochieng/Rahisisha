**FILE: apps/api/tests/shopProfile.contacts.test.js**

## RELATED FILES

- [apps/api/tests/shopProfile.contacts.test.js](../../src/controllers/shopProfile.controller.js) the file itself
- [apps/api/src/controllers/shopProfile.controller.js](../../src/controllers/shopProfile.controller.js) the owner form checks

## WHY THIS FILE EXISTS

Proves the owner can save the new profile boxes and bad input is refused.

## WHY IMPORTANT / DANGER

Needs migration 039 applied to the test database.

## SYSTEM DESIGN

Owner login cookie + HTTP.

## HOW TO USE (worked example)

```
npm test -- tests/shopProfile.contacts.test.js
```

## REUSE IN FUTURE PROJECTS

Copy for any new profile boxes.

## LINE BY LINE

5 checks.

## WHEN SOMETHING GOES WRONG

**How to use this when a test fails:** read the name as a sentence, find its row, see who is hurt.

| Test | Who is hurt | Urgency |
|---|---|---|
| 1 new boxes stored, call number cleaned | owner loses data | high |
| 2 partial save keeps other boxes | owner's boxes wiped | high |
| 3 switch is a real true/false | "yes" accepted by mistake | medium |
| 4 bad number and too-long text refused | junk saved | medium |
| 5 empty text clears a box | empty strings stored | low |

## IF YOU ONLY READ THIS PART

Fix the named box in shopProfile.controller.js (rules) or shopProfile.service.js (saving).

## ADDED (at least one number)

Test 5 now also sends a WhatsApp number (so clearing the call number leaves the shop reachable). New tests 6 to 8: a save leaving both numbers empty is refused (400, `details.numbers`) and changes nothing; clearing one box keeps the other and clearing the last is refused; a save that does not mention the numbers is never blocked.
