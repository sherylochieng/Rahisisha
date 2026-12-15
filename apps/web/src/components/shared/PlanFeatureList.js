// =============================================================================
// FILE: apps/web/src/components/shared/PlanFeatureList.js   (Week 31 Day 5, Plans and billing, the tick list of what a plan includes)
// =============================================================================
//
// RELATED FILES
//
//   apps/web/docs/src/components/shared/PlanFeatureList.md  .. the guide for this file
//   apps/web/src/lib/plansView.js  .. PLAN_FEATURES, the lines this list draws
//   apps/web/src/components/shared/TagPill.js  .. draws the small Coming soon tag
//   apps/web/src/lib/theme.js  .. THEME.statusTag and TONES.gray, the look of that tag
//   apps/web/src/components/shared/PlanBox.js  .. uses it in the plan boxes
//   apps/web/src/components/owner/MyPlanView.js  .. uses it on My plan
//   apps/web/tests/plansLayout.test.mjs  .. checks both screens use this one list
//
// -----------------------------------------------------------------------------
//
// WHY THIS FILE EXISTS
//
//   Two screens list what a plan includes: the plan boxes (public page and upgrade card) and the My plan screen. Before this file each had its own copy of the same tick list and its own hand-written Coming soon pill. One shared list means one place to fix.
//
// -----------------------------------------------------------------------------
//
// WHY IMPORTANT
//
//   This list is where the Coming soon tag is drawn, so it is the guard against promising an unbuilt feature. One copy means that guard cannot be forgotten on one screen.
//
// -----------------------------------------------------------------------------
//
// DANGER
//
//   It shows exactly the lines it is given. If a line wrongly has soon: false for an unbuilt feature, it promises it. Fix the data in plansView, not here.
//
// -----------------------------------------------------------------------------
//
// WHAT IT SOLVES
//
//   Real life: you change the look of the Coming soon tag once, and the public page, the upgrade card and My plan all change together.
//
// -----------------------------------------------------------------------------
//
// SYSTEM DESIGN
//
//   Layer: component.
//
//   Flow: plansView.PLAN_FEATURES -> PlanBox / MyPlanView -> [PlanFeatureList(features)] -> TagPill for soon lines.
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
//   1. No state, no fetch. 2. The tag is the shared TagPill, never hand-written classes. 3. className lets the caller set the spacing around the list.
//
// -----------------------------------------------------------------------------
//
// WHY IT IS USED
//
//   Used by PlanBox, MyPlanView.
//
// -----------------------------------------------------------------------------
//
// PRACTICAL EXAMPLE
//
//   <PlanFeatureList features={PLAN_FEATURES.growth} className="mt-4 flex-1" />
//
// -----------------------------------------------------------------------------
//
// DECISIONS
//
//   A shared component versus repeating the markup: shared, because the same list appeared twice with a hand-written pill, which is exactly the copying DRY forbids.
//
// -----------------------------------------------------------------------------
//
// WHERE USED
//
//   PlanBox, MyPlanView.
//
// -----------------------------------------------------------------------------
//
// TRADEOFFS
//
//   Gain: one place for the tick list and the tag. Cost: one more small file.
//
// -----------------------------------------------------------------------------
//
// HOW TO USE
//
//   Pass features from PLAN_FEATURES and, if needed, a className for the margins.
//
// -----------------------------------------------------------------------------
//
// REUSE IN FUTURE PROJECTS
//
//   1. Salon booking app: the same list for what each salon plan includes.
//
//   2. School fee tracker: the same list for what each school plan includes.
//
//   Copy checklist: copy PlanFeatureList.js with TagPill.js and the THEME and TONES recipes; first test: node --test tests/plansLayout.test.mjs. Rahisisha-specific: the wording and brand colours. General: the structure.
//
// -----------------------------------------------------------------------------
//
// WHEN SOMETHING GOES WRONG
//
//   Symptom: the Coming soon tag looks different from other tags in the app. Cause: it is drawn by TagPill, so change THEME.statusTag or TONES.gray. Fix there, once.
//   Symptom: a line shows no tag although it is not built. Cause: soon is false in plansView. Fix there.
//
// -----------------------------------------------------------------------------
//
// EXPLAINED PIECE BY PIECE
//
//   A list of lines, each with a green tick, the text and, for a soon line, the shared grey Coming soon tag.
//
// =============================================================================
import TagPill from './TagPill';

// The one Coming soon tag, defined once. tone 'gray' is the quiet grey pair from TONES, the same grey as other small status words.
const SOON_TAG = { text: 'Coming soon', tone: 'gray' };

// PlanFeatureList({ features, className }) -> the tick list. features = items { text, soon } from PLAN_FEATURES.
export default function PlanFeatureList({ features, className = '' }) {
  return (
    // The list. The caller decides the margins and whether it stretches (flex-1) through className.
    <ul className={`space-y-2 text-sm ${className}`.trim()}>
      {features.map((feature) => (
        <li key={feature.text} className="flex items-start gap-2">
          {/* The green tick. aria-hidden because the words already say it. */}
          <span className="mt-0.5 text-green-600" aria-hidden="true">✓</span>
          <span className="min-w-0 flex-1 text-brand-navy">
            {feature.text}
            {/* A soon line gets the shared tag, so an unbuilt feature is never promised. */}
            {feature.soon ? (
              <span className="ml-2 inline-block align-middle"><TagPill tag={SOON_TAG} /></span>
            ) : null}
          </span>
        </li>
      ))}
    </ul>
  );
}
