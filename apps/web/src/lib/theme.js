/**
 * FILE: apps/web/src/lib/theme.js   (Week 30 Day 5, Batch C1c web: the shared look)
 * ALSO (Week 31 Day 5, plans): notice, outlineButton, ctaButton, ctaButtonOff (one amber note, one header Back button, one full-width orange button and its grey off twin)
 * ALSO (Week 31 Day 4): statTileDashed (a dashed tile for "not set up yet"), used through StatTile tone="dashed" by apps/web/src/components/owner/payments/PaymentsCards.js.
 *
 * RELATED FILES:
 *  - apps/web/docs/src/lib/theme.md : the guide for this file.
 *  - apps/web/tests/theme.test.mjs : checks the sizes and that every value is a real Tailwind class string.
 *  - apps/web/src/components/shared/TagPill.js : uses THEME.statusTag.
 *  - apps/web/src/components/owner/UpdateStockPanel.js, StockRow.js, RecentChanges.js, StockHistory.js : use it for text sizes and the blue panel.
 *  - apps/web/src/app/(authed)/stock/page.js : uses THEME.pill for the filter pills.
 *  - apps/web/src/components/owner/buttonStyles.js : the row buttons (88 x 32) follow THEME.rowButton.
 *  - apps/web/src/components/shared/SectionCard.js : (Week 31 Day 1) uses THEME.sectionCard and THEME.panelTitle for the Overview boxes.
 *  - apps/web/tailwind.config.js : font-sans (Inter) and font-display (Plus Jakarta Sans) come from here.
 *
 * WHY THIS FILE EXISTS: you asked for one look on every dashboard page, taken from the Orders page. Until now each
 *   component wrote its own sizes (text-sm here, text-[13px] there). This file is the single list of those sizes.
 * WHY IMPORTANT: change a size here once and every page that uses it follows. Without it the pages drift apart again.
 * DANGER: Tailwind only creates a class if it can read the full class text in a source file. Every value below is a
 *   COMPLETE string (never built by joining pieces), so Tailwind sees it. Never write `text-${size}` here.
 * WHAT IT SOLVES: "Stock text looks bigger than Orders." Now both read the same THEME.cardName.
 * SYSTEM DESIGN: layer = lib (constants only). Flow: component -> THEME.x -> className -> Tailwind CSS.
 *   In: nothing. Out: strings. It must never import React or read the screen size. One shop or 10,000: no cost.
 *   Place in Rahisisha: the first piece of the shared UI kit; Orders, Overview, Sales, Inbox adopt it page by page, mockup first.
 * SYSTEM DESIGN PRINCIPLE: single source of truth; DRY; design tokens (named sizes instead of loose numbers).
 * (6 Dec, shared kit v1) ADDED: the panel is the touch-of-blue one from the approved mockup (it was briefly light orange on 6 Dec and was put back), the pill is font-medium (as in Orders), and these recipes were added:
 *   card, cardSelected, statTile(+Off/On), pillOff/pillOn, tab(+Off/On), columnBar, and STATUS_TONES. Used by the new shared components in
 *   apps/web/src/components/shared/ (ListCard, StatTile, FilterPills, ColumnHeaderBar, OpenPanel, PageHeader).
 * RULES: page title 24px; stat label 12px grey; stat number 24px bold orange; hints 12px; pills 12px with px-3 py-1.5;
 *   status tags 10px; card name 14px semibold; card meta 12px grey; row buttons 88 x 32 with 12px bold; search 44px tall.
 * DECISIONS: plain class strings instead of a Tailwind plugin or CSS file, so a search for "cardName" finds every use.
 *   StatCard (used by Overview and others) is NOT changed in this batch; it moves to the orange numbers in its own
 *   batch, with a mockup first, because it changes pages you did not ask to change today.
 * WHERE USED: see RELATED FILES.
 * TRADEOFFS: strings are a little long to read; in return there is one place to edit.
 * HOW TO USE: import { THEME } from '../../lib/theme'; <h1 className={THEME.pageTitle}>Stock</h1>
 *   Combine with extra classes using a template string: className={`${THEME.cardMeta} mt-1`}.
 * REUSE IN FUTURE PROJECTS: a school fee tracker or a salon app: copy this file, change the hex colours in
 *   tailwind.config.js (brand-navy, brand-orange) and the sizes follow. Rahisisha-specific: brand colour names.
 *   Copy checklist: theme.js, its test, the two fonts in tailwind.config.js and layout.js.
 * WHEN SOMETHING GOES WRONG: a size does not apply -> the class string was built from pieces (Tailwind could not see it) or
 *   the file is outside tailwind.config.js "content". Look at the browser's Elements panel for the class and compare.
 *
 * EXPLAINED PIECE BY PIECE: each line has a comment saying where it shows up on screen.
 */

