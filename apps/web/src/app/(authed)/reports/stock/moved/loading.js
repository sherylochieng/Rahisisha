// =============================================================================
// FILE: apps/web/src/app/(authed)/reports/stock/moved/loading.js   (Week 31 Day 2, Stock report tab B)
// RELATED FILES: apps/web/src/app/(authed)/reports/stock/moved/page.js (the page it stands in for), apps/web/docs/src/app/reports.stock.moved.loading.md (guide)
// WHY THIS FILE EXISTS: Next.js shows this by itself while What moved waits for the API, so you see grey boxes where the tiles and table will be.
// DANGER: none. It never fetches. role="status" and sr-only text tell a screen reader the page is loading.
// SYSTEM DESIGN: page layer, a loading boundary (a Next.js convention). Same shape as reports/stock/loading.js.
// REUSE IN FUTURE PROJECTS: copy for any server page; draw boxes the size of the real cards.
// WHEN SOMETHING GOES WRONG: the boxes stay forever = the page waits on a slow API call; look at the API, not here.
// =============================================================================

export default function StockMovedLoading() {
  return (
    <div role="status" aria-busy="true" className="animate-pulse space-y-4 p-4">
      <span className="sr-only">Loading what moved in your stock...</span>
      <div className="h-8 w-48 rounded bg-gray-200" />
      <div className="h-9 w-64 rounded-full bg-gray-200" />
      <div className="h-8 w-56 rounded-full bg-gray-200" />
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <div className="h-20 rounded-2xl bg-gray-200" />
        <div className="h-20 rounded-2xl bg-gray-200" />
        <div className="h-20 rounded-2xl bg-gray-200" />
        <div className="h-20 rounded-2xl bg-gray-200" />
      </div>
      <div className="h-32 rounded-2xl bg-gray-200" />
      <div className="h-56 rounded-2xl bg-gray-200" />
    </div>
  );
}
