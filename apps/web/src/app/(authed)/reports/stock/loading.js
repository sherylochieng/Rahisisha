// =============================================================================
// FILE: apps/web/src/app/(authed)/reports/stock/loading.js   (Week 31 Day 2, Stock report)
// RELATED FILES: apps/web/src/app/(authed)/reports/stock/page.js (the page it stands in for), apps/web/docs/src/app/reports.stock.loading.md (guide)
// WHY THIS FILE EXISTS: Next.js shows this by itself while the Stock report waits for the API, so you see grey boxes where the tiles and table will be.
// DANGER: none. It never fetches. role="status" and sr-only text tell a screen reader the page is loading.
// SYSTEM DESIGN: page layer, a loading boundary (a Next.js convention). Same shape as sales/loading.js.
// REUSE IN FUTURE PROJECTS: copy for any server page; draw boxes the size of the real cards.
// WHEN SOMETHING GOES WRONG: the boxes stay forever = the page waits on a slow API call; look at the API, not here.
// =============================================================================

export default function StockReportLoading() {
  return (
    <div role="status" aria-busy="true" className="animate-pulse space-y-4 p-4">
      <span className="sr-only">Loading your stock report...</span>
      <div className="h-8 w-48 rounded bg-gray-200" />
      <div className="h-9 w-36 rounded-full bg-gray-200" />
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
