// =============================================================================
// FILE: apps/web/src/components/owner/PlanUsageBar.js   (Week 31 Day 5, Plans and billing, one usage bar (for example Products 7 of 10))
// =============================================================================
//
// RELATED FILES
//
//   apps/web/docs/src/components/owner/PlanUsageBar.md  .. the guide for this file
//   apps/web/src/lib/plansView.js  .. usageView makes the numbers this bar draws
//   apps/web/src/components/owner/MyPlanView.js  .. draws one bar for Products and one for Shops
//   apps/web/tests/plansLayout.test.mjs  .. checks the bar is used for both
//   apps/web/tests/plansView.test.mjs  .. proves the numbers behind the bar
//
// -----------------------------------------------------------------------------
//
// WHY THIS FILE EXISTS
//
//   The My plan screen shows how much of each limit a shop has used. A bar is the quickest way for a shop owner to see it, and one component draws every bar the same way.
//
// -----------------------------------------------------------------------------
//
// WHY IMPORTANT
//
//   A bar that turns amber near the limit and red at the limit gives the owner a warning before a product is refused.
//
// -----------------------------------------------------------------------------
//
// DANGER
//
//   Presentation only. It trusts the view it is given (from usageView). It never decides what the limit is.
//
// -----------------------------------------------------------------------------
//
// WHAT IT SOLVES
//
//   Real life: Mercy has 8 of 10 products; the bar is amber and reads '8 of 10', so she knows the 11th will need an upgrade.
//
// -----------------------------------------------------------------------------
//
// SYSTEM DESIGN
//
//   Layer: component.
//
//   Flow: MyPlanView -> plansView.usageView(api usage) -> [PlanUsageBar(label, view, hint)].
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
//   1. role="progressbar" with the numbers, for screen readers. 2. No bar for 'no limit' (just the words). 3. Colour from tone: ok orange, near amber, full red.
//
// -----------------------------------------------------------------------------
//
// WHY IT IS USED
//
//   Used by MyPlanView.
//
// -----------------------------------------------------------------------------
//
// PRACTICAL EXAMPLE
//
//   <PlanUsageBar label="Products" view={usageView({ limit: 10, used: 7 })} />
//
// -----------------------------------------------------------------------------
//
// DECISIONS
//
//   A bar versus plain words: a bar shows how close the limit is at a glance; the words stay beside it for exactness.
//
// -----------------------------------------------------------------------------
//
// WHERE USED
//
//   MyPlanView.
//
// -----------------------------------------------------------------------------
//
// TRADEOFFS
//
//   Gain: instant reading. Cost: none worth noting.
//
// -----------------------------------------------------------------------------
//
// HOW TO USE
//
//   Give label, the view from usageView, and an optional hint line.
//
// -----------------------------------------------------------------------------
//
// REUSE IN FUTURE PROJECTS
//
//   1. Salon booking app: same component, change the plan words in plansView.
//
//   2. School fee tracker: same, with your own plans.
//
//   Copy checklist: copy PlanUsageBar.js and plansView.js; first test: node --test tests/plansView.test.mjs. Rahisisha-specific: the wording and brand colours. General: the structure.
//
// -----------------------------------------------------------------------------
//
// WHEN SOMETHING GOES WRONG
//
//   Symptom: the bar is always empty. Cause: view.percent is 0 (no limit, or used is 0). Fix: check the API usage block.
//   Symptom: bar overflows. Cause: width above 100. Fix: usageView already caps at 100.
//
// -----------------------------------------------------------------------------
//
// EXPLAINED PIECE BY PIECE
//
//   Label and numbers row, the track and fill (skipped when there is no limit), and the optional hint.
//
// =============================================================================
import { THEME } from '../../lib/theme';

// The fill colour for each tone. Real life: orange is calm, amber is "getting close", red is "at the limit".
const FILL = { ok: 'bg-brand-orange', near: 'bg-amber-500', full: 'bg-red-500' };

// PlanUsageBar({ label, view, hint }) -> one row: the label, the numbers, and the bar under them.
export default function PlanUsageBar({ label, view, hint = '' }) {
  return (
    <div>
      {/* The label on the left and the numbers on the right. Example: Products ... 7 of 10. */}
      <div className="flex items-baseline justify-between gap-3">
        <span className={THEME.cardName}>{label}</span>
        <span className="text-sm font-semibold text-brand-navy">{view.text}</span>
      </div>

      {/* The bar. Skipped when there is no limit, because there is nothing to fill towards. */}
      {view.unlimited ? null : (
        <div
          role="progressbar"
          aria-label={label}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={view.percent}
          className="mt-2 h-2 w-full overflow-hidden rounded-full bg-gray-100"
        >
          {/* The coloured part. Its width is the percent used. */}
          <div className={`h-full rounded-full ${FILL[view.tone] ?? FILL.ok}`} style={{ width: `${view.percent}%` }} />
        </div>
      )}

      {/* A small grey line under the bar, only when given. */}
      {hint ? <p className={`mt-1 ${THEME.hint}`}>{hint}</p> : null}
    </div>
  );
}
