// =============================================================================
// FILE: apps/web/src/components/owner/optionParts.js   (Week 30 Day 3, Batch 4c-4)
// =============================================================================
//
// RELATED FILES
//   - apps/web/docs/src/components/owner/optionParts.md ........ this file's guide
//   - apps/web/src/components/owner/OptionsBuilder.js .......... uses every part here
//   - apps/web/src/components/owner/SizesTable.js .............. uses StepTitle, ChoiceCard and StatusChip
//   - apps/web/src/lib/sizesTable.js ........................... rowStatus gives the chip its words and tone
//
// UPDATED (Week 30 Day 5, Product form revamp): RESTYLE ONLY, NO LOGIC
//   StepTitle now shows a peach "Question n" tag instead of a navy number circle, and ChoiceCard uses a lighter 2px grey
//   outline (orange when chosen) so the stock card matches the Products and Orders pages. Nothing else changed.
//
// WHY THIS FILE EXISTS
//   Four small pieces of drawing were needed by BOTH the card (SizesTable.js) and the tap screen
//   (OptionsBuilder.js): the numbered step heading, the big "tap this box" card, the little tap
//   button, and the status chip ("In stock" / "Only 2 left" / "Sold out"). They live here so the look
//   changes in ONE place and applies everywhere.
//
// WHY IMPORTANT
//   A step heading that looks different in two places makes the form feel unfinished. The status chip's
//   colours must also match what buyers see; one definition keeps them honest.
//
// DANGER
//   1. These are DRAWING ONLY. No rules, no state, no saving. If you add a rule here it will not be tested.
//   2. Colour is never the only signal: every part has words or a tick as well.
//   3. Changing a class here changes every screen that uses it (that is the point). Look at the card
//      and the tap screen after any edit.
//
// WHAT IT SOLVES
//   Real life: you decide the step circles should be orange instead of navy. You change one line in
//   StepTitle and every numbered step in the product form changes.
//
// SYSTEM DESIGN
//   Layer: component (shared presentational parts for the owner area).
//   SizesTable / OptionsBuilder -> THIS FILE (draw only).
//   In: props only. Out: markup. Must never: hold state, import lib rules other than types of words.
//
// SYSTEM DESIGN PRINCIPLE
//   - DRY and single source of truth for the look.
//   - Separation of concerns: looks here, rules in lib/, wiring in hooks/.
//   - Accessibility: aria-pressed on every tap box, real headings.
//
// RULES
//   1. Tap and ChoiceCard are buttons with aria-pressed (on = ticked).
//   2. StatusChip takes the object rowStatus() returns ({ tone, text }).
//   3. Tones are only ok, low, out.
//
// WHY IT IS USED
//   Without it each screen would carry its own copy of these classes (it did, for the chip, before).
//
// PRACTICAL EXAMPLE
//   <StepTitle n={2}>What do buyers choose between?</StepTitle>
//   <Tap on={picked} title="S" sub="Small" onClick={...} />
//   <StatusChip status={rowStatus(row)} />
//
// DECISIONS (and what we rejected)
//   - Plain functions in one file, not one file per part: each is tiny and they change together.
//   - Rejected: a UI library for four parts.
//
// WHERE USED
//   components/owner/OptionsBuilder.js, components/owner/SizesTable.js.
//
// TRADEOFFS
//   + One look.   - Edits touch several screens at once, so check them all.
//
// HOW TO USE
//   import { StepTitle, Tap, ChoiceCard, StatusChip } from './optionParts';
//
// REUSE IN FUTURE PROJECTS
//   1. A salon booking app: Tap = a service-length box, StatusChip = "Fully booked".
//   2. A farm marketplace: ChoiceCard = "Fresh produce / Dried goods", StatusChip = "Few crates left".
//   Copy this file; change the Tailwind colour names (brand-orange, brand-navy) to your brand.
//
// WHEN SOMETHING GOES WRONG
//   - A box looks ticked but is not: check aria-pressed and the `on` prop you pass.
//   - No colour on a chip: tone is not ok, low or out (rowStatus returns null while stock is blank, and StatusChip draws nothing).
// =============================================================================
//
// EXPLAINED PIECE BY PIECE
//   StepTitle  = THE NUMBER STICKER ON EACH STEP.
//   Tap        = A SMALL TICK BOX YOU PRESS (S, Blue, 1 kg).
//   ChoiceCard = A BIG TICK BOX WITH A SENTENCE AND AN EXAMPLE.
//   StatusChip = THE WORD BUYERS WILL SEE ("Only 2 left").
// =============================================================================

