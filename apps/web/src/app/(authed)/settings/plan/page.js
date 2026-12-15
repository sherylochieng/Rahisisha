// =============================================================================
// FILE: apps/web/src/app/(authed)/settings/plan/page.js   (Week 31 Day 5, Plans and billing, the My plan page)
// =============================================================================
//
// RELATED FILES
//
//   apps/web/docs/src/app/settings.plan.page.md  .. the guide for this file
//   apps/web/src/components/owner/MyPlanView.js  .. draws the screen
//   apps/api/src/routes/plan.routes.js  .. GET /v1/plan, the data this page loads
//   apps/web/src/lib/settingsView.js  .. the Plan and billing row that links here
//   apps/web/src/app/(authed)/settings/plan/loading.js  .. grey boxes while this page loads
//   apps/web/src/app/(authed)/settings/page.js  .. the Settings page we come from
//   apps/web/tests/plansLayout.test.mjs  .. checks this page calls /plan
//
// -----------------------------------------------------------------------------
//
// WHY THIS FILE EXISTS
//
//   The Plan and billing row on Settings needs a page to open. This page loads the shop's plan card from the API and hands it to MyPlanView.
//
// -----------------------------------------------------------------------------
//
// WHY IMPORTANT
//
//   It is the only place an owner sees their plan and limits. A broken page here leaves the Plan and billing row dead.
//
// -----------------------------------------------------------------------------
//
// DANGER
//
//   Errors are loud (serverGet throws), so a failure shows the error page instead of a blank screen. The shop comes from the signed-in cookie; there is nothing in the address that picks a shop.
//
// -----------------------------------------------------------------------------
//
// WHAT IT SOLVES
//
//   Real life: Mercy opens /settings/plan and sees her own plan, never another shop's.
//
// -----------------------------------------------------------------------------
//
// SYSTEM DESIGN
//
//   Layer: page (server).
//
//   Flow: Browser -> [settings/plan/page.js] -> serverGet('/plan') -> API GET /v1/plan -> MyPlanView.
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
//   1. No 'use client'. 2. The shop is never taken from the address. 3. A Back to settings link.
//
// -----------------------------------------------------------------------------
//
// WHY IT IS USED
//
//   Used by Reached from Settings, Plan and billing.
//
// -----------------------------------------------------------------------------
//
// PRACTICAL EXAMPLE
//
//   Open /settings/plan while signed in.
//
// -----------------------------------------------------------------------------
//
// DECISIONS
//
//   Page under /settings/plan (not /plan): it belongs with Settings, so the menu highlight and the back link make sense.
//
// -----------------------------------------------------------------------------
//
// WHERE USED
//
//   Reached from Settings, Plan and billing.
//
// -----------------------------------------------------------------------------
//
// TRADEOFFS
//
//   Gain: thin page. Cost: none.
//
// -----------------------------------------------------------------------------
//
// HOW TO USE
//
//   Visit /settings/plan.
//
// -----------------------------------------------------------------------------
//
// REUSE IN FUTURE PROJECTS
//
//   1. Salon booking app: same screen, with 'staff' and 'bookings' instead of products and shops.
//
//   2. School fee tracker: same, with pupils.
//
//   Copy checklist: copy the page and loading.js with MyPlanView and the API route. Rahisisha-specific: the wording and brand colours. General: the structure.
//
// -----------------------------------------------------------------------------
//
// WHEN SOMETHING GOES WRONG
//
//   Symptom: error page. Cause: GET /v1/plan failed (API not deployed with Batch 1, or not signed in). Fix: check the API deploy and the cookie.
//
// -----------------------------------------------------------------------------
//
// EXPLAINED PIECE BY PIECE
//
//   Loads the plan data on the server and renders PageHeader plus MyPlanView.
//
// =============================================================================
import Link from 'next/link';
import PageHeader from '../../../../components/shared/PageHeader';
import MyPlanView from '../../../../components/owner/MyPlanView';
import { serverGet } from '../../../../lib/serverApi';

// The API address of the plan card. Same style as SETUP_API_PATH.
const PLAN_API_PATH = '/plan';

// The page: load on the server, then draw. No state here.
export default async function PlanPage() {
  // The shop's plan, usage and next plan. Throws on a failure, so the error page shows.
  const data = await serverGet(PLAN_API_PATH);

  return (
    <div className="space-y-6">
      {/* Title, a grey line, and a way back to Settings. */}
      <PageHeader title="Plan and billing" subtitle="Your plan, what it includes and how much you use">
        <Link href="/settings" className="rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm font-semibold text-brand-navy hover:bg-gray-50">
          Back to settings
        </Link>
      </PageHeader>

      {/* The screen itself. */}
      <MyPlanView data={data} />
    </div>
  );
}
