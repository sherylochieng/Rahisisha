/**
 * FILE: apps/web/src/app/(authed)/setup/buying/loading.js   (Week 31 Day 3, How customers buy: grey boxes while the page waits)
 *
 * RELATED FILES:
 *  - apps/web/docs/src/app/setup.buying.loading.md : the guide for this file.
 *  - apps/web/src/app/(authed)/setup/buying/page.js : the page it stands in for.
 *
 * WHY THIS FILE EXISTS: Next shows it instantly while the server page fetches.
 * WHY IMPORTANT: a blank screen on a slow phone feels broken.
 * DANGER: keep it light and match the page's two columns so nothing jumps.
 * WHAT IT SOLVES: a grey form card and a grey preview card.
 * SYSTEM DESIGN: layer = page (loading boundary). SYSTEM DESIGN PRINCIPLE: perceived speed; no logic.
 * RULES: role="status" and a hidden sentence for screen readers.
 * HOW TO USE: nothing to do; Next uses it for /setup/buying.
 * REUSE IN FUTURE PROJECTS: copy beside any two-column page.
 * WHEN SOMETHING GOES WRONG: layout jumps on load -> shapes differ from the page.
 */

export default function BuyingLoading() {
  return (
    <div role="status" aria-busy="true" className="animate-pulse space-y-4 p-4">
      <span className="sr-only">Loading how customers buy...</span>
      <div className="h-8 w-64 rounded bg-gray-200" />
      <div className="grid gap-3 lg:grid-cols-2">
        <div className="h-96 rounded-2xl bg-gray-200" />
        <div className="h-64 rounded-2xl bg-gray-200" />
      </div>
    </div>
  );
}