// The colours of the status chip (words are always shown as well).
const CHIP_TONES = {
  ok: 'bg-green-100 text-green-800',
  low: 'bg-amber-100 text-amber-800',
  out: 'bg-red-100 text-red-800',
};

// The numbered heading of a step: a navy circle with the number, then the words.
export function StepTitle({ n, children }) {
  return (
    <h3 className="flex flex-wrap items-center gap-2 text-sm font-bold text-gray-900">
      {/* (Day 5 restyle, logic untouched) the number is now a peach "Question n" tag, as in the approved design. */}
      <span className="shrink-0 rounded-full bg-orange-100 px-3 py-1 text-sm font-bold text-orange-800">
        Question {n}
      </span>
      {children}
    </h3>
  );
}

// A small tick box: the title, an optional meaning under it, and an optional colour dot.
export function Tap({ on, onClick, disabled, title, sub, dot, wide }) {
  return (
    <button
      type="button"
      aria-pressed={on}
      onClick={onClick}
      disabled={disabled}
      className={`flex min-h-[40px] flex-col items-center justify-center rounded-xl border px-3 py-2 text-center transition-colors ${
        wide ? 'min-w-[110px]' : 'min-w-[84px]'
      } ${on ? 'border-brand-orange bg-orange-50' : 'border-gray-400 bg-white hover:bg-gray-50'} disabled:cursor-not-allowed disabled:opacity-60`}
    >
      <span className="flex items-center gap-1.5 text-sm font-bold text-gray-900">
        {dot && (
          <span aria-hidden="true" className="inline-block h-3.5 w-3.5 rounded-full border border-gray-500" style={{ background: dot }} />
        )}
        {on ? '✓ ' : ''}
        {title}
      </span>
      {sub ? <span className="text-xs text-gray-600">{sub}</span> : null}
    </button>
  );
}

// A big tick box: title, a sentence, an optional example and an optional "Tap here..." tag.
// `tagged` shows the "Tap here if this is your product" / "Chosen" tag (used by step 1).
export function ChoiceCard({ on, onClick, disabled, title, text, example, tagged }) {
  return (
    <button
      type="button"
      aria-pressed={on}
      onClick={onClick}
      disabled={disabled}
      className={`flex flex-col gap-1.5 rounded-2xl border p-3 text-left transition-colors ${
        tagged ? 'min-h-[150px]' : ''
      } ${on ? 'border-brand-orange bg-orange-50' : 'border-gray-200 bg-white hover:bg-gray-50'} disabled:opacity-60`}
    >
      <span className="text-sm font-bold text-gray-900">{!tagged && on ? '✓ ' : ''}{title}</span>
      {text ? <span className="text-sm leading-relaxed text-gray-700">{text}</span> : null}
      {example ? <span className="text-sm text-gray-600">{tagged ? <strong>Example: </strong> : null}{example}</span> : null}
      {tagged && (
        <span
          className={`mt-auto inline-block self-start rounded-full px-3 py-1.5 text-sm font-bold ${
            on ? 'bg-brand-navy text-white' : 'border border-brand-navy bg-white text-brand-navy'
          }`}
        >
          {on ? '✓ Chosen' : 'Tap here if this is your product'}
        </span>
      )}
    </button>
  );
}

// The word buyers will see for a row. `status` is what rowStatus() returns, or null (draws nothing).
export function StatusChip({ status }) {
  if (!status) return null;
  return (
    <span className={`whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold ${CHIP_TONES[status.tone]}`}>
      {status.text}
    </span>
  );
}
