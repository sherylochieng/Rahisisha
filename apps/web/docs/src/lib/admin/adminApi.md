# apps/web/src/lib/admin/adminApi.js

**Week 30 Day 3, Batch 2 (admin web), part 1.** The one place the admin pages talk to the API.

## WHY THIS FILE EXISTS
Sign in, sign out and "who am I" for the platform admin. Later parts add the shop list and the suspend / verify buttons here.

## WHY IMPORTANT
The admin cookie lives only on the API's own address (`api.rahisishabiashara.com`). The website's server cannot read it. So admin pages must call the API **from the browser**, which attaches the cookie by itself. This file does that.

## DANGER
- Never make an admin call from a server component or `serverApi.js`: the server has no admin cookie.
- Never keep the admin token in `localStorage` or a variable. It stays in an httpOnly cookie, out of reach of page scripts.
- Never show raw server errors.

## WHAT IT SOLVES
One safe, friendly way to call the admin API. Callers can tell "signed out" (401) from "server down" (0 or 5xx).

## SYSTEM DESIGN PRINCIPLE
Separation of concerns: owner calls live in `api.js`, admin calls live here. Same-site cookies: the web and the API share `rahisishabiashara.com`, so the strict cookie may travel.

## RULES
1. `credentials: 'include'` on every call.
2. Read answers as `{ data, error }`.
3. `err.status = 0` means we never got an answer.

## PRACTICAL EXAMPLE (Kenya)
Like a SACCO manager's keys: the manager's key opens only the manager's office (the API). The branch teller's key (the owner cookie) is a different key and a different door.

## DECISIONS
The careful HOW of calling lives in `apiClient.js` (shared with `api.js`), so this file is only the list of admin endpoints. Nothing is repeated.

## WHERE USED
`AdminLoginForm.js`, `AdminShell.js`, and the shop pages next.

## TRADEOFFS
Pages using it must be client components. Fine for an admin panel.

## HOW TO USE
```js
import { adminApi } from '../../lib/admin/adminApi';
try { const res = await adminApi.me(); } catch (err) { if (err.status === 401) { /* sign-in page */ } }
```

## LINE BY LINE
- `import { request } from './apiClient'`: the shared careful caller (cookie attached, friendly errors).
- `adminApi.login`: POST `/admin/auth/login` with phone and password.
- `adminApi.logout`: POST `/admin/auth/logout`. The API clears the cookie.
- `adminApi.me`: GET `/admin/auth/me`. 200 with the admin's name, or 401 when signed out.

---

## Addition (Week 30 Day 3, Batch 2, part 2): listShops

`adminApi.listShops({ status, verified, q, cursor, limit })` calls `GET /admin/shops`.

- Every filter is optional. Empty ones are left out of the address, so it stays short.
- `cursor` is the `nextCursor` from the previous page (for "Load more").
- Answer shape: `{ data: [shops], nextCursor, error }`.
- `URLSearchParams` builds and safely encodes the query (a search for `Mama & Sons` will not break the address).
- Used by `ShopsBrowser.js`.
- Nothing else in this file changed.

---

## Addition (Week 30 Day 3, Batch 2, part 3a): getShop

`adminApi.getShop(id)` calls `GET /admin/shops/:id`.

- Answer: the shop (with the owner's name and phone) plus its latest 20 receipts, newest first.
- `encodeURIComponent(id)` keeps the id safe inside the address.
- A missing shop answers 404 with code `shop_not_found`; the screen shows "Shop not found".
- Used by `ShopDetail.js`. Nothing else in this file changed.

---

## Addition (Week 30 Day 3, Batch 2, part 3b): the four shop actions

`suspendShop`, `reinstateShop`, `verifyShop` and `unverifyShop` each take `(id, reason)` and call `POST /admin/shops/:id/<action>` with `{ reason }`.

- One small helper, `shopAction`, builds all four, so a fifth action is one more line.
- The API needs a reason of 5 to 500 characters and stores it in the receipt. For suspend, the owner also sees it.
- Errors carry `.code`: `already_suspended`, `not_suspended`, `already_verified`, `not_verified`, `shop_deleted`, `shop_not_found` or `validation`.
- Used by `ShopActions.js`. Nothing existing in this file changed.

---

## Addition (Week 30 Day 3, Batch 3a): getStats

`adminApi.getStats()` calls `GET /admin/stats`.

- Answer: `{ data: { shops: { total, active, suspended, verified, newThisWeek } }, error }`. Numbers only, no personal data.
- Used by `OverviewStats.js`. Nothing else in this file changed.


---

## ADDED IN BATCH 3b-2b: reading the outbox

Two read-only calls were added to `adminApi`:

**`listNotifications({ status, cursor, limit })`** Builds `?status=...&cursor=...&limit=...` from only those three words (empty ones are left out) and calls `GET /admin/notifications`. Because it picks only these words, the page's `refresh` counter (which is part of the list filters) never reaches the server.

**`getNotificationSummary()`** Calls `GET /admin/notifications/summary` and returns `{ queued, sent, failed }`.

---

## UPDATE (Week 31 Day 5): listShops can pass the source filter

RELATED FILES
- [apps/web/src/lib/signupSource.js](../../../../src/lib/signupSource.js): all the rules and labels
- [apps/web/src/components/admin/SourceChip.js](../../../../src/components/admin/SourceChip.js): the one pill
- [apps/web/tests/signupSourceWiring.test.mjs](../../../../tests/signupSourceWiring.test.mjs): checks the wiring

---

WHY THIS CHANGED

The poster join QR now opens the seller page with a source word (/sell?ref=poster). To measure the posters, the platform admin must see where each shop joined from. Nothing existing was removed or reworded except the lines listed below.

---

WHAT CHANGED

adminApi.listShops accepts source and adds ?source= to the address only when it has a value.

---

LINES ADDED (all with a Week 31 Day 5 comment above them)

- source in the options
- one params.set line

---

LINES REMOVED OR CHANGED, AND WHY

- the signature line listShops({ status, verified, q, cursor, limit } = {}) was rewritten to add source.

---

SAFETY

Only a short word is sent, and the API cleans it again.

---

TESTS

tests/signupSourceWiring.test.mjs test 3.

---

WHEN SOMETHING GOES WRONG

Symptom: the filter button changes nothing. Cause: source is not passed on.

## UPDATE (Week 31 Day 5, plans)
`shopAction(id, action, reason, extra = {})` now sends `{ reason, ...extra }`, so the same helper builds every power and change-plan only adds one more blank (the plan word). New method `changeShopPlan(id, plan, reason)` posts to `/admin/shops/:id/plan`. The four older methods send no extra, so their calls are unchanged.
