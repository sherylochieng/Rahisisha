# stockHold.js: how long we keep an item for a shopper (one setting, one place)

**FILE:** `apps/api/src/utils/stockHold.js`   **Added in:** Week 30 Day 3, Batch 2 (safe stock at payment)
**RELATED FILES:**
- Code: [stockHold.js](../../../src/utils/stockHold.js) · used by [stockReservation.service.js](../../../src/services/stockReservation.service.js) ([guide](../services/stockReservation.service.md))
- Test: [stockHold.test.js](../../tests/stockHold.test.md) (guide) · code [stockHold.test.js](../../../tests/stockHold.test.js)
- Decision: [ADR-0004](../../../../../capstone/adr/ADR-0004-safe-stock-at-payment.md)

## 1. WHY THIS FILE EXISTS
When a shopper presses Pay we keep their item aside for a few minutes while they type the M-Pesa PIN. "A few minutes" is a number. This file is the ONLY place that number lives.

## 2. WHY IMPORTANT
Change the number here and every part of the system (checkout, the pay step, the hold renewal) follows. Without one home, one file says 5 minutes and another says 10, and shoppers get confusing behaviour.

## 3. DANGER IF YOU OMIT IT
The number gets copied into several files. Later you change one and forget the others. Too short a hold: shoppers lose the item while still typing the PIN. Too long: one person who walks away blocks the last dress for everyone.

## 4. WHAT IT SOLVES
`holdMinutes(env)` answers "how many minutes is a hold?" It reads `STOCK_HOLD_MINUTES`, accepts 1 to 30, and falls back to 5 for anything missing, zero, negative, too big or junk text.

## 5. SYSTEM DESIGN PRINCIPLE
**Single source of truth (DRY)** and **a safe default**: a typing mistake in the settings must never turn the hold into 0 (no protection) or 99999 (a sale blocked all week). Pure function: it takes `env` as a parameter so tests need no real environment.

## 6. RULES
1. Default is 5 (`DEFAULT_HOLD_MINUTES`).
2. Allowed range 1 to 30 (`MIN_HOLD_MINUTES`, `MAX_HOLD_MINUTES`).
3. Out of range or not a whole number: use the default, never throw.
4. Nothing else in the code base may hard-code the hold time.

## 7. PRACTICAL EXAMPLE
```js
holdMinutes({});                              // 5
holdMinutes({ STOCK_HOLD_MINUTES: '10' });    // 10
holdMinutes({ STOCK_HOLD_MINUTES: '0' });     // 5  (0 would mean "no hold")
holdMinutes({ STOCK_HOLD_MINUTES: 'abc' });   // 5
```

## 8. DECISIONS
- 5 minutes chosen with you: long enough for a PIN, short enough that an abandoned basket frees the item quickly.
- Fall back instead of crashing: a wrong setting should not take checkout down.

## 9. WHERE USED
`stockReservation.service.js` (`placeHolds`, and the renewal in `ensureOrderHold`).

## 10. TRADEOFFS
+ One edit, whole system. + Cannot be mis-set into a harmful value.
- A real typo (`50`) silently becomes 5. Check the value in Render if holds feel wrong.

## 11. HOW TO USE (worked example)
To make holds 8 minutes on Render: Environment, add `STOCK_HOLD_MINUTES = 8`, save (it redeploys). New holds last 8 minutes. Old holds keep their own end time.

## 12. WHEN SOMETHING GOES WRONG / WHEN A TEST FAILS
| Symptom | Likely cause | Where to look | Fix |
|---|---|---|---|
| Test 1/2 fails | The default or the env name changed | `DEFAULT_HOLD_MINUTES` and the `env.STOCK_HOLD_MINUTES` line | Restore the name `STOCK_HOLD_MINUTES` and default 5 |
| Test 4/5/6 fails | The range check was loosened | The `Number.isInteger` and min/max line | Restore the check |
| Holds seem to last 5 minutes after you set 8 | Setting not saved on Render, or value outside 1 to 30 | Render, Environment | Re-save; use a number 1 to 30 |

## 13. REUSE IN FUTURE PROJECTS
Any "time to live" setting: ticket reservation (cinema seats held 10 minutes), a cart lock in a booking app, a password reset link lifetime. Copy the file, change the name and the range, keep the "fall back, never throw" rule.

## PIECE BY PIECE
| Part | Real-life picture |
|---|---|
| The three constants | The sign on the till: "we keep it for 5 minutes, never less than 1, never more than 30". |
| `holdMinutes(env)` | The shopkeeper reading the sign. If the sign is smudged she uses 5. |
