// =============================================================================
// FILE: apps/web/src/app/(authed)/stock/loading.js   (Week 30 Day 5, Batch C1)
// RELATED FILES: apps/web/src/app/(authed)/stock/page.js (the page it stands in for), apps/web/docs/src/app/stock.loading.md (guide)
// WHY THIS FILE EXISTS: Next.js shows this by itself while the Stock page waits for the API, so the owner sees grey boxes in the
//   same places as the real rows instead of a blank screen.
// DANGER: none. It never fetches. role="status" and sr-only text tell a screen reader the page is loading.
// SYSTEM DESIGN: page layer, a loading boundary (a Next.js convention). Same shape as sales/loading.js.
// REUSE IN FUTURE PROJECTS: copy for any server page; draw boxes the size of the real rows.
// WHEN SOMETHING GOES WRONG: the boxes stay forever = the page is waiting on a slow API call; look at the API, not here.
// =============================================================================

export default function StockLoading() {
  return (
    <div role="status" aria-busy="true" className="animate-pulse space-y-4">
      <span className="sr-only">Loading your stock...</span>
      <div className="h-8 w-32 rounded bg-gray-200" />
      <div className="flex gap-2">
        <div className="h-9 w-20 rounded-full bg-gray-200" />
        <div className="h-9 w-32 rounded-full bg-gray-200" />
        <div className="h-9 w-28 rounded-full bg-gray-200" />
      </div>
      <div className="space-y-3">
        <div className="h-20 rounded-2xl bg-gray-200" />
        <div className="h-20 rounded-2xl bg-gray-200" />
        <div className="h-20 rounded-2xl bg-gray-200" />
      </div>
    </div>
  );
}
