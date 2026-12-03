// =============================================================================
// FILE: apps/web/src/components/owner/FormCard.js   (Week 30 Day 3, Batch 4c-3b)
// =============================================================================
//
// WHY THIS FILE EXISTS
//   The Add/Edit product screen is made of numbered cards: "1. Photo", "2. About the
//   product", "3. Sizes, colours and stock", "4. Who can see it", "5. How it will look".
//   Every card has the same white box, the same heading style and one of three outline
//   colours. This file is that box, written once.
//
// WHY IMPORTANT
//   DRY: if the owner's cards need a new corner radius or heading size, it changes here and
//   every card follows. It also holds the ONE piece of phone logic for the cards: on a
//   phone the form is a step-by-step wizard, so only the current card is shown.
//
// DANGER
//   1. On a phone, a card that is not the current step is HIDDEN with CSS (hidden), not
//      removed. Its inputs stay in the page, so their values and errors are kept while the
//      owner moves between steps. Do not replace this with `if (!show) return null`: that
//      would throw away what she typed.
//   2. The heading carries the number ("3. Sizes ..."). Screen readers read it, so keep it.
//
// WHAT IT SOLVES
//   <FormCard number={3} title="Sizes, colours and stock" tone="orange" showOnPhone={step === 3}>
//     ...the card's content...
//   </FormCard>
//
// SYSTEM DESIGN PRINCIPLE
//   A "presentational" component: it draws a box and decides nothing about the form.
//   The form (ProductForm.js) owns the state and tells each card whether to show on a phone.
//
// RULES
//   1. tone: 'plain' (thin grey outline), 'orange' (the sizes card) or 'navy' (cards 4 and 5),
//      exactly as in the approved design (mockup 1F).
//   2. showOnPhone: true shows the card on every screen. false shows it only from the `lg`
//      breakpoint up (a computer), because a computer shows ALL cards at once.
//   3. Colours come from the brand set in tailwind.config.js (brand-orange, brand-navy).
//
// PRACTICAL EXAMPLE
//   On a phone at step 3, only the orange sizes card is visible and the progress bar says
//   "Step 3 of 5". On a laptop all five cards are stacked and the step number is ignored.
//
// DECISIONS
//   - The design's blue outline option was dropped: she chose navy and orange.
//   - `id` is "card-<number>" so the form can scroll to a card that has an error.
//
// WHERE USED
//   components/owner/ProductForm.js (five times).
//
// TRADEOFFS
//   + One place for the card look.
//   - Only three tones. A fourth would be one more line in TONES.
//
// HOW TO USE
//   import FormCard from './FormCard';
//
// =============================================================================
// UPDATED (Week 30 Day 5, Product form revamp): THE FOLDING CARD
//   RELATED FILES (added): ProductForm.js (passes the new props), ProductStepTracker.js (the dots), lib/productSteps.js
//   (summaryFor / stepStates give `state` and `summary`), VisibilitySwitches.js (StatusPill goes in `headerRight`).
//   WHAT IS NEW: pass `state` ('current' | 'done' | 'problem' | 'todo') and the card works in ONE-STEP MODE on every
//   screen: the current card is open with an orange outline; the others are folded to one line (number or tick or red !,
//   title, and a `summary` such as "Kitenge dress · KES 1800") and tapping a folded card calls `onOpen`.
//   WHY: the owner asked for the same look as the Products and Orders pages: rounded cards, a peach number that becomes
//   an orange tick. One step at a time keeps long forms calm.
//   DANGER: a folded card's body is HIDDEN with CSS, never removed, so typed values and errors survive (same rule as before).
//   `state` left out = the old behaviour (tone + showOnPhone), so nothing else that uses FormCard changes.
//   HOW TO USE: <FormCard number={2} title="About the product" state="done" summary="Kitenge dress" onOpen={() => goTo(2)}>...</FormCard>
// =============================================================================
// PIECE BY PIECE
//   TONES             = THE THREE FRAMES: thin grey, thick orange, thick navy.
//   showOnPhone       = THE PAGE OF THE BOOK THAT IS OPEN: only that page shows on a phone.
//   hidden lg:block   = "HIDDEN, UNLESS THE SCREEN IS BIG": a laptop shows every page at once.
// =============================================================================

// Outline per tone. Tailwind needs the full class names written out (it cannot build them).
const TONES = {
  plain: 'border border-gray-200',
  orange: 'border border-brand-orange',
  navy: 'border border-brand-navy',
};

// (Day 5) One-step mode pieces. CARD_BORDER = the outline per state; the number circle changes with the state.
const CARD_BORDER = {
  current: 'border border-brand-orange',
  problem: 'border border-red-600',
  done: 'border border-gray-200',
  todo: 'border border-gray-200 opacity-80',
};

// A small white tick (SVG, no icon library). aria-hidden: the card title already says what it is.
function TickIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M5 12l5 5L20 7" />
    </svg>
  );
}

export default function FormCard({
  number,
  title,
  tone = 'plain',
  showOnPhone = true,
  className = '',
  children,
  state,
  summary = '',
  onOpen,
  headerRight = null,
}) {
  // ONE-STEP MODE (Day 5): used whenever the form passes `state`.
  if (state) {
    const open = state === 'current';
    const circle =
      state === 'problem' ? 'bg-red-600 text-white' : state === 'done' ? 'bg-brand-orange text-white' : 'bg-orange-100 text-orange-800';
    return (
      <section id={`card-${number}`} aria-labelledby={`card-${number}-title`} className={`min-w-0 rounded-2xl bg-white p-4 shadow-sm ${CARD_BORDER[state]} ${className}`}>
        {/* The header: for a folded card it is one big button that opens the card. */}
        <div className={`flex items-center gap-3 ${open ? 'mb-4' : ''}`}>
          {open ? (
            <>
              <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-sm font-bold ${circle}`}>{number}</span>
              <h2 id={`card-${number}-title`} className="font-display text-base font-bold text-brand-navy">{title}</h2>
              <span className="ml-auto">{headerRight}</span>
            </>
          ) : (
            <button type="button" onClick={onOpen} className="flex w-full min-w-0 items-center gap-3 text-left" aria-label={`Open step ${number}: ${title}`}>
              <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-sm font-bold ${circle}`}>
                {state === 'done' ? <TickIcon /> : state === 'problem' ? '!' : number}
              </span>
              <span id={`card-${number}-title`} className="font-display text-base font-bold text-brand-navy">{title}</span>
              <span className={`ml-auto min-w-0 truncate text-sm ${state === 'problem' ? 'font-semibold text-red-700' : 'text-gray-600'}`}>{summary}</span>
            </button>
          )}
        </div>
        {/* Hidden with CSS when folded (not removed): typed values and errors are kept. */}
        <div className={open ? 'block' : 'hidden'}>{children}</div>
      </section>
    );
  }

  return (
    <section
      id={`card-${number}`}
      aria-labelledby={`card-${number}-title`}
      // `block` shows the card; `hidden lg:block` hides it on a phone but shows it on a computer.
      className={`min-w-0 rounded-xl bg-white p-4 ${TONES[tone] ?? TONES.plain} ${
        showOnPhone ? 'block' : 'hidden lg:block'
      } ${className}`}
    >
      <h2 id={`card-${number}-title`} className="mb-3 font-display text-base font-bold text-brand-navy">
        {number}. {title}
      </h2>
      {children}
    </section>
  );
}
