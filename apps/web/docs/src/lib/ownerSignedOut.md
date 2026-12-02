# **ownerSignedOut.js**

**FILE:** `apps/web/src/lib/ownerSignedOut.js`

## RELATED FILES

- [apps/web/src/lib/ownerSignedOut.js](../../../src/lib/ownerSignedOut.js) : the code itself
- [apps/web/tests/ownerSignedOut.test.mjs](../../../tests/ownerSignedOut.test.mjs) : tests the one rule below
- [apps/web/src/lib/api.js](../../../src/lib/api.js) : throws the errors this file reads (err.status is the HTTP status, 0 = no answer)
- [apps/web/src/hooks/useOwnerOrdersList.js](../../../src/hooks/useOwnerOrdersList.js) : sends the owner to /login when the list answer is 401
- [apps/web/src/hooks/useOrdersOverview.js](../../../src/hooks/useOrdersOverview.js) : same, for the overview numbers
- [apps/web/src/hooks/useOrderDetail.js](../../../src/hooks/useOrderDetail.js) : same, for one order
- [apps/web/src/lib/admin/adminSession.js](../../../src/lib/admin/adminSession.js) : the platform-admin twin (sends to the ADMIN login instead)

## WHY THIS FILE EXISTS

the owner Orders screen loads data in the browser. When the login cookie has expired the API answers 401, and every loader must do the same thing: send the owner to the login page. The rule lives here once.

## WHY IMPORTANT

without it an expired login shows an endless "something went wrong" instead of the login page, and the owner thinks the app is broken.

## DANGER

- Only a 401 means "signed out". A 500 or "no internet" must NOT log the owner out.
- This file decides; the hook performs the redirect (router.replace).

## WHAT IT SOLVES

Real life: Amina leaves the Orders screen open overnight. In the morning her login has expired; the next refresh sends her to the login page instead of showing an error.

## SYSTEM DESIGN PRINCIPLE

single source of truth (DRY) for one rule used by three hooks; functional core.

## SYSTEM DESIGN

web lib layer, one pure function. Hook -> isSignedOutError(err) -> true or false -> router.replace('/login'). No React, no network.

## RULES

- A thrown error with status 401 is signed out.
- Anything else, including null, is not.

## HOW TO USE

catch (err) { if (isSignedOutError(err)) { router.replace('/login'); return; } setError(err.message); }

## REUSE IN FUTURE PROJECTS

any app with cookie logins (a salon booking app, a school fee tracker): copy the file and change nothing but, maybe, the login page path used by the caller.

## WHEN SOMETHING GOES WRONG

owner is logged out by a server hiccup -> a caller treats every error as signed out; only call the redirect when this returns true.

## EXPLAINED PIECE BY PIECE (simple words, real life)

- PIECE 1  isSignedOutError   the doorman's question: "did the door refuse you because your pass expired?"
- isSignedOutError(err) -> true only when the error carries HTTP status 401.

## LINE BY LINE

Each block is the code, followed by what it does and why. Read it next to the file.

```js
export function isSignedOutError(err) {
  return Boolean(err) && typeof err === 'object' && err.status === 401;
}
```

## If you only read this part

- **What it is:** the owner Orders screen loads data in the browser. When the login cookie has expired the API answers 401, and every loader must do the same thing: send the owner to the login page. The rule lives here once.
- **Real life:** Real life: Amina leaves the Orders screen open overnight. In the morning her login has expired; the next refresh sends her to the login page instead of showing an error.
- **Use it like this:** catch (err) { if (isSignedOutError(err)) { router.replace('/login'); return; } setError(err.message); }
- **If it breaks:** owner is logged out by a server hiccup -> a caller treats every error as signed out; only call the redirect when this returns true.

---

*Written by AI at Sheryl's request, Week 30 Day 4 (owner Orders screen).*
