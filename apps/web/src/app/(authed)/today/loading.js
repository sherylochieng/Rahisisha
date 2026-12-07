/**
 * FILE: apps/web/src/app/(authed)/today/loading.js   (Week 31 Day 1, the "Needs you today" page, web part)
 * RELATED FILES: apps/web/src/app/(authed)/today/page.js (the page this stands in for), apps/web/docs/src/app/today.page.md (guide).
 * WHY THIS FILE EXISTS: Next.js shows it by itself while page.js waits for the API, so the owner never sees a blank white screen.
 * DANGER: keep it free of data and state; it must draw instantly. WHAT IT SOLVES: grey boxes shaped like the title, tiles and list.
 * HOW TO USE: nothing to call; Next.js picks it up because it sits next to page.js.
 */

// TodayLoading: grey placeholder shapes. role="status" and aria-busy tell screen readers it is loading.
export default function TodayLoading() {
  return (
    <div role="status" aria-busy="true" className="animate-pulse space-y-4">
      <span className="sr-only">Loading what needs you today...</span>
      <div className="h-8 w-56 rounded bg-gray-200" />
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
        {[0, 1, 2, 3, 4].map((n) => <div key={n} className="h-20 rounded-2xl bg-gray-200" />)}
      </div>
      <div className="h-64 rounded-2xl bg-gray-200" />
    </div>
  );
}
