// =============================================================================
// FILE: apps/web/src/components/owner/ProductStepTracker.js   (Week 30 Day 5, Product form revamp)
// =============================================================================
//
// RELATED FILES
//   apps/web/docs/src/components/owner/ProductStepTracker.md ... its guide
//   apps/web/src/components/owner/ProductForm.js .... renders it and owns the steps
//   apps/web/src/lib/productSteps.js ................ stepStates() makes the dots this draws
//   apps/web/src/components/owner/FormCard.js ....... the cards the dots point at
//
// WHY THIS FILE EXISTS
//   The pinned row of five dots at the top of the Add/Edit product screen: orange ticks for finished steps, a red ! (with words) for a step that needs fixing, the current step, and the steps still to come.
//
// WHY IMPORTANT
//   It is the owner's map of the form. She always sees where she is and which step needs her.
//
// DANGER
//   1. It is sticky; a parent with overflow hidden would break that. 2. Every dot is a real <button> so keyboard and screen reader users can jump. 3. Never decide colours from raw form values here; read the state from lib/productSteps.js.
//
// WHAT IT SOLVES
//   Amina on step 4 sees About in red: 'About: price missing'. One tap and she is back on the price box.
//
// SYSTEM DESIGN
//   Layer: presentational component. Flow: ProductForm (state) -> lib decision -> this component -> the owner's screen;
//   taps go back up through the props. Must never call the API or keep form data of its own.
//   Scale: five small elements; no cost at 10,000 shops (it runs in one browser).
//
// SYSTEM DESIGN PRINCIPLE
//   Thin component, decisions in lib files (functional core, imperative shell); single source of truth in ProductForm.
//
// RULES
//   1. Props: steps = stepStates() result; onGo(n) = go to that step; current = number. 2. Phone: only the current label shows plus a line 'Step 3 of 5: Add stock'; a red step shows its words as well.
//
// WHY IT IS USED
//   Without it the look would be copied into ProductForm, which is already long.
//
// PRACTICAL EXAMPLE
//   Pinned under the page title. Tap 'About' and the form jumps to step 2.
//
// DECISIONS
//   Plain Tailwind classes from the brand set (brand-orange, brand-navy), real <button>s for keyboard use, no icon library
//   (small inline SVG) so nothing extra loads.
//
// WHERE USED
//   components/owner/ProductForm.js
//
// TRADEOFFS
//   + Reusable and testable by eye. - Colours are Tailwind class names, not tokens.
//
// HOW TO USE
//   import ProductStepTracker from './ProductStepTracker'; <ProductStepTracker steps={dots} current={step} onGo={goTo} />
//
// REUSE IN FUTURE PROJECTS
//   ProductStepTracker.js0
//
// WHEN SOMETHING GOES WRONG
//   ProductStepTracker.js1
// =============================================================================

// =============================================================================
// EXPLAINED PIECE BY PIECE
//   Tick           = THE LITTLE WHITE CHECK MARK IN A FINISHED DOT.
//   DOT_STYLES     = THE COLOUR OF EACH STATE (done orange, problem red, current outlined, todo grey).
//   <button>       = ONE DOT; TAPPING IT CALLS onGo(n).
//   the lines      = THE CONNECTORS; ORANGE UP TO THE CURRENT STEP.
// =============================================================================

// A white tick drawn as SVG (no icon library needed). aria-hidden: the button's label already says the step.
function Tick() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M5 12l5 5L20 7" />
    </svg>
  );
}

// Circle colours per state. Tailwind needs the full class names written out.
const DOT_STYLES = {
  done: 'border-brand-orange bg-brand-orange text-white',
  current: 'border-brand-navy bg-orange-50 text-brand-navy',
  problem: 'border-red-600 bg-red-50 text-red-700',
  todo: 'border-gray-200 bg-white text-gray-600',
};
const LABEL_STYLES = {
  done: 'text-orange-800',
  current: 'text-brand-navy',
  problem: 'text-red-700',
  todo: 'text-gray-600',
};

export default function ProductStepTracker({ steps, current, onGo }) {
  const now = steps.find((s) => s.n === current);
  const bad = steps.find((s) => s.state === 'problem');

  return (
    <nav
      aria-label="Product steps"
      className="sticky top-0 z-20 -mx-4 border-b border-gray-200 bg-gray-50 px-4 pb-3 pt-3 sm:-mx-8 sm:px-8"
    >
      <ol className="flex items-start">
        {steps.map((s, i) => (
          <li key={s.n} className="flex flex-1 items-start last:flex-none">
            <button
              type="button"
              onClick={() => onGo(s.n)}
              aria-current={s.n === current ? 'step' : undefined}
              aria-label={`Step ${s.n}: ${s.label}${s.state === 'problem' ? `, needs fixing: ${s.note}` : s.state === 'done' ? ', done' : ''}`}
              className="flex min-w-[44px] flex-col items-center gap-1.5 text-center"
            >
              <span className={`flex h-8 w-8 items-center justify-center rounded-full border text-[13px] font-bold ${DOT_STYLES[s.state]}`}>
                {s.state === 'done' ? <Tick /> : s.state === 'problem' ? '!' : s.n}
              </span>
              {/* Labels: shown from the sm breakpoint up; on a phone only the current one, to save space. */}
              <span className={`${s.n === current ? 'block' : 'hidden sm:block'} max-w-[110px] text-[11px] font-semibold leading-tight ${LABEL_STYLES[s.state]}`}>
                {s.state === 'problem' ? s.note : s.label}
              </span>
            </button>
            {/* The connector to the next dot (not after the last one). */}
            {i < steps.length - 1 && (
              <span aria-hidden="true" className={`mx-1 mt-4 h-px flex-1 ${s.n < current ? 'bg-brand-orange' : 'bg-gray-200'}`} />
            )}
          </li>
        ))}
      </ol>
      {/* PHONE: one line that always says where we are, and what to fix. */}
      <p className="mt-2 text-sm text-gray-600 sm:hidden" aria-live="polite">
        Step {current} of {steps.length}: <span className="font-semibold text-brand-navy">{now?.label}</span>
        {bad ? <span className="font-semibold text-red-700"> {"\u2013"} {bad.note}</span> : null}
      </p>
    </nav>
  );
}
