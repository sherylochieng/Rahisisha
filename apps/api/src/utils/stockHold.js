// =============================================================================
// FILE: apps/api/src/utils/stockHold.js   (Week 30 Day 3, Batch 2: safe stock at payment)
// =============================================================================
//
// RELATED FILES
//   explained in : apps/api/docs/src/utils/stockHold.md
//   used by      : apps/api/src/services/stockReservation.service.js (every hold uses it)
//   tested by    : apps/api/tests/stockHold.test.js
//   decision     : capstone/adr/ADR-0004-safe-stock-at-payment.md
//
// WHY THIS FILE EXISTS
//   How long we keep an item aside for a shopper who is paying is ONE number. It lives
//   here and nowhere else, so changing it from 5 minutes to 3 is a one-line change (or
//   one setting on Render) that applies to every part of the app at once.
//
// WHY IMPORTANT
//   The hold time is a business rule with two ways to be wrong. Too short: a shopper
//   who pays at minute 2 finds the hold gone and the last dress sold to someone else.
//   Too long: an abandoned basket locks the last dress and the shop loses a sale.
//
// DANGER (what breaks without it)
//   Without one shared source, the number would be typed into several files (the hold,
//   the pay step, the message to the shopper). They would drift apart, and the shopper
//   would be told "held for 5 minutes" while the code held for 10.
//
// WHAT IT SOLVES
//   holdMinutes() -> 5 by default. STOCK_HOLD_MINUTES=3 on Render changes it, clamped
//   between 1 and 30 so a typo ("0" or "9999") can never switch holds off or lock
//   stock for days.
//
// SYSTEM DESIGN
//   Layer: utils (pure, no database, no Express).
//     Render settings -> holdMinutes() -> stockReservation.service.js -> SQL interval
//   Takes: an env object (so tests can pass their own). Returns: a whole number.
//   Must never: read the database, or return a number outside 1..30.
//
// SYSTEM DESIGN PRINCIPLE
//   Single source of truth. Configuration with safe bounds ("clamp"). Pure function:
//   the same input always gives the same output, so it is tested with plain Node.
//
// RULES
//   1. Default 5 minutes (longer than the M-Pesa PIN prompt of about 1 to 2 minutes and
//      the callback delay, shorter than a basket someone walked away from).
//   2. Only whole numbers from 1 to 30 are accepted; anything else falls back to 5.
//   3. Read at call time, not at import time, so a changed setting is picked up after a
//      restart without code changes, and tests can set their own value.
//
// WHY IT IS USED
//   stockReservation.service.js asks for the number every time it writes or extends a
//   hold. Without this file that service would hard-code 5.
//
// PRACTICAL EXAMPLE
//   holdMinutes({})                               -> 5
//   holdMinutes({ STOCK_HOLD_MINUTES: '3' })      -> 3
//   holdMinutes({ STOCK_HOLD_MINUTES: '9999' })   -> 5 (outside 1..30, so the default)
//
// DECISIONS
//   - Rejected: a database setting per shop. Too much for now; one number for the whole
//     platform keeps the shopper's message honest and simple.
//   - Out-of-range falls back to the default instead of clamping to the nearest edge: a
//     mistyped "9999" more likely means "I made a mistake" than "30 minutes".
//
// WHERE USED
//   apps/api/src/services/stockReservation.service.js
//
// TRADEOFFS
//   + One line to change. - Same time for every shop (fine for a small-shop platform).
//
// HOW TO USE
//   import { holdMinutes } from '../utils/stockHold.js';
//   const minutes = holdMinutes();   // 5
//   // in SQL: NOW() + make_interval(mins => $1)
//   To change: set STOCK_HOLD_MINUTES=3 on Render and restart the API.
//
// REUSE IN FUTURE PROJECTS
//   (a) A ticketing app: "hold a seat for 7 minutes while the card is processed".
//   (b) A salon booking app: "hold this appointment slot for 5 minutes".
//   Copy this file, rename STOCK_HOLD_MINUTES to your own setting, keep DEFAULT/MIN/MAX.
//   Specific to Rahisisha: the 5-minute default chosen for M-Pesa. General: everything else.
//   First test to run: tests/stockHold.test.js.
//
// WHEN SOMETHING GOES WRONG
//   - Symptom: shoppers say "your hold ran out" too fast. Cause: STOCK_HOLD_MINUTES is
//     set too low on Render. Look at: Render > Environment. Fix: raise it, restart.
//   - Symptom: setting seems ignored. Cause: value outside 1..30 or not a whole number
//     (falls back to 5). Fix: use a whole number from 1 to 30.
// =============================================================================

// EXPLAINED PIECE BY PIECE
//   DEFAULT_HOLD_MINUTES / MIN / MAX = the three numbers that define the rule.
//   holdMinutes(env)                 = read the setting, check it, or use the default.

// The agreed default. Real life: "we keep the dress behind the counter for 5 minutes".
export const DEFAULT_HOLD_MINUTES = 5;

// The safe range. 1 = at least a minute (a hold of 0 would be no hold at all).
// 30 = at most half an hour (longer would let an abandoned basket lock stock).
export const MIN_HOLD_MINUTES = 1;
export const MAX_HOLD_MINUTES = 30;

// holdMinutes(env)
//   env: where to read the setting from. Defaults to the real process settings. Tests
//        pass their own small object so they never depend on the machine.
// Returns a whole number of minutes. Never throws.
export function holdMinutes(env = process.env) {
  // Settings arrive as TEXT ("3"). Number() turns it into a number; an empty or
  // missing value becomes NaN or 0 and fails the checks below.
  const wanted = Number(env.STOCK_HOLD_MINUTES);

  // Accept only a whole number inside the safe range. Everything else (missing,
  // "abc", 2.5, 0, 9999) means "use the default". Real life: the shopkeeper ignores a
  // note she cannot read and keeps doing what she always did.
  if (Number.isInteger(wanted) && wanted >= MIN_HOLD_MINUTES && wanted <= MAX_HOLD_MINUTES) {
    return wanted;
  }
  return DEFAULT_HOLD_MINUTES;
}
