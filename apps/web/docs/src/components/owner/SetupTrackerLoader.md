# SetupTrackerLoader.js

**FILE: apps/web/src/components/owner/SetupTrackerLoader.js** 

This guide is generated from the file's own header and the comment above every piece of code, so the two always agree. If you change the code, change its comments and re-read this guide.

## RELATED FILES

- [src/components/owner/SetupTrackerLoader.js](../../../../src/components/owner/SetupTrackerLoader.js) : the code itself.
- [apps/web/docs/src/components/owner/SetupTrackerLoader.md](SetupTrackerLoader.md) : the guide for this file.
- [apps/web/src/components/owner/SetupTracker.js](../../../../src/components/owner/SetupTracker.js) : the strip this feeds.
- [apps/web/src/lib/setupGuide.js](../../../../src/lib/setupGuide.js) : trackerView.
- [apps/web/src/lib/serverApi.js](../../../../src/lib/serverApi.js) : serverGetOptional (the logged-in server fetch).
- [apps/web/src/lib/setupView.js](../../../../src/lib/setupView.js) : SETUP_API_PATH.
- [apps/web/src/app/(authed)/setup/buying/page.js](../../../../src/app/%28authed%29/setup/buying/page.js) : shop-profile/page.js, products/new/page.js : the pages that show it.

## WHY THIS FILE EXISTS

three pages (contact, product, how customers buy) all want the strip. One server component fetches and draws it so each page adds ONE line.

## WHY IMPORTANT

DRY. Without it each page repeats the fetch and the try/catch.

## DANGER

1) a failed fetch must NEVER break the page the owner came to use (a failed strip is not worth a failed form), so every error but a login redirect is swallowed.
     2) the login redirect (NEXT_REDIRECT) must be re-thrown, or an owner with an expired session would see a page with no strip instead of the login page.

## WHAT IT SOLVES

the owner opens Add product during setup and sees the strip; an established shop sees nothing (the strip hides itself when setup is complete).

## SYSTEM DESIGN PRINCIPLE

fail soft for decoration, fail loud for security (redirects pass through), DRY.

## SYSTEM DESIGN

layer = server component. Flow: page -> [SetupTrackerLoader] -> GET /v1/setup -> trackerView -> SetupTracker. Out: HTML or nothing.
     One extra small request per page view; the API call is the same one the dashboard already makes.

## RULES

1) never throws except for redirects. 2) passes current to trackerView.

## HOW TO USE

<SetupTrackerLoader current="product" /> as the first line of a page's returned markup.

## REUSE IN FUTURE PROJECTS

1) Salon app: drop it at the top of Services, Hours and Deposits pages. 2) Farm marketplace: same for Produce and Pickup pages. Change SETUP_API_PATH only.

## WHEN SOMETHING GOES WRONG

strip never appears on a page -> that page does not render the loader, or the shop is complete. Page shows an error -> a redirect was swallowed; check the catch re-throws it.

## LINE BY LINE

Each block below is the real code. The plain-words explanation is the comment that sits above it in the file.

```js
import SetupTracker from './SetupTracker';
import { serverGetOptional } from '../../lib/serverApi';
import { SETUP_API_PATH } from '../../lib/setupView';
import { trackerView } from '../../lib/setupGuide';
```

Plain words: this block is explained by the comments written inside it (see the code above).

```js
function isRedirect(err) {
  return typeof err?.digest === 'string' && err.digest.startsWith('NEXT_REDIRECT');
}
```

Next.js signals a redirect by throwing an error whose digest starts with NEXT_REDIRECT. That one must keep travelling.

```js
export default async function SetupTrackerLoader({ current }) {
  let setup = null;
  try {
    setup = await serverGetOptional(SETUP_API_PATH);
  } catch (err) {
    if (isRedirect(err)) throw err;
    return null;
  }
  return <SetupTracker tracker={trackerView(setup, { current })} />;
}
```

Plain words: this block is explained by the comments written inside it (see the code above).

## WHEN SOMETHING GOES WRONG / WHEN A TEST FAILS

strip never appears on a page -> that page does not render the loader, or the shop is complete. Page shows an error -> a redirect was swallowed; check the catch re-throws it.

## If you only read this part

- **Why This File Exists:** three pages (contact, product, how customers buy) all want the strip. One server component fetches and draws it so each page adds ONE line.
- **What It Solves:** the owner opens Add product during setup and sees the strip; an established shop sees nothing (the strip hides itself when setup is complete).
- **How To Use:** <SetupTrackerLoader current="product" /> as the first line of a page's returned markup.

## Week 31 Day 4 update

Header completion (Week 31 Day 4): this file's header was topped up with the missing sections (WHY IT IS USED, PRACTICAL EXAMPLE, DECISIONS, WHERE USED, TRADEOFFS, EXPLAINED PIECE BY PIECE); nothing was removed.
