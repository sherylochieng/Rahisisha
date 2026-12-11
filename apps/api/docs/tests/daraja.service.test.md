# daraja.service.test.js — Proving the M-Pesa Service Uses the Right Shop's Keys

**File:** `apps/api/tests/daraja.service.test.js`
**Doc:** `apps/api/docs/tests/daraja.service.test.md`
**Added:** Week 29 Day 3
**Run:** `npm test -- tests/daraja.service`  
**Result:** 21 checks

---

## WHY THIS FILE EXISTS

Proves `daraja.service.js` uses only the locked shop's keys and till, never leaks secrets, and never guesses a payment status.

## WHY IMPORTANT

If this service mixes shops or leaks a key, money or secrets are at risk.

## DANGER

Uses a FAKE Safaricom (`global.fetch` replaced), two throw-away shops and a throw-away `KMS_KEY`. No real call is made.

## WHAT IT SOLVES

Evidence for Day 3 Tasks 1 to 3.

## SYSTEM DESIGN PRINCIPLE

Test behaviour you must never lose.

## RULES

1. Every test is self-contained.
2. Secrets are checked against everything printed.
3. The real `fetch` and `KMS_KEY` are put back at the end.

## PRACTICAL EXAMPLE

Check 1: locked to shop A, the push goes to A's address with A's key and till and the right amount.

## DECISIONS (and WHY)

Fake Safaricom instead of the real sandbox so tests are fast and need no internet.

## WHERE USED / FUTURE USES

`npm test` and CI.

## TRADEOFFS

+ Fast and safe.
- The fake is only as good as our reading of Daraja; the sandbox walk-through covers the real thing.

## HOW TO USE

`cd apps/api` then `npm test -- tests/daraja.service`.

## PIECE BY PIECE (simple words, real-life examples)

### Checks 1 to 2

Right shop's address, key and till; shop B never gets shop A's.

### Check 3

Nothing secret reaches `console.*`.

### Check 4

The stored keys are encrypted.

### Checks 5 to 6

Refusals and network failures give clear codes with no secret text.

### Checks 7 to 8

Whole shillings only; a bad phone sends nothing.

### Checks 9 to 11

No settings, no lock, or a key copied into another shop: refused.

### Checks 12 to 13

`normalizePhone` accepts usual Kenyan styles and refuses the rest.

### Checks 14 to 21

`queryStkStatus`: paid, not paid, per-shop, still processing is unconfirmed, odd answers are unconfirmed, network down never gives paid, strange ids refused before any call, nothing secret logged.

---

*Written by AI at Sheryl's request (declared in `AI_AUDIT_week_29_day3.md`). Last updated 16 November 2026.*


## UPDATED (Week 30 Day 3, payment screen): two more checks

| Test (read it as a sentence) | Who is hurt if it fails | What to look at |
|---|---|---|
| 22. outside production the override wins: calls go to the pretend Safaricom | You cannot test payments locally with the pretend Safaricom | `apiBase` in `daraja.service.js` |
| 23. in production the override is ignored: the real Safaricom address is used | A stray `DARAJA_API_BASE` on the live server would send real customers' payments to a fake: the worst case | the `NODE_ENV !== 'production'` part of `apiBase` |

Test 23 is urgent if it ever fails: do not deploy until it passes.

---

## UPDATE (Week 31 Day 5): check 15b

Check 15b sends ResultCode '4999' and 4999 (text and number) and expects daraja_query_unconfirmed. If it fails, queryStkStatus is calling "still under processing" a failure again, and customers will see "payment did not go through" while still typing their PIN. Fix: restore the 4999 block in queryStkStatus. Reconcile check 4b in reconcile.service.test.js proves the same thing end to end (the attempt stays pending and the order stays open).
