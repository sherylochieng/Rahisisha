// =============================================================================
// FILE: apps/web/src/components/owner/ReadyChecklist.js   (Week 30 Day 5, Product form revamp)
// =============================================================================
//
// RELATED FILES
//   apps/web/docs/src/components/owner/ReadyChecklist.md ... its guide
//   apps/web/src/components/owner/ProductForm.js .... renders it on step 5 and handles onFix
//   apps/web/src/lib/readyChecklist.js .............. builds the items this draws
//   apps/web/src/components/owner/ProductPreview.js . the 'How buyers see it' card beside it
//
// WHY THIS FILE EXISTS
//   The right half of step 5: 'Ready to add?', one line saying how many things to look at, and a row per item (photo, name and price, category, stock, who can see it) with a tick or an orange warning and a Fix button.
//
// WHY IMPORTANT
//   It tells the owner what a buyer or the marketplace will miss BEFORE she presses Add, and takes her straight to the right step.
//
// DANGER
//   1. It only displays; warnings never block saving. 2. The Fix button calls onFix(step): the form must really move to that step. 3. Warnings use orange (not red): red is reserved for the tracker's real problems.
//
// WHAT IT SOLVES
//   No photo: the row says 'No photo yet (needed for the marketplace)' with [Fix]. One tap and she is on the Photos card.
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
//   1. result = readyChecklist() output { items, line }. 2. onFix(stepNumber).
//
// WHY IT IS USED
//   Without it the look would be copied into ProductForm, which is already long.
//
// PRACTICAL EXAMPLE
//   <ReadyChecklist result={checklist} onFix={goTo} />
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
//   (a) Salon app 'Ready to publish?'. (b) Farm marketplace. Copy this file and readyChecklist.js. First check: remove the photo and see the orange line.
//
// REUSE IN FUTURE PROJECTS
//   ReadyChecklist.js0
//
// WHEN SOMETHING GOES WRONG
//   ReadyChecklist.js1
// =============================================================================

// =============================================================================
// EXPLAINED PIECE BY PIECE
//   result.items = THE FIVE ROWS.   ok = TICK OR WARNING.   Fix = JUMPS BACK TO THE RIGHT STEP.
// =============================================================================

function Tick() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M5 12l5 5L20 7" />
    </svg>
  );
}

export default function ReadyChecklist({ result, onFix }) {
  return (
    <div className="flex flex-col gap-2">
      <h3 className="font-display text-base font-bold text-brand-navy">Ready to add?</h3>
      <p className="text-sm text-gray-600" aria-live="polite">{result.line}</p>
      <ul className="flex flex-col gap-2">
        {result.items.map((item) => (
          <li
            key={item.key}
            className={`flex items-center gap-3 rounded-xl border p-3 ${item.ok ? 'border-gray-200 bg-white' : 'border-orange-300 bg-orange-50'}`}
          >
            <span className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-sm font-bold text-white ${item.ok ? 'bg-brand-orange' : 'bg-orange-600'}`}>
              {item.ok ? <Tick /> : '!'}
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-sm font-semibold text-gray-900">{item.label}</span>
              <span className="block text-xs text-gray-600">{item.note}</span>
            </span>
            {!item.ok && (
              <button
                type="button"
                onClick={() => onFix(item.fixStep)}
                className="min-h-[36px] shrink-0 rounded-lg border border-gray-300 bg-white px-3 text-xs font-semibold text-gray-800 hover:bg-gray-50"
              >
                Fix
              </button>
            )}
          </li>
        ))}
      </ul>
      <p className="mt-1 rounded-xl border border-orange-200 bg-orange-50 px-3 py-2 text-sm text-orange-900">
        Want to sell on WhatsApp? Add the product first. Then open it on the Products page and tap Copy link or Share on WhatsApp. The link needs the product to be saved first.
      </p>
    </div>
  );
}
