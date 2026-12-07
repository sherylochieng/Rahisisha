// =============================================================================
// FILE: apps/web/src/app/(authed)/costs/loading.js   (Week 31 Day 2, Add costs quick list)
// RELATED FILES: apps/web/src/app/(authed)/costs/page.js (the page it stands in for), apps/web/docs/src/app/costs.loading.md (guide)
// WHY THIS FILE EXISTS: Next.js shows this by itself while the Add costs page waits for the API, so the owner sees grey boxes where
//   the list will be instead of a blank screen.
// DANGER: none. It never fetches. role="status" and sr-only text tell a screen reader the page is loading.
// SYSTEM DESIGN: page layer, a loading boundary (a Next.js convention). Same shape as sales/loading.js.
// REUSE IN FUTURE PROJECTS: copy for any server page; draw boxes the size of the real card.
// WHEN SOMETHING GOES WRONG: the boxes stay forever = the page waits on a slow API call; look at the API, not here.
// =============================================================================

export default function CostsLoading() {
  return (
    <div role="status" aria-busy="true" className="animate-pulse space-y-4 p-4">
      <span className="sr-only">Loading your products...</span>
      <div className="h-8 w-40 rounded bg-gray-200" />
      <div className="space-y-2 rounded-2xl border border-gray-200 p-4">
        <div className="h-12 rounded bg-gray-200" />
        <div className="h-12 rounded bg-gray-200" />
        <div className="h-12 rounded bg-gray-200" />
        <div className="h-12 rounded bg-gray-200" />
      </div>
    </div>
  );
}
