/**
 * FILE: apps/web/src/app/(authed)/customers/loading.js   (Week 31 Day 2, Customers page: grey boxes while it waits)
 *
 * RELATED FILES:
 *  - apps/web/docs/src/app/customers.loading.md : the guide for this file.
 *  - apps/web/src/app/(authed)/customers/page.js : the page it stands in for.
 *
 * WHY THIS FILE EXISTS: Next shows it instantly while the server page fetches, so the screen never looks frozen.
 * WHY IMPORTANT: on a slow phone connection a blank screen feels broken.
 * DANGER: keep it light (no data, no fetching). The shapes should match the page so nothing jumps when the real page arrives.
 * WHAT IT SOLVES: four grey tiles, a grey search bar and a grey table where the page will be.
 * SYSTEM DESIGN: layer = page (loading boundary). SYSTEM DESIGN PRINCIPLE: perceived speed; no logic here.
 * RULES: role="status" and a hidden sentence so a screen reader says what is happening.
 * HOW TO USE: nothing to do; Next uses it automatically for /customers.
 * REUSE IN FUTURE PROJECTS: copy beside any page and match its shapes.
 * WHEN SOMETHING GOES WRONG: the layout jumps when the page loads -> the grey shapes differ from the page's real sizes.
 */

export default function CustomersLoading() {
  return (
    <div role="status" aria-busy="true" className="animate-pulse space-y-4 p-4">
      <span className="sr-only">Loading your customers...</span>
      <div className="h-8 w-48 rounded bg-gray-200" />
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <div className="h-20 rounded-2xl bg-gray-200" />
        <div className="h-20 rounded-2xl bg-gray-200" />
        <div className="h-20 rounded-2xl bg-gray-200" />
        <div className="h-20 rounded-2xl bg-gray-200" />
      </div>
      <div className="h-11 rounded-xl bg-gray-200" />
      <div className="h-56 rounded-2xl bg-gray-200" />
    </div>
  );
}
