# useLogout.js

**FILE: apps/web/src/hooks/useLogout.js** 

This guide is generated from the file's own header and the comment above every piece of code, so the two always agree. If you change the code, change its comments and re-read this guide.

## RELATED FILES

- [src/hooks/useLogout.js](../../../src/hooks/useLogout.js) : the code itself.
- [apps/web/docs/src/hooks/useLogout.md](useLogout.md) : .. the guide for this file
- [apps/web/src/components/owner/LogoutButton.js](../../../src/components/owner/LogoutButton.js) : .. the button that uses this hook
- [apps/web/src/lib/apiClient.js](../../../src/lib/apiClient.js) : .. request(), the shared way to call the API
- [apps/api/src/routes/auth/logout.js](../../../../api/src/routes/auth/logout.js) : .. POST /v1/logout, the route this calls
- [apps/web/tests/batch4Layout.test.mjs](../../../tests/batch4Layout.test.mjs) : .. checks the wiring

## WHY THIS FILE EXISTS

Logging out is three steps: tell the API to clear the cookie, wait for the answer, go to the login page. This hook does them and tracks 'working' and 'failed' for the button.

## WHY IMPORTANT

If the API call failed silently, the owner would think they were logged out while the cookie stayed.

## DANGER

It must only go to /login after the API answered, or the cookie could still be there. A failed call must show an error, not pretend success.

## WHAT IT SOLVES

Real life: Mama Achieng taps Log out on a borrowed phone and is sent to the login page only after the phone really forgot her.

## SYSTEM DESIGN PRINCIPLE

Thin hook over the shared request helper and useFormState (DRY).

## SYSTEM DESIGN

Layer: hook (client).
  Flow: LogoutButton -> [useLogout] -> request POST /logout -> router.replace('/login') + refresh.
  In: nothing. Out: { logout, loading, error }. Never stores anything.

## RULES

- Go to /login only after success.
  - Show the error message on failure.
  - Ignore a second tap while loading.

## WHY IT IS USED

The button stays simple (just draws).

## PRACTICAL EXAMPLE

const { logout, loading, error } = useLogout(); <button onClick={logout} disabled={loading}>Log out</button>

## DECISIONS

A hook rather than code in the button, so a future Log out in another place (the header) reuses it.

## WHERE USED

LogoutButton.js.

## TRADEOFFS

One extra request on logout; in return the cookie is really removed.

## HOW TO USE

Call useLogout() and wire logout to a click.

## REUSE IN FUTURE PROJECTS

1. Salon app: same hook, same route.
  2. School fee tracker: same, with its own login page address.
  Copy checklist: the files in RELATED FILES; no extra packages. First test to run: the matching tests/*.test.mjs. Rahisisha-specific: the rows and wording. General: one list that drives a grouped settings page.

## WHEN SOMETHING GOES WRONG

Symptom: tapping Log out shows an error. Cause: API not redeployed (404) or offline. Where: Network tab, POST /logout. Fix: deploy the API.

## EXPLAINED PIECE BY PIECE

useFormState holds loading and error. logout starts it, calls the API, then moves to /login and refreshes so the server forgets the old page.
'use client';

## LINE BY LINE

Each block below is the real code. The plain-words explanation is the comment that sits above it in the file.

```js
import { useRouter } from 'next/navigation';
```

Plain words: this block is explained by the comments written inside it (see the code above).

```js
import { request } from '../lib/apiClient';
import { useFormState } from './useFormState';
```

Plain words: this block is explained by the comments written inside it (see the code above).

```js
export function useLogout() {
  const router = useRouter();
  // useFormState already tracks "working" and "failed" the same way every form in the app does (DRY).
  const { error, loading, startSubmit, failSubmit, resetSubmit } = useFormState();

  async function logout() {
    // A second tap while the first is still running does nothing.
    if (loading) return;
    startSubmit();
    try {
      // The API clears the httpOnly cookie. The website cannot do this itself.
      await request('/logout', { method: 'POST' });
      resetSubmit();
      // Only now go to the login page; refresh makes the server forget any page it had ready for the old owner.
      router.replace('/login');
      router.refresh();
    } catch (err) {
      failSubmit(err.message || 'Could not log out. Try again.');
    }
  }

  return { logout, loading, error };
}
```

useLogout() -> { logout, loading, error }.

```js
export default useLogout;
```

Plain words: this block is explained by the comments written inside it (see the code above).

## WHEN SOMETHING GOES WRONG / WHEN A TEST FAILS

Symptom: tapping Log out shows an error. Cause: API not redeployed (404) or offline. Where: Network tab, POST /logout. Fix: deploy the API.

## If you only read this part

- **Why This File Exists:**   Logging out is three steps: tell the API to clear the cookie, wait for the answer, go to the login page. This hook does them and tracks 'working' and 'failed' for the button.
- **What It Solves:**   Real life: Mama Achieng taps Log out on a borrowed phone and is sent to the login page only after the phone really forgot her.
- **How To Use:**   Call useLogout() and wire logout to a click.
