'use client';

/**
 * FILE: apps/web/src/components/shared/OpenPanel.js   (Week 30 Day 5, shared UI kit v1 + Batch C1c web)
 *
 * RELATED FILES:
 *  - apps/web/docs/src/components/shared/OpenPanel.md : the guide for this file.
 *  - apps/web/src/lib/theme.js : the recipes (THEME) this component is built from.
 *  - apps/web/docs/src/lib/theme.md : the guide for those recipes.
 *  - apps/web/src/components/owner/UpdateStockPanel.js, CountStockPanel.js, StockHistory.js : the three panels that sit inside it.
 *  - apps/web/src/components/shared/ListCard.js : the card the panel opens inside.
 *
 * WHY THIS FILE EXISTS: every panel that opens under a row (Update stock, Count stock, History, later Order details)
 *      needs the same frame: a light blue area, a title, an X in the corner, and Esc to close.
 *
 * WHY IMPORTANT: it is the one exit you asked for: X, Cancel and Esc all end up closing the panel the same way.
 *
 * DANGER: onClose must also clear the panel's typed values (the hooks do this in toggle), or an old number appears next
 *      time.
 *
 * WHAT IT SOLVES: "Where do I exit?" The X is always top right and Esc works anywhere inside.
 *
 * SYSTEM DESIGN: layer = component (shared, presentational, tiny keyboard handler). Flow: row -> [OpenPanel(title,
 *      onClose)] -> panel content. In: title, onClose, children. Out: a section. No state of its own.
 *
 * SYSTEM DESIGN PRINCIPLE: DRY (three panels used to repeat the frame); accessibility (labelled region, Esc, close
 *      button label).
 *
 * RULES: colour comes from THEME.panel (light blue, as in the approved mockup; one line to change); X has aria-label "Close"; Esc stops the
 *      event so it does not also close something behind.
 *
 * DECISIONS: the frame lives here and each panel supplies only its content.
 *
 * WHERE USED: UpdateStockPanel, CountStockPanel, StockHistory.
 *
 * TRADEOFFS: every panel gets an X, even a short one; that is what you asked for.
 *
 * HOW TO USE: <OpenPanel title="History: Silk scarf" onClose={history.toggle}>...content...</OpenPanel>
 *
 * REUSE IN FUTURE PROJECTS: 1) A school fee tracker: use it for the fees list the same way, changing only the words you
 *      pass in. 2) A salon booking app: same on the Bookings page. Rahisisha-specific: the brand colours (set in
 *      tailwind.config.js and theme.js). General: all of the structure. Copy checklist: this file, theme.js,
 *      tailwind.config.js brand colours.
 *
 * WHEN SOMETHING GOES WRONG: Esc does nothing -> focus is outside the panel; click inside once. The panel colour is
 *      wrong -> THEME.panel in theme.js.
 *
 * EXPLAINED PIECE BY PIECE: Esc handler, title row with the X, then the content.
 */

import { THEME } from '../../lib/theme';

// OpenPanel: the frame under an open row: light blue, a title, an X, Esc to close.
// Real life: you tap Update stock on a handbag; this frame opens under the card.
export default function OpenPanel({ title, onClose, children }) {
  // Esc anywhere inside the panel closes it (same as the X and Cancel).
  function onKeyDown(event) {
    if (event.key === 'Escape') {
      event.stopPropagation();
      onClose();
    }
  }

  return (
    <section aria-label={title} onKeyDown={onKeyDown} className={`flex flex-col gap-3 p-4 ${THEME.panel}`}>
      {/* Title on the left, X on the right. */}
      <div className="flex items-start justify-between gap-3">
        <h3 className={THEME.panelTitle}>{title}</h3>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close"
          className="-mt-1 inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-xl leading-none text-gray-500 hover:bg-white hover:text-brand-navy"
        >
          &times;
        </button>
      </div>
      {children}
    </section>
  );
}
