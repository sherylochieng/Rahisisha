// =============================================================================
// FILE: apps/web/src/app/(authed)/settings/plan/loading.js   (Week 31 Day 5, Plans and billing, grey boxes while My plan loads)
// =============================================================================
//
// RELATED FILES
//
//   apps/web/docs/src/app/settings.plan.loading.md  .. the guide for this file
//   apps/web/src/app/(authed)/settings/plan/page.js  .. the page it stands in for
//
// -----------------------------------------------------------------------------
//
// WHY THIS FILE EXISTS
//
//   Next shows this at once while the server page fetches the plan card.
//
// -----------------------------------------------------------------------------
//
// WHY IMPORTANT
//
//   A blank screen on a slow phone feels broken.
//
// -----------------------------------------------------------------------------
//
// DANGER
//
//   Keep it light and the same shape as the page so nothing jumps.
//
// -----------------------------------------------------------------------------
//
// WHAT IT SOLVES
//
//   Real life: a grey card appears at once on a slow connection.
//
// -----------------------------------------------------------------------------
//
// SYSTEM DESIGN
//
//   Layer: page (server).
//
//   Flow: Next loading boundary -> this file -> replaced by the page.
//   It must never fetch private data or change anything.
//
// -----------------------------------------------------------------------------
//
// SYSTEM DESIGN PRINCIPLE
//
//   Single source of truth, separation of concerns, DRY (one place for each job).
//
// -----------------------------------------------------------------------------
//
// RULES
//
//   role="status" with a hidden sentence for screen readers. No logic.
//
// -----------------------------------------------------------------------------
//
// WHY IT IS USED
//
//   Used by Used automatically by Next.
//
// -----------------------------------------------------------------------------
//
// PRACTICAL EXAMPLE
//
//   Nothing to call; Next uses it for /settings/plan.
//
// -----------------------------------------------------------------------------
//
// DECISIONS
//
//   Three grey cards matching the page's three cards.
//
// -----------------------------------------------------------------------------
//
// WHERE USED
//
//   Used automatically by Next.
//
// -----------------------------------------------------------------------------
//
// TRADEOFFS
//
//   Gain: perceived speed. Cost: shapes must follow the page.
//
// -----------------------------------------------------------------------------
//
// HOW TO USE
//
//   Nothing to do.
//
// -----------------------------------------------------------------------------
//
// REUSE IN FUTURE PROJECTS
//
//   1. Salon booking app: same screen, with 'staff' and 'bookings' instead of products and shops.
//
//   2. School fee tracker: same, with pupils.
//
//   Copy checklist: copy beside any page. Rahisisha-specific: the wording and brand colours. General: the structure.
//
// -----------------------------------------------------------------------------
//
// WHEN SOMETHING GOES WRONG
//
//   Symptom: layout jumps when the page appears. Cause: shapes differ from the page. Fix: match heights.
//
// -----------------------------------------------------------------------------
//
// EXPLAINED PIECE BY PIECE
//
//   A pulse animation over three grey boxes.
//
// =============================================================================
// PlanLoading() -> three grey boxes the size of the page's cards.
export default function PlanLoading() {
  return (
    <div role="status" aria-busy="true" className="animate-pulse space-y-4 p-4">
      <span className="sr-only">Loading your plan...</span>
      <div className="h-8 w-56 rounded bg-gray-200" />
      <div className="h-44 rounded-2xl bg-gray-200" />
      <div className="h-32 rounded-2xl bg-gray-200" />
      <div className="h-64 rounded-2xl bg-gray-200" />
    </div>
  );
}
