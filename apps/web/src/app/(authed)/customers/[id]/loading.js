/**
 * FILE: apps/web/src/app/(authed)/customers/[id]/loading.js   (Week 31 Day 2, customer page: grey boxes while it waits)
 *
 * RELATED FILES:
 *  - apps/web/docs/src/app/customers.id.loading.md : the guide for this file.
 *  - apps/web/src/app/(authed)/customers/[id]/page.js : the page it stands in for.
 *
 * WHY THIS FILE EXISTS: Next shows it instantly while the customer is fetched.
 * WHY IMPORTANT: a blank screen on a slow phone feels broken.
 * DANGER: keep it light (no data, no fetching).
 * WHAT IT SOLVES: grey name, four grey tiles and a grey order list.
 * SYSTEM DESIGN: layer = page (loading boundary). SYSTEM DESIGN PRINCIPLE: perceived speed; no logic.
 * RULES: role="status" with a hidden sentence for screen readers.
 * HOW TO USE: nothing to do; Next uses it for /customers/[id].
 * REUSE IN FUTURE PROJECTS: copy beside any detail page.
 * WHEN SOMETHING GOES WRONG: layout jumps on load -> the grey shapes differ from the page.
 */

export default function CustomerLoading() {
  return (
    <div role="status" aria-busy="true" className="animate-pulse space-y-4 p-4">
      <span className="sr-only">Loading this customer...</span>
      <div className="h-4 w-32 rounded bg-gray-200" />
      <div className="h-8 w-56 rounded bg-gray-200" />
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <div className="h-20 rounded-2xl bg-gray-200" />
        <div className="h-20 rounded-2xl bg-gray-200" />
        <div className="h-20 rounded-2xl bg-gray-200" />
        <div className="h-20 rounded-2xl bg-gray-200" />
      </div>
      <div className="h-40 rounded-2xl bg-gray-200" />
    </div>
  );
}
