# publicRateLimit.js: a brake for public pages that have no login

**FILE:** `apps/api/src/middleware/publicRateLimit.js`   **Added in:** Week 30 Day 3, marketplace data API (step 3)
**RELATED FILES:** [publicRateLimit.md](publicRateLimit.md) its own guide · [app.js](../../../src/app.js) mounts it · [marketplace.routes.js](../../../src/routes/marketplace.routes.js) router behind it · [publicRateLimit.test.js](../../../tests/publicRateLimit.test.js) tests it

## 1. WHY THIS FILE EXISTS
Logged-in routes can be limited per user. The marketplace has no login, so anyone (or any script) can call it. This middleware limits each internet address to 120 requests a minute and answers 429 with Retry-After when exceeded.

## 2. WHY IMPORTANT
It keeps one noisy visitor from slowing the marketplace for everyone, at no cost to normal buyers.

## 3. DANGER
1. If removed, a script could flood the database with marketplace queries and slow every shop.
2. If the limit is too low, real buyers behind one shared address (a cyber cafe, mobile carrier NAT) get blocked; 120/minute is generous.
3. The notepad lives in memory: restarting the API resets it, and several API copies would each keep their own count. Fine as a brake, not as a billing meter.

## 4. WHAT IT SOLVES
Real life: the turnstile at a market gate that lets 120 people a minute through from the same bus.

## 5. SYSTEM DESIGN
Layer: middleware.
Buyer phone -> web page (later step) -> GET /v1/marketplace/products
  -> [[ publicRateLimit ]] (brake) -> marketplace.routes -> marketplace.controller (checks input, sets cache)
  -> marketplace.service (the SQL) -> marketplaceSession (opens the read-only window)
  -> Postgres policies "marketplace_read" (migration 038) -> only listed rows come back
In: req.ip. Out: next() or 429. Must never: block by login, or grow without bound (old windows are cleaned when the map passes 10,000).
Scale: one Map entry per active address. For many API copies use Redis later.

## 6. SYSTEM DESIGN PRINCIPLE
Fixed-window counter, bounded memory, injectable clock (now) for tests, fail open to next().

## 7. RULES
- 120 requests per address per 60 seconds by default.
- Over the limit: 429, Retry-After in seconds, standard error shape.
- Clean old entries when the map is large.

## 8. WHY IT IS USED
Mounted in app.js in front of the marketplace router.

## 9. PRACTICAL EXAMPLE
121st request in a minute from one address -> 429 {error:{code:'rate_limited'}} with Retry-After: 37.

## 10. DECISIONS
- In memory instead of Redis: no new service; accepted limitation noted above.
- Fixed window instead of sliding: simplest and enough for a brake.

## 11. WHERE USED
Used by app.js. Tested by publicRateLimit.test.js (5 tests).

## 12. TRADEOFFS
Gain: simple protection. Cost: not shared across servers. Change when: you run several API instances or are attacked; then use a shared store.

## 13. HOW TO USE
app.use('/v1/public-thing', createPublicRateLimit({ max: 60 }), router);

## 14. REUSE IN FUTURE PROJECTS
Example 1, school fees app: limit a public "check my fee balance" page. Example 2, farm market: limit the public produce search.
Rahisisha-specific: the error shape. General: the counter.
Checklist: copy file and test; set app.set('trust proxy', ...) if behind a proxy so req.ip is the real visitor.

## 15. WHEN SOMETHING GOES WRONG
Symptom: all visitors blocked together. Cause: req.ip is the proxy address; configure trust proxy.
Symptom: 429 for one user at an office. Cause: shared address; raise max.

## 16. LINE BY LINE
See the comments above each piece.

```js
export function createPublicRateLimit({ max = 120, windowMs = 60_000, now = Date.now } = {}) {
  const seen = new Map();
```
In plain words: createPublicRateLimit({ max, windowMs, now }): a simple brake for PUBLIC pages. max       how many requests one address may make per window (default 120) windowMs  the window length (default one minute) now       the clock (tests pass their own, so they need not wait a real minute) Returns an Express middleware: over the limit -> 429 with Retry-After. Real life: the turnstile at a market gate that lets 120 people per minute through from the same bus. address -> { start: when this window began, count: how many requests so far } It lives in this server's memory and is wiped on restart; that is fine for a brake.

```js
  return function publicRateLimit(req, res, next) {
    const at = now();
```
In plain words: The middleware itself: Express calls it for every request, before the route.

```js
    if (seen.size > 10_000) {
      for (const [ip, entry] of seen) {
        if (at - entry.start >= windowMs) seen.delete(ip);
      }
    }
```
In plain words: Keep the notepad small: when it grows, throw away windows that are over.

```js
    const ip = req.ip || 'unknown';
    let entry = seen.get(ip);
    if (!entry || at - entry.start >= windowMs) {
      entry = { start: at, count: 0 };
      seen.set(ip, entry);
    }
    entry.count += 1;
```
In plain words: New visitor, or their last window is over: start a fresh one.

```js
    if (entry.count > max) {
      const retry = Math.max(1, Math.ceil((entry.start + windowMs - at) / 1000));
      res.set('Retry-After', String(retry));
      return res.status(429).json({
        data: null,
        error: { code: 'rate_limited', message: 'Too many requests. Please wait a moment and try again.' },
      });
    }
    return next();
  };
}
```
In plain words: Over the limit: tell the visitor how many seconds to wait (Retry-After) and answer 429 in the standard error shape. Otherwise carry on to the next step. Real life: the turnstile says 'wait 37 seconds' instead of just staying shut.

## 17. IF YOU ONLY READ THIS PART
Counter per address, 429 when over, memory only.
