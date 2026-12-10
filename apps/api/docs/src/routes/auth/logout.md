# logout.js

**FILE: apps/api/src/routes/auth/logout.js** 

This guide is generated from the file's own header and the comment above every piece of code, so the two always agree. If you change the code, change its comments and re-read this guide.

## RELATED FILES

- [src/routes/auth/logout.js](../../../../src/routes/auth/logout.js) : the code itself.
- [apps/api/docs/src/routes/auth/logout.md](logout.md) : .. the guide for this file
- [apps/api/src/routes/auth/auth.js](../../../../src/routes/auth/auth.js) : .. mounts this router next to login, signup and me
- [apps/api/src/routes/auth/login.js](../../../../src/routes/auth/login.js) : .. sets the token cookie; this file removes it with the SAME settings
- [apps/api/tests/logout.happy-path.test.js](../../../../tests/logout.happy-path.test.js) : .. tests it
- [apps/web/src/hooks/useLogout.js](../../../../../web/src/hooks/useLogout.js) : .. the Log out button calls POST /v1/logout through it
- [apps/web/src/components/owner/LogoutButton.js](../../../../../web/src/components/owner/LogoutButton.js) : .. the button on the Settings page

## WHY THIS FILE EXISTS

Owners could sign in but never sign out: only the admin side had a logout. A shop owner on a shared or borrowed phone must be able to leave safely. This route removes the login cookie.

## WHY IMPORTANT

The login cookie (token) is httpOnly, so the website cannot delete it itself. Only the API can remove it. Without this route a Log out button would have nothing to call.

## DANGER

A cookie is only removed when the browser is told the SAME domain, path, secure and sameSite settings it was set with. If these drift from login.js, the browser keeps the cookie and the owner stays logged in while thinking they logged out. You would notice: after Log out, pressing back or opening /dashboard still works.

## WHAT IT SOLVES

Real life: Mama Achieng logs in on her niece's phone to check orders, taps Log out, and the next person who opens the site lands on the login page.

## SYSTEM DESIGN PRINCIPLE

Idempotency (logging out twice is fine). Least privilege (it reads and changes nothing but a cookie). Single source of truth for cookie settings: the options are written to match login.js.

## SYSTEM DESIGN

Architecture: Express route (thin, no database). Layer: route.
  Flow: Owner phone -> LogoutButton -> useLogout -> POST /v1/logout -> [this route] -> Set-Cookie token expired -> /login.
  In: nothing needed (the cookie travels by itself). Out: 200 { message: 'Logged out' }. Must never: touch the database, or need a valid login (an expired session must still be able to clear its cookie).
  Scaling: no database work, so 10,000 shops cost almost nothing. Two requests at once: harmless, clearing twice is the same as once.

## RULES

- Open route (no login needed) because it only clears a cookie.
  - Same httpOnly, secure, sameSite and domain as login.js; maxAge is left out.
  - Always answers 200 so a double click never shows an error.

## WHY IT IS USED

Called by the Log out button on Settings. Without it the only way out was to wait seven days for the cookie to expire.

## PRACTICAL EXAMPLE

curl -i -X POST https://api.rahisishabiashara.com/v1/logout  -> 200 and a Set-Cookie header that expires token.

## DECISIONS

A tiny route in the API rather than a Next.js route: the cookie belongs to the API's domain settings. Open rather than protected: an expired badge must still be removable.

## WHERE USED

routes/auth/auth.js mounts it under /v1. The Settings page button uses it.

## TRADEOFFS

The signed token itself stays valid until it expires (7 days) if somebody copied it earlier; fixing that needs a server-side block list, which is not worth it yet.

## HOW TO USE

POST /v1/logout with credentials. Then send the browser to /login. In the app call useLogout().logout().

## REUSE IN FUTURE PROJECTS

1. Salon booking app: copy the route, change nothing (the cookie is called token there too if you reuse login.js). 2. School fee tracker: same, so teachers and parents can leave a shared phone safely.
  Copy checklist: this file, its test, the one mount line in routes/auth/auth.js; env COOKIE_DOMAIN must match what login used. First test: logout.happy-path.test.js.

## WHEN SOMETHING GOES WRONG

Symptom: Log out seems to work but the owner is still logged in. Cause: cookie settings differ from login.js (often COOKIE_DOMAIN). Where: browser Application tab, Cookies, token. Fix: make the options match login.js.
  Symptom: 404 on /v1/logout. Cause: API not redeployed. Fix: deploy the API.

## EXPLAINED PIECE BY PIECE

The router answers POST /logout. It copies the cookie settings used at login, leaves out maxAge, tells the browser to clear the cookie called token, and answers 200.

## LINE BY LINE

Each block below is the real code. The plain-words explanation is the comment that sits above it in the file.

```js
import { Router } from 'express';
```

Plain words: this block is explained by the comments written inside it (see the code above).

```js
const router = Router();
```

Plain words: this block is explained by the comments written inside it (see the code above).

```js
router.post('/logout', (_req, res) => {
  res.clearCookie('token', {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'strict',
    domain: process.env.COOKIE_DOMAIN || undefined,
  });
  // Always 200: logging out twice, or with no cookie at all, is not an error.
  return res.status(200).json({ message: 'Logged out' });
});
```

POST /logout: open on purpose (an expired login must still be able to clear its cookie). It never touches the database. The settings below are the SAME as the ones login.js used to set the cookie. A browser only deletes a cookie when told the same domain, path, secure and sameSite. maxAge is left out because clearCookie sets its own past date. Real life: Mama Achieng taps Log out on a borrowed phone; this line is what makes the phone forget her.

```js
export default router;
```

Plain words: this block is explained by the comments written inside it (see the code above).

## WHEN SOMETHING GOES WRONG / WHEN A TEST FAILS

Symptom: Log out seems to work but the owner is still logged in. Cause: cookie settings differ from login.js (often COOKIE_DOMAIN). Where: browser Application tab, Cookies, token. Fix: make the options match login.js.
  Symptom: 404 on /v1/logout. Cause: API not redeployed. Fix: deploy the API.

## If you only read this part

- **Why This File Exists:**   Owners could sign in but never sign out: only the admin side had a logout. A shop owner on a shared or borrowed phone must be able to leave safely. This route removes the login cookie.
- **What It Solves:**   Real life: Mama Achieng logs in on her niece's phone to check orders, taps Log out, and the next person who opens the site lands on the login page.
- **How To Use:**   POST /v1/logout with credentials. Then send the browser to /login. In the app call useLogout().logout().