export const THEME = {
  // The big title at the top of a page. Example: "Stock" or "Orders".
  pageTitle: 'font-display text-2xl font-bold text-brand-navy',
  // The grey sentence under the title.
  pageSubtitle: 'text-sm text-gray-500',
  // The small grey name above a number card. Example: "Running low".
  statLabel: 'text-xs font-medium text-gray-500',
  // The big number on a card, orange. (Used once StatCard adopts the theme.)
  statNumber: 'text-2xl font-bold text-brand-orange',
  // A tiny helper sentence under a number or a box.
  hint: 'text-xs text-gray-500',
  // The filter pills (All, Running low...). Same 12px words and padding as the Orders pills.
  // (6 Dec) font-medium, not semibold: that is what the real Orders pills use (OrdersFilterBar.js).
  pill: 'shrink-0 rounded-full border px-3 py-1.5 text-xs font-medium active:scale-95',
  // The very small status words inside a card. Example: "Added by you".
  statusTag: 'inline-block whitespace-nowrap rounded-full px-2 py-0.5 text-[10px] font-bold',
  // A card's main name. Example: the product name on a Stock card.
  cardName: 'text-sm font-semibold leading-tight text-brand-navy',
  // A card's small grey line. Example: the SKU under the name.
  cardMeta: 'text-xs text-gray-500',
  // The size and weight of the buttons on a card row. 88 wide and 32 tall.
  rowButton: 'h-8 w-[88px] text-xs font-bold',
  // The search box height (44px).
  searchHeight: 'h-11',
  // The panel that opens under a row (Update stock, Count stock, History): a light BLUE area under the orange open card, exactly as in
  // the mockup you approved. (6 Dec) It was set to light orange by mistake and put back; this one line is the only place that says so.
  panel: 'border-t-2 border-blue-600 bg-blue-50',
  // The title inside such a panel.
  panelTitle: 'font-display text-base font-bold text-brand-navy',
  // A small label above a box. Example: "Why?".
  fieldLabel: 'text-xs font-semibold text-gray-600',
  // A text box or select inside a panel (36px tall, orange border on focus).
  field: 'h-9 rounded-lg border border-gray-300 bg-white px-3 text-sm text-brand-navy focus:border-brand-orange focus:outline-none',

  // ---- (6 Dec, shared kit v1) RECIPES: the whole Orders look as named pieces. Copied from the real Orders code
  // (OrderListCard.js, OrdersFilterBar.js, OrdersOverviewCards.js), which itself comes from the marketplace. ----

  // A list card, resting and hovering. Example: one product on the Stock page, one order on the Orders page.
  card: 'rounded-2xl border border-gray-200 bg-white transition hover:border-gray-300',
  // The same card when it is the open or selected one: orange outline on a light orange fill.
  cardSelected: 'rounded-2xl border border-brand-orange bg-orange-50 transition',
  // A number tile (In stock 18). Add statTileOff or statTileOn after it.
  statTile: 'block rounded-2xl border bg-white p-3 text-left transition active:scale-[0.98]',
  statTileOff: 'border-gray-200 hover:border-gray-300',
  statTileOn: 'border-brand-orange bg-orange-50',
  // (Week 31 Day 4) A tile for something not set up yet (Payments: "Not set yet"). Use it instead of statTileOff, via StatTile tone="dashed".
  statTileDashed: 'border-dashed border-gray-300 hover:border-gray-400',
  // A filter pill. Add pillOff or pillOn after THEME.pill.
  pillOff: 'border-gray-300 bg-white text-gray-700 hover:border-gray-400',
  pillOn: 'border-brand-orange bg-orange-100 text-orange-800',
  // A tab inside a panel (+ Add stock, - Reduce stock, Count stock). Same lit look as a lit pill.
  tab: 'inline-flex h-9 items-center rounded-xl border px-3 text-xs font-bold',
  tabOff: 'border-transparent text-gray-600 hover:bg-white',
  tabOn: 'border-brand-orange bg-orange-100 text-orange-800',
  // A tab that cannot be used yet (Add and Reduce before a product has its first count). Greyed, not clickable.
  tabDisabled: 'border-transparent text-gray-400 cursor-not-allowed',
  // The small grey bar of column titles above a list. Always readable: 11px bold capitals.
  // (Week 31 Day 1, Overview) ADDED: the card used for a titled box on the Overview, and the two hint colours for "more/less than yesterday".
  sectionCard: 'rounded-2xl border border-gray-200 bg-white p-4',
  hintUp: 'text-xs font-semibold text-green-700',
  hintDown: 'text-xs font-semibold text-red-700',
  columnBar: 'rounded-xl border border-gray-200 bg-gray-100 px-3 py-2 text-[11px] font-bold uppercase tracking-wide text-gray-600',

  // (Week 31 Day 5, plans) ADDED so the plan screens reuse one look instead of copying class strings:
  // notice = a calm amber note box ("Nothing is blocked while we test", the free-while-testing line on /sell).
  notice: 'rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900',
  // outlineButton = the white button with a grey border, used for "Back to ..." links in a page header. Same look as the other pages' back links.
  outlineButton: 'rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm font-semibold text-brand-navy hover:bg-gray-50',
  // ctaButton = the full-width orange call-to-action (Start free). ctaButtonOff = the same shape in grey for a button that cannot be pressed yet.
  ctaButton: 'block w-full rounded-lg bg-brand-orange py-3 text-center text-sm font-semibold text-white transition-all hover:-translate-y-0.5 hover:bg-brand-orange-dark',
  ctaButtonOff: 'block w-full cursor-not-allowed rounded-lg bg-gray-200 py-3 text-center text-sm font-semibold text-gray-500',
};

// Tone words for the small status words (Orders: Unpaid, Paid...). The Stock page uses these for In stock / Running low.
export const STATUS_TONES = {
  ok: 'bg-green-100 text-green-800',
  low: 'bg-orange-100 text-orange-800',
  out: 'bg-red-100 text-red-800',
  none: 'bg-gray-100 text-gray-600',
};

// TONES: the colour pair for each tag tone (used by components/shared/TagPill.js). Written in full so Tailwind can see every class.
// Real life: green = stock came in, red = stock went out by hand, blue = you counted, indigo = a sale, amber = a buyer returned it.
export const TONES = {
  green: 'bg-green-100 text-green-800',
  indigo: 'bg-indigo-100 text-indigo-800',
  red: 'bg-red-100 text-red-800',
  blue: 'bg-blue-100 text-blue-800',
  amber: 'bg-amber-100 text-amber-800',
  gray: 'bg-gray-100 text-gray-600',
};
