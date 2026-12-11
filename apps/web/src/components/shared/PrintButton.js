// =============================================================================
// FILE: apps/web/src/components/shared/PrintButton.js   (Week 31 Day 5, a button that opens the print window)
// =============================================================================
//
// RELATED FILES
//
//   apps/web/docs/src/components/shared/PrintButton.md  .. the guide for this file
//   apps/web/src/app/print/poster/page.js  .. the poster page uses it
//   apps/web/tests/posterWiring.test.mjs  .. checks it is a client component that calls window.print
//
// -----------------------------------------------------------------------------
//
// WHY THIS FILE EXISTS
//
//   A server page cannot call window.print(), because that only exists in the browser. This tiny client component is the one place that does. Real life: the poster page stays a fast server page and only this button needs the browser.
//
// -----------------------------------------------------------------------------
//
// WHY IMPORTANT
//
//   Printing is the whole purpose of the poster page. Keeping the browser-only part tiny keeps the rest of the page on the server, where it can read the shop and draw the codes.
//
// -----------------------------------------------------------------------------
//
// DANGER
//
//   If 'use client' is removed, Next.js fails the build ('onClick cannot be passed to a server component') and the print page will not open. If the button is made type submit inside a form, it could send a form instead of printing.
//
// -----------------------------------------------------------------------------
//
// WHAT IT SOLVES
//
//   Real life: a Save as PDF choice is also in the print window, so a seller with no printer can still send the poster to a print shop on WhatsApp.
//
// -----------------------------------------------------------------------------
//
// SYSTEM DESIGN
//
//   Layer: component (client).
//
//   Flow: Seller taps the button -> window.print() -> the browser applies the @media print rules (PRINT_CSS) -> print window.
//
//   Layer: component (client).
//
//   Takes in: label, className. Gives out: one button. Must never fetch data or hold state.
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
//   1. type is button, so it never submits a form.
//
//   2. It has no state, so no hook is needed (a hook is only created when two components share behaviour).
//
//   3. The default look is the shared neutral button (buttonStyles.js), never a copy of its classes.
//
// -----------------------------------------------------------------------------
//
// WHY IT IS USED
//
//   Used by app/print/poster/page.js.
//
// -----------------------------------------------------------------------------
//
// PRACTICAL EXAMPLE
//
//   <PrintButton label="Print poster" /> in the page header area. It is hidden when printing because its parent has print:hidden.
//
// -----------------------------------------------------------------------------
//
// DECISIONS
//
//   A plain function call versus a hook: one line used in one place does not earn a hook (your rule: hooks only when two or more components share behaviour). A link to a PDF would need a PDF library; the browser print window already supports Save as PDF.
//
// -----------------------------------------------------------------------------
//
// WHERE USED
//
//   app/print/poster/page.js.
//
// -----------------------------------------------------------------------------
//
// TRADEOFFS
//
//   Gain: tiny and reliable. Cost: the look of the print window belongs to the browser. Change when: you want a server-made PDF to share on WhatsApp.
//
// -----------------------------------------------------------------------------
//
// HOW TO USE
//
//   1. import PrintButton from '../../../components/shared/PrintButton';
//
//   2. <PrintButton label="Print poster" />
//   Copyable example for a receipt page: <PrintButton label="Print receipt" />
//
// -----------------------------------------------------------------------------
//
// REUSE IN FUTURE PROJECTS
//
//   1. Receipt page in a shop app: add the button next to the order, hide the page chrome with print:hidden.
//
//   2. School report card: the same button above a report that is styled for A4.
//
//   Copy checklist: copy PrintButton.js only; no package needed; first test: node --test tests/posterWiring.test.mjs. Rahisisha-specific: the wording and brand colours. General: the structure.
//
// -----------------------------------------------------------------------------
//
// WHEN SOMETHING GOES WRONG
//
//   Symptom: build error about onClick. Cause: 'use client' was deleted. Fix: put it back at the very top.
//   Symptom: tapping does nothing on a phone. Cause: some in-app browsers block printing. Fix: open the page in Chrome or Safari.
//
// -----------------------------------------------------------------------------
//
// EXPLAINED PIECE BY PIECE
//
//   One button; its click calls window.print(), which opens the printing window of the browser.
//
// =============================================================================
'use client';

// PrintButton = a button that opens the browser's print window.
//   label     = the words on the button.
//   className = optional classes; the default is the shared "neutral" button look (buttonStyles.js), the same as Copy and Open on the shop link card.
// Real life: the seller taps "Print", the print window opens with the poster ready, and they choose their printer or Save as PDF.
import { buttonClass } from '../owner/buttonStyles';

export default function PrintButton({ label = 'Print', className = buttonClass('neutral') }) {
  return (
    <button type="button" onClick={() => window.print()} className={className}>
      {label}
    </button>
  );
}
