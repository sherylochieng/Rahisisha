// =============================================================================
// FILE: apps/web/src/components/owner/ProductFormBar.js   (Week 30 Day 5, Product form revamp)
// =============================================================================
//
// RELATED FILES
//   apps/web/docs/src/components/owner/ProductFormBar.md ... its guide
//   apps/web/src/components/owner/ProductForm.js .... renders it and passes the Add/Save button in
//   apps/web/src/components/owner/ProductStepTracker.js .. the pinned bar at the top; this is the pinned bar at the bottom
//   apps/web/src/lib/productSteps.js ................ the problem words it repeats
//
// WHY THIS FILE EXISTS
//   The pinned bar at the bottom of the Add/Edit screen: a sentence on the left (where you are, or what to fix) and Cancel, Back, Next or Add product on the right.
//
// WHY IMPORTANT
//   The buttons are always in reach, even on a long card, and the bar repeats what the tracker says so the owner is never unsure what to do next.
//
// DANGER
//   1. It is sticky to the bottom; keep its parent free of overflow hidden. 2. The submit button is handed in as a child (submitButton) so the Add look stays defined once in ProductForm. 3. Next is type=button; only the submit button submits.
//
// WHAT IT SOLVES
//   Step 3 of 5 with a red About step: the bar says 'Fix the red step: About: price missing' and Next still works; she is guided, not blocked.
//
// SYSTEM DESIGN
//   Layer: presentational component. Flow: ProductForm (state) -> lib decision -> this component -> the owner's screen;
//   taps go back up through the props. Must never call the API or keep form data of its own.
//   Scale: a few small elements; no cost at 10,000 shops (it runs in one browser).
//
// SYSTEM DESIGN PRINCIPLE
//   Thin component, decisions in lib files (functional core, imperative shell); single source of truth in ProductForm.
//
// RULES
//   1. message and problem are plain text from the form. 2. Back shows from step 2. 3. In edit mode the Save button shows on every step; in add mode only on the last.
//
// WHY IT IS USED
//   Without it the look would be copied into ProductForm, which is already long.
//
// PRACTICAL EXAMPLE
//   Bar at the bottom of the screen; she taps Next to move on.
//
// DECISIONS
//   Plain Tailwind classes from the brand set (brand-orange, brand-navy), real <button>s for keyboard use, no icon library
//   (small inline SVG) so nothing extra loads.
//
// WHERE USED
//   components/owner/ProductForm.js
//
// TRADEOFFS
//   + Reusable and easy to read. - Colours are Tailwind class names, not tokens.
//
// HOW TO USE
//   <ProductFormBar step={step} total={5} problem={bad?.note} onBack={goBack} onNext={goNext} showSave={isEdit || step === 5} submitButton={<AddButton>Add product</AddButton>} />
//
// REUSE IN FUTURE PROJECTS
//   ProductFormBar.js0
//
// WHEN SOMETHING GOES WRONG
//   ProductFormBar.js1
// =============================================================================

// =============================================================================
// EXPLAINED PIECE BY PIECE
//   message       = THE SENTENCE ON THE LEFT.   Cancel = A LINK BACK TO THE LIST (NOTHING IS SAVED).
//   Back / Next   = MOVE ONE STEP, CHECKED BY ProductForm.   submitButton = THE ORANGE ADD / SAVE BUTTON.
// =============================================================================

import Link from 'next/link';

export default function ProductFormBar({ step, total, problem = '', onBack, onNext, showSave, submitButton, isEdit = false }) {
  const last = step >= total;
  return (
    <div className="sticky bottom-0 z-20 -mx-4 mt-5 border-t border-gray-200 bg-white px-4 py-2 sm:-mx-8 sm:px-8 shadow-[0_-4px_12px_rgba(15,23,42,0.06)]">
      <div className="flex flex-wrap items-center gap-3">
        {/* The sentence: red when a step needs fixing, otherwise a calm reminder. */}
        <p className="min-w-0 flex-1 basis-60 text-xs text-gray-600" aria-live="polite">
          Step {step} of {total}.{' '}
          {problem ? (
            <span>Fix the red step: <strong className="text-red-700">{problem}</strong></span>
          ) : isEdit ? (
            'Your changes are saved when you press Save changes.'
          ) : (
            'Nothing is saved until you press Add product.'
          )}
        </p>

        <Link href="/products" className="inline-flex min-h-[38px] items-center px-2 text-sm font-semibold text-gray-600 hover:text-brand-navy">
          Cancel
        </Link>
        {step > 1 && (
          <button
            type="button"
            onClick={onBack}
            className="min-h-[38px] rounded-lg border border-gray-300 bg-white px-4 text-sm font-semibold text-gray-800 hover:bg-gray-50"
          >
            Back
          </button>
        )}
        {!last && (
          <button
            type="button"
            onClick={onNext}
            className="min-h-[38px] rounded-lg bg-brand-orange px-5 text-sm font-bold text-brand-navy hover:bg-brand-orange-dark"
          >
            Next
          </button>
        )}
        {showSave && submitButton}
      </div>
    </div>
  );
}
