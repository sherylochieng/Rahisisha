// =============================================================================
// FILE: apps/web/src/components/owner/SizeNudge.js   (Week 30 Day 5, Product form revamp)
// =============================================================================
//
// RELATED FILES
//   apps/web/docs/src/components/owner/SizeNudge.md ... its guide
//   apps/web/src/components/owner/SizesTable.js ..... shows it under the two big cards
//   apps/web/src/lib/stockNudge.js .................. decides when it appears
//   apps/web/src/components/owner/ProductForm.js .... remembers the answer (nudge === 'yes')
//
// WHY THIS FILE EXISTS
//   The small peach question 'Most dresses come in sizes. Is this one really just one thing?' with two answers: Yes, just one thing / No, add sizes.
//
// WHY IMPORTANT
//   It catches the most expensive mistake in the stock card: tapping 'One kind only' for something that has sizes.
//
// DANGER
//   1. It must offer an exit ('Yes') so the owner is never stuck. 2. 'No, add sizes' must switch the card to Different choices. 3. Only render it when stockNudge.nudgePending() is true.
//
// WHAT IT SOLVES
//   Amina picks 'One kind only' for a Kitenge dress. This box appears; she taps 'No, add sizes' and the sizes questions open.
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
//   Props: onYes(), onNo().
//
// WHY IT IS USED
//   Without it the look would be copied into ProductForm, which is already long.
//
// PRACTICAL EXAMPLE
//   {nudgeOpen && <SizeNudge onYes={onNudgeYes} onNo={() => chooseKind(true)} />}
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
//   (a) Farm app 'Sold by the tray?'. (b) Salon 'Fixed price?'. Copy this file + stockNudge.js. First check: pick One kind only with 'dress' in the name.
//
// REUSE IN FUTURE PROJECTS
//   SizeNudge.js0
//
// WHEN SOMETHING GOES WRONG
//   SizeNudge.js1
// =============================================================================

// =============================================================================
// EXPLAINED PIECE BY PIECE
//   the two buttons = THE TWO ANSWERS.  Yes = KEEP "ONE KIND ONLY".  No = SWITCH TO "DIFFERENT CHOICES".
// =============================================================================

export default function SizeNudge({ onYes, onNo }) {
  return (
    <div role="group" aria-label="Does this product have sizes?" className="flex flex-col gap-3 rounded-xl border border-orange-300 bg-orange-50 p-4 sm:flex-row sm:items-center">
      <p className="flex-1 text-sm font-semibold text-orange-950">
        Most dresses and shoes come in sizes. Is this one really just one thing?
      </p>
      <div className="flex gap-2">
        <button type="button" onClick={onYes} className="min-h-[38px] rounded-lg bg-brand-navy px-4 text-sm font-semibold text-white">
          Yes, just one thing
        </button>
        <button type="button" onClick={onNo} className="min-h-[38px] rounded-lg border border-gray-300 bg-white px-4 text-sm font-semibold text-gray-800">
          No, add sizes
        </button>
      </div>
    </div>
  );
}
