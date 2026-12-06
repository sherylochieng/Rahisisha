// =============================================================================
// FILE: apps/web/src/components/owner/buttonStyles.js   (Week 30 Day 3, Products page, step 2b)
// (Week 30 Day 5, Batch C1c web) ADDED: added kinds row, rowPrimary (88 x 32, the Orders row size) and dangerSolid (solid red Reduce button).
// =============================================================================
//
// RELATED FILES
//   apps/web/docs/src/components/owner/buttonStyles.md  (its guide)
//   apps/web/src/components/owner/ProductRow.js  (six equal buttons)
//   apps/web/src/components/owner/StockPanel.js  (Save stock, Cancel)
//   apps/web/src/components/owner/ShopLinkBar.js  (Copy link, Share on WhatsApp)
//   apps/web/src/components/owner/AttentionBox.js  (small buttons)
//   apps/web/tests/buttonStyles.test.mjs  (tested by)
//   apps/web/tailwind.config.js  (brand colours; content folders Tailwind scans)
//
// WHY THIS FILE EXISTS
//   Every action button on the Products page (Update stock, Edit, Copy link, Share on WhatsApp, View as buyer, Delete, Save stock,
//   Cancel and the small attention buttons) must be exactly the same size. This file holds that size once.
//
// WHY IMPORTANT
//   You asked for equal-size buttons because mixed sizes looked untidy. If each button carried its own classes they would drift again
//   the next time someone edits one. Here a change to the stencil changes the whole screen.
//
// DANGER
//   1. Tailwind builds a class only when it sees the WHOLE word in a file under src/components or src/app. Never build a class from
//      pieces like `w-[${n}px]`: it would silently produce no style.
//   2. A greyed-out button must also be `disabled` or `aria-disabled`; the grey look alone does not stop a tap.
//
// WHAT IT SOLVES
//   Real life: Copy link on a hidden product is greyed out at exactly the same 150 x 36 size, so the row never jumps around.
//
// SYSTEM DESIGN
//   Layer: component helper (styles only, no React). Flow: ProductRow / StockPanel / ShopLinkBar / AttentionBox -> buttonStyles -> Tailwind.
//   In: a kind ('neutral' | 'primary' | 'dark' | 'danger' | 'small') and whether it is allowed. Out: a class string. Must never: contain
//   logic about products. Scale: constants, free. Part of Rahisisha's design system next to the brand colours in tailwind.config.js.
//
// SYSTEM DESIGN PRINCIPLE
//   Single source of truth + DRY: one shape, several colours. Separation of concerns: how a button looks is apart from what it does.
//
// RULES
//   1. Full-size buttons are 150 x 36 px (`w-[150px] h-9`). 2. The attention box uses the one small size 130 x 32. 3. Not allowed = `off`.
//   4. Colours come only from the brand colours (orange, navy, white, gray, a red for Delete).
//
// WHY IT IS USED
//   ProductRow, StockPanel, ShopLinkBar and AttentionBox import it. The Add product link keeps its old look on purpose (it is a page title action).
//
// PRACTICAL EXAMPLE
//   <button className={BTN.dark}>Update stock</button>   <button className={buttonClass('neutral', canShare)}>Copy link</button>
//
// DECISIONS
//   - Strings instead of a component: Links, <a>, <span> and <button> all need the same look, and a component would hide which element is used.
//   - 150 px wide: fits "Share on WhatsApp" on one line with room to spare, and four buttons still wrap neatly on a phone.
//
// WHERE USED
//   Step 2b components. Tested by tests/buttonStyles.test.mjs (all full-size kinds share one shape).
//
// TRADEOFFS
//   + One place to restyle. - A new colour needs a new entry (that is the point).
//
// HOW TO USE
//     import { BTN, buttonClass } from './buttonStyles';
//     <Link className={BTN.neutral}>Edit</Link>
//     <button disabled={!ok} className={buttonClass('primary', ok)}>Save</button>
//
// REUSE IN FUTURE PROJECTS
//   (a) A salon booking app: the Book / Reschedule / Cancel buttons of one appointment row. (b) A school fees app: Pay / Receipt / Remind.
//   Copy the file, change the colours inside BTN, keep SHAPE. Checklist: copy buttonStyles.js and its test; make sure the folder is listed in
//   tailwind.config.js `content`.
//
// WHEN SOMETHING GOES WRONG
//   - Buttons have different widths again: someone added a class beside BTN.x; remove it.
//   - A button has no colour: the class was built from pieces; write the whole word here.
//   - The test 'every full-size button shares one shape' fails: you changed SHAPE for one kind only.
//
// =============================================================================
// EXPLAINED PIECE BY PIECE
//   BTN.<kind>   = THE STENCIL for each kind of button.
//   SHAPE        = THE SIZE every full button shares (150 x 36).
//   OFF          = THE GREYED-OUT LOOK.
//   buttonClass  = PICK THE LOOK, or greyed-out when not allowed.
// =============================================================================


