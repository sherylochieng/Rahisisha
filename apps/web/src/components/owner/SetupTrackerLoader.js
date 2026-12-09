/**
 * FILE: apps/web/src/components/owner/SetupTrackerLoader.js   (Week 31 Day 4, fetch the setup answer, then draw the strip)
 *
 * RELATED FILES:
 *  - apps/web/docs/src/components/owner/SetupTrackerLoader.md : the guide for this file.
 *  - apps/web/src/components/owner/SetupTracker.js : the strip this feeds.
 *  - apps/web/src/lib/setupGuide.js : trackerView.
 *  - apps/web/src/lib/serverApi.js : serverGetOptional (the logged-in server fetch).
 *  - apps/web/src/lib/setupView.js : SETUP_API_PATH.
 *  - apps/web/src/app/(authed)/setup/buying/page.js, shop-profile/page.js, products/new/page.js : the pages that show it.
 *
 * WHY THIS FILE EXISTS: three pages (contact, product, how customers buy) all want the strip. One server component fetches and draws it so each page adds ONE line.
 * WHY IMPORTANT: DRY. Without it each page repeats the fetch and the try/catch.
 * DANGER: 1) a failed fetch must NEVER break the page the owner came to use (a failed strip is not worth a failed form), so every error but a login redirect is swallowed.
 *      2) the login redirect (NEXT_REDIRECT) must be re-thrown, or an owner with an expired session would see a page with no strip instead of the login page.
 * WHAT IT SOLVES: the owner opens Add product during setup and sees the strip; an established shop sees nothing (the strip hides itself when setup is complete).
 * SYSTEM DESIGN: layer = server component. Flow: page -> [SetupTrackerLoader] -> GET /v1/setup -> trackerView -> SetupTracker. Out: HTML or nothing.
 *      One extra small request per page view; the API call is the same one the dashboard already makes.
 * SYSTEM DESIGN PRINCIPLE: fail soft for decoration, fail loud for security (redirects pass through), DRY.
 * RULES: 1) never throws except for redirects. 2) passes current to trackerView.
 * HOW TO USE: <SetupTrackerLoader current="product" /> as the first line of a page's returned markup.
 * REUSE IN FUTURE PROJECTS: 1) Salon app: drop it at the top of Services, Hours and Deposits pages. 2) Farm marketplace: same for Produce and Pickup pages. Change SETUP_API_PATH only.
 * WHEN SOMETHING GOES WRONG: strip never appears on a page -> that page does not render the loader, or the shop is complete. Page shows an error -> a redirect was swallowed; check the catch re-throws it.
 */

import SetupTracker from './SetupTracker';
import { serverGetOptional } from '../../lib/serverApi';
import { SETUP_API_PATH } from '../../lib/setupView';
import { trackerView } from '../../lib/setupGuide';

// Next.js signals a redirect by throwing an error whose digest starts with NEXT_REDIRECT. That one must keep travelling.
function isRedirect(err) {
  return typeof err?.digest === 'string' && err.digest.startsWith('NEXT_REDIRECT');
}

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
