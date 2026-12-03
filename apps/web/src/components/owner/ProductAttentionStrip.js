// =============================================================================
// FILE: apps/web/src/components/owner/ProductAttentionStrip.js   (Week 30 Day 5, Products page revamp, batch A)
// =============================================================================
//
// RELATED FILES
//   apps/web/docs/src/components/owner/ProductAttentionStrip.md   its guide
//   apps/web/src/lib/productAttention.js   attentionFor(): decides the words, button, colour and action of the strip
//   apps/web/src/components/owner/ProductRow.js   the product card; it places this strip at its top and wires the button
//   apps/web/src/components/owner/AttentionBox.js   the summary box at the top of the page (counts the same problems)
//   apps/web/src/hooks/useQuickStock.js   what "Restock" and "Count stock" open (the stock panel on the card)
//   apps/web/src/hooks/useProductSwitch.js   what "Show it" flips (the Visible to buyers switch)
//
// WHY THIS FILE EXISTS
//   The warning band across the top of a product card: "Running low: 2 in stock  [Restock]". It makes the products
//   that need the owner stand out inside a long list.
//
// WHY IMPORTANT
//   The summary box says "1 product is running low" but not which one. This strip is the answer, on the card itself,
//   with the fix one tap away.
//
// DANGER
//   1. It only DRAWS and calls onAction. What the button does (open stock panel or flip the switch) is decided by
//      ProductRow, which owns the hooks.
//   2. Colours must keep meaning: red = sold out, orange = needs a stock action, grey = information. Do not reuse them.
//   3. The button must be disabled while a save is running (busy), or a double tap would send two saves.
//
// WHAT IT SOLVES
//   Real life: Amina scrolls, sees one orange band, taps Restock, enters 20, and the band disappears.
//
// SYSTEM DESIGN
//   Layer: component, presentational. Flow: ProductRow -> attentionFor(view) -> <ProductAttentionStrip attention ... /> -> a band.
//   In:    attention ({ tone, text, button, action } from lib/productAttention.js), onAction (click handler), busy, open.
//   Out:   a band with an icon, the sentence and one button.
//   Must never: decide the sentence, call the API, or hold state.
//   Scale: at most 20 per page (one per card).
//
// SYSTEM DESIGN PRINCIPLE
//   Separation of concerns (words in the lib, looks here, behaviour in ProductRow), DRY (one strip for all four problems),
//   accessibility (role="status"-free plain text plus a real button with aria-expanded for the stock panel).
//
// RULES
//   1. One strip per card; the parent decides whether to draw it.
//   2. tone picks the colours from TONES below; an unknown tone falls back to grey.
//   3. When the action opens the stock panel and the panel is open, the button says "Close" so it can be closed again.
//
// WHY IT IS USED
//   Drawn at the top of ProductRow whenever attentionFor() returns something.
//
// PRACTICAL EXAMPLE
//   <ProductAttentionStrip attention={attention} busy={visible.busy} open={quick.open}
//                          onAction={attention.action === 'visible' ? visible.toggle : quick.toggle} />
//
// DECISIONS
//   - The strip is separate from ProductRow so ProductRow stays readable and the strip can be reused on other cards later.
//   - The button is small (not the 150px card buttons): the strip is a hint, not a second toolbar.
//
// WHERE USED
//   apps/web/src/components/owner/ProductRow.js.
//
// TRADEOFFS
//   + Obvious and quick. - One more element on a problem card (intended).
//
// HOW TO USE
//   Pass the object from attentionFor() and a click handler. Example in PRACTICAL EXAMPLE above.
//
// REUSE IN FUTURE PROJECTS
//   (a) A salon app booking card: an orange band "Not confirmed [Send reminder]".
//   (b) A school fee tracker pupil card: a red band "Overdue 30 days [Send WhatsApp]".
//   Copy the file, keep TONES, change nothing else. Specific to Rahisisha: nothing; the component is general.
//
// WHEN SOMETHING GOES WRONG
//   - The strip is the wrong colour: the tone value from attentionFor (productAttention.js).
//   - The button does nothing: ProductRow passed the wrong onAction (check attention.action in ProductRow).
//   - The icon is missing: the Tabler icon font did not load; the words still show.
// =============================================================================
//
// EXPLAINED PIECE BY PIECE (simple words, real life)
//   PIECE 1  TONES / ICONS   the colours and icon for each kind of warning (red, orange, grey).
//   PIECE 2  ProductAttentionStrip   the band: icon, sentence, one button.

// GOES WRONG: a tone that is not in TONES would crash the band; the component falls back to grey for that reason.
//   Real life: a future 'blue' tone added in the lib but forgotten here must still draw something readable.
// PIECE 1: colours for the band and its button. The band and the button share a tone family so they look like one piece.
const TONES = {
  red: { band: 'bg-red-100 text-red-800', button: 'bg-brand-navy text-white hover:bg-brand-navy-light border-brand-navy' },
  orange: { band: 'bg-orange-100 text-orange-900', button: 'bg-brand-navy text-white hover:bg-brand-navy-light border-brand-navy' },
  grey: { band: 'bg-gray-100 text-gray-700', button: 'bg-white text-brand-navy hover:bg-gray-50 border-gray-300' },
};

// The icon: a triangle for "look at this", a crossed eye for hidden. Tabler outline icons, same set as the Orders page.
const ICONS = { red: 'ti-alert-octagon', orange: 'ti-alert-triangle', grey: 'ti-eye-off' };

// GOES WRONG: if disabled={busy} is removed, a double tap on Show it sends two saves and the switch can flip back.
//   If aria-expanded is removed, a screen reader cannot tell the stock panel is open. Real life: Amina taps Restock; the band's
//   button turns into Close while the stock panel is open under the card.
// PIECE 2: the band.
//   attention.action === 'stock' opens the stock panel; while it is open the button says Close (aria-expanded tells
//   screen readers the same). For 'visible' the button just flips the switch, so there is no open state.
export default function ProductAttentionStrip({ attention, onAction, busy = false, open = false }) {
  const tone = TONES[attention.tone] ? attention.tone : 'grey';
  const opensPanel = attention.action === 'stock';

  return (
    <div className={`flex flex-wrap items-center justify-between gap-2 px-4 py-2 text-sm ${TONES[tone].band}`}>
      <span className="flex min-w-0 items-center gap-2 font-medium">
        <i className={`ti ${ICONS[tone]} text-base`} aria-hidden="true" />
        <span>{attention.text}</span>
      </span>
      <button
        type="button"
        onClick={onAction}
        disabled={busy}
        aria-expanded={opensPanel ? open : undefined}
        className={`inline-flex h-8 shrink-0 items-center rounded-lg border px-3 text-[13px] font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-60 ${TONES[tone].button}`}
      >
        {opensPanel && open ? 'Close' : attention.button}
      </button>
    </div>
  );
}