// The one place that decides how every action button on the Products page looks.
// Tailwind only builds a class if it sees the whole word in a file under src/components or
// src/app, so the full class strings live here (not assembled from pieces).
// Real life: the sign painter keeps ONE stencil for "button", so every button on the wall is
// the same size and a change to the stencil changes the whole wall.

// The shape every full-size button shares: 150 x 36 px, text centred, never wraps.
// box-border keeps the border inside the 150 px; px-0 stops text padding from changing the size.
const SHAPE =
  'box-border inline-flex h-9 w-[150px] items-center justify-center whitespace-nowrap rounded-lg border px-0 text-sm font-semibold transition-colors';

// What a button looks like when it cannot be used right now (a hidden product has no link).
const OFF = 'cursor-not-allowed border-gray-200 bg-gray-50 text-gray-400';

// The colours. Each is a whole string so Tailwind sees every class.
export const BTN = {
  // White with a grey line: Edit, Copy link, View as buyer, Cancel.
  neutral: `${SHAPE} border-gray-200 bg-white text-brand-navy hover:bg-gray-50`,
  // Orange: the main action (Share on WhatsApp, Save stock, Add product look).
  primary: `${SHAPE} border-brand-orange bg-brand-orange text-white hover:bg-brand-orange-dark`,
  // Navy: Update stock / Count stock.
  dark: `${SHAPE} border-brand-navy bg-brand-navy text-white hover:bg-brand-navy-light`,
  // White with a red line: Delete.
  danger: `${SHAPE} border-red-200 bg-white text-red-600 hover:bg-red-50`,
  // The same size, greyed out and not clickable.
  off: `${SHAPE} ${OFF}`,
  // (Week 30 Day 5, Batch C1b) Row buttons for the Stock list: ALL the same size (92 x 36 px, like the Orders buttons: rounded-xl), so a row of buttons lines up. compactDark (+ Add product) is content-wide and 40 px high.
  compact: 'inline-flex h-9 w-[92px] items-center justify-center whitespace-nowrap rounded-xl border border-gray-300 bg-white text-[13px] font-medium text-gray-600 hover:bg-gray-50 active:scale-95',
  compactPrimary: 'inline-flex h-9 w-[92px] items-center justify-center whitespace-nowrap rounded-xl border border-brand-orange bg-brand-orange text-[13px] font-medium text-white hover:opacity-90 active:scale-95',
  // (Batch C1c) Row buttons on a card, the Orders size: 88 wide, 32 tall, 12px bold (THEME.rowButton in lib/theme.js).
  row: 'inline-flex h-8 w-[88px] items-center justify-center whitespace-nowrap rounded-xl border border-gray-300 bg-white text-xs font-bold text-gray-600 hover:bg-gray-50 active:scale-95 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-orange/40',
  rowPrimary: 'inline-flex h-8 w-[88px] items-center justify-center whitespace-nowrap rounded-xl border border-brand-orange bg-brand-orange text-xs font-bold text-white hover:opacity-90 active:scale-95 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-orange/40',
  // (6 Dec) The button whose panel is open: light orange with an orange outline, like a lit pill (same size as the row buttons).
  rowActive: 'inline-flex h-8 w-[88px] items-center justify-center whitespace-nowrap rounded-xl border border-brand-orange bg-orange-100 text-xs font-bold text-orange-800 hover:opacity-90 active:scale-95 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-orange/40',
  // (Batch C1c) The solid red action button (Reduce stock): red because it takes stock out.
  dangerSolid: `${SHAPE} border-red-600 bg-red-600 text-white hover:bg-red-700`,
  compactDark: 'inline-flex h-10 items-center justify-center whitespace-nowrap rounded-xl border border-brand-navy bg-brand-navy px-4 text-sm font-bold text-white hover:opacity-90 active:scale-95',
  // The smaller button inside the "Needs your attention" box: 130 x 32 px.
  small:
    'box-border inline-flex h-8 w-[130px] items-center justify-center whitespace-nowrap rounded-lg border border-brand-orange bg-white px-0 text-[13px] font-semibold text-brand-orange-dark hover:bg-brand-cream',
};

// Chooses the greyed-out look when a button is not allowed, otherwise the look asked for.
// Real life: the "closed" sign hung over a till that has no cashier.
export function buttonClass(kind, enabled = true) {
  return enabled ? BTN[kind] : BTN.off;
}
