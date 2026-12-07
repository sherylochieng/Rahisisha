// =============================================================================
// FILE: apps/web/src/app/(authed)/sales/loading.js   (Week 30 Day 5)
// RELATED FILES: apps/web/src/app/(authed)/sales/page.js (the page it stands in for), apps/web/docs/src/app/sales.loading.md (guide)
// UPDATE (Week 31 Day 1, Sales page option B): four tiles now (sales, orders, average, profit), to match the page. Added/adjusted only.
// WHY THIS FILE EXISTS: Next.js shows this by itself while the Sales page waits for the API, so the owner sees grey boxes in
//   the same places as the real cards instead of a blank screen.
// DANGER: none. It never fetches. role="status" and sr-only text tell a screen reader the page is loading.
// SYSTEM DESIGN: page layer, a loading boundary (a Next.js convention). Same shape as dashboard/loading.js.
// REUSE IN FUTURE PROJECTS: copy for any server page; draw boxes the size of the real cards.
// WHEN SOMETHING GOES WRONG: the boxes stay forever = the page is waiting on a slow API call; look at the API, not here.
// =============================================================================

export default function SalesLoading() {
  return (
    <div role="status" aria-busy="true" className="animate-pulse space-y-4 p-4">
      <span className="sr-only">Loading your sales...</span>
      <div className="h-8 w-40 rounded bg-gray-200" />
      <div className="flex gap-2">
        <div className="h-9 w-24 rounded-full bg-gray-200" />
        <div className="h-9 w-28 rounded-full bg-gray-200" />
        <div className="h-9 w-28 rounded-full bg-gray-200" />
      </div>
      {/* (Week 31 Day 1) four tiles now (sales, orders, average, profit) */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <div className="h-20 rounded-2xl bg-gray-200" />
        <div className="h-20 rounded-2xl bg-gray-200" />
        <div className="h-20 rounded-2xl bg-gray-200" />
        <div className="h-20 rounded-2xl bg-gray-200" />
      </div>
      <div className="h-56 rounded-2xl bg-gray-200" />
    </div>
  );
}
