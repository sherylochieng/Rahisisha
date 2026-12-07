/**
 * FILE: apps/web/src/app/(authed)/setup/loading.js   (Week 31 Day 2, Setup checklist: grey boxes while /setup waits)
 *
 * RELATED FILES:
 *  - apps/web/docs/src/app/setup.loading.md : the guide for this file.
 *  - apps/web/src/app/(authed)/setup/page.js : the page it stands in for.
 *
 * WHY THIS FILE EXISTS: Next shows it instantly while the server page fetches, so the screen never looks frozen.
 * WHY IMPORTANT: on a slow phone connection a blank screen feels broken.
 * DANGER: keep it light (no data). The shapes should match the page so nothing jumps.
 * WHAT IT SOLVES: a grey title, a grey card and a grey link card where the page will be.
 * SYSTEM DESIGN: layer = page (loading boundary). SYSTEM DESIGN PRINCIPLE: perceived speed; no logic.
 * RULES: role="status" and a hidden sentence for screen readers.
 * HOW TO USE: nothing to do; Next uses it for /setup.
 * REUSE IN FUTURE PROJECTS: copy beside any page and match its shapes.
 * WHEN SOMETHING GOES WRONG: the page jumps when it loads -> the grey shapes differ from the real sizes.
 */

export default function SetupLoading() {
  return (
    <div role="status" aria-busy="true" className="animate-pulse space-y-4 p-4">
      <span className="sr-only">Loading your setup...</span>
      <div className="h-8 w-56 rounded bg-gray-200" />
      <div className="h-56 rounded-2xl bg-gray-200" />
      <div className="h-40 rounded-2xl bg-gray-200" />
    </div>
  );
}
