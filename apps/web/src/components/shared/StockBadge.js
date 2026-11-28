// =============================================================================
// FILE: apps/web/src/components/shared/StockBadge.js   (Week 30 Day 3, Batch 4c-4a)
// =============================================================================
//
// WHY THIS FILE EXISTS
//   A small rounded tag that says "Sold out" or "Few left" (or "Only 3 left").
//   It is used on the corner of a product photo on the public shop page, and later
//   in the owner's Products list and on the product page.
//
// WHY IMPORTANT
//   A shopper decides in a second. If a dress is sold out and nothing says so, she
//   taps Add, reaches checkout and is disappointed (and the owner gets a message
//   about it). If it is nearly gone, "Only 3 left" gently helps her decide now.
//
// DANGER
//   1. It draws NOTHING for a normal in-stock product (returns null). That is on
//      purpose: see stockText.js.
//   2. It is a Server Component (no 'use client'): it only draws, it has no taps.
//      Keeping it on the server means no extra JavaScript is sent to the phone.
//   3. Colour must never be the ONLY signal (some people cannot tell colours
//      apart): the WORDS carry the meaning, the colour only supports them.
//
// WHAT IT SOLVES
//   <StockBadge label="sold_out" />          -> grey tag "Sold out"
//   <StockBadge label="low" left={3} />      -> orange tag "Only 3 left"
//   <StockBadge label="in_stock" />          -> nothing
//
// SYSTEM DESIGN PRINCIPLE
//   Separation of concerns and DRY: wording lives in lib/stockText.js, the look
//   lives here. Every place that shows a stock tag uses this ONE component, so the
//   whole app changes together.
//
// RULES
//   1. Props: label (string from the API), left (number or null), className
//      (optional, for positioning by the caller, for example "absolute left-2 top-2").
//   2. It never decides WHERE it sits. The caller positions it.
//   3. Colours come from the brand set in tailwind.config.js: navy and orange, plus
//      grey. No new colours.
//
// PRACTICAL EXAMPLE
//   On the shop page, inside the photo box:
//     <StockBadge label={p.stock_label} className="absolute left-2 top-2" />
//
// DECISIONS
//   - "Sold out" is dark grey on light grey (calm, not alarming: it is information,
//     not an error). "Few left" is orange on cream (the brand's attention colour).
//   - text-xs and a little padding: readable on a small phone, never hides the photo.
//
// WHERE USED
//   app/shop/[slug]/page.js (this batch). Later: owner Products list.
//
// TRADEOFFS
//   + Tiny, no JavaScript sent to the browser.
//   - Only two looks. A third state (for example "Pre-order") means one more tone in
//     stockText.js and one more entry in TONE_CLASSES below.
//
// HOW TO USE
//   import StockBadge from '../../../components/shared/StockBadge';
//
// =============================================================================
// PIECE BY PIECE
//   TONE_CLASSES  = THE PAINT CHART: tone name -> colours. Change a colour here only.
//   info          = THE WORDS: from stockText. null means "say nothing".
//   return null   = THE EMPTY HANGER: a normal product gets no tag at all.
//   <span>        = THE STICKER: rounded, small, bold text.
// =============================================================================

import { stockText } from '../../lib/stockText';

// tone -> Tailwind classes. Both pairs keep strong contrast between text and background.
const TONE_CLASSES = {
  out: 'bg-gray-200 text-gray-700',
  low: 'bg-brand-cream text-brand-orange-dark',
};

export default function StockBadge({ label, left = null, className = '' }) {
  // Turn the label into words (or null for "in stock").
  const info = stockText(label, left);

  // Normal in-stock product: draw nothing.
  if (!info) return null;

  return (
    <span
      className={`inline-block rounded-full px-2 py-0.5 text-xs font-semibold ${TONE_CLASSES[info.tone]} ${className}`}
    >
      {info.text}
    </span>
  );
}
