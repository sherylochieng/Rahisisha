// =============================================================================
// FILE: apps/web/src/components/shop/SizeChips.js   (Week 30 Day 3, Batch 4c-4a)
// =============================================================================
//
// WHY THIS FILE EXISTS
//   Shows the sizes or options a product comes in as small chips under the product
//   name, for example:   [S Floral · Only 3 left]  [S Kitenge (crossed out)]  [M Floral]
//   It is display-only for now.
//
// WHY IMPORTANT
//   Shoppers ask the same question again and again on WhatsApp: "Do you have it in
//   medium?" The chips answer it before they ask. Crossed-out chips also stop her
//   from falling in love with a size that is gone.
//
// DANGER
//   1. DISPLAY ONLY. Tapping a chip does nothing yet. Choosing a size and putting
//      THAT size in the basket arrives with checkout in Batch 5 (the basket and the
//      order must carry the size, and the stock must be reserved). Do not fake a
//      selection here, or a shopper will believe she picked a size that the order
//      does not remember.
//   2. It receives only what the public API sends: labels and "left". There is no
//      raw stock number to show, and none must be added.
//   3. A product with no sizes draws NOTHING (returns null), so older products look
//      exactly as before.
//
// WHAT IT SOLVES
//   Input (from the storefront API, product.options):
//     { option1_name: 'Size', option2_name: 'Pattern',
//       variants: [ { option1_value:'S', option2_value:'Floral',  stock_label:'low',      left:3 },
//                   { option1_value:'S', option2_value:'Kitenge', stock_label:'sold_out', left:null },
//                   { option1_value:'M', option2_value:'Floral',  stock_label:'in_stock', left:null } ] }
//   Output: three chips; the second is crossed out; the first says "Only 3 left".
//
// SYSTEM DESIGN PRINCIPLE
//   Server Component, public data only, wording from one place (lib/stockText.js),
//   no state. It only turns data into small pieces of HTML.
//
// RULES
//   1. Show at most MAX_SHOWN chips on a card (6). More are summarised as "+N more",
//      so a product with 30 sizes cannot make one card tower over its neighbours.
//      Sold-out sizes are listed AFTER available ones, so the useful chips always
//      fit inside the visible six.
//   2. A chip's name is its values joined by a space: "S Floral", or just "M" when
//      there is only one option.
//   3. Sold out = crossed out + grey + the words "Sold out" for screen readers.
//      Low = the words "Only N left" next to it.
//   4. The list has an aria-label with the option names ("Size, Pattern") so a
//      screen reader announces what the chips mean.
//
// PRACTICAL EXAMPLE
//   <SizeChips options={p.options} />   // inside the product card, under the name
//
// DECISIONS
//   - Chips are small (text-xs) and wrap onto more lines, never scroll sideways, so
//     they work with a thumb on a narrow card.
//   - Rejected: a dropdown (hides the answer), and a size-picker now (see DANGER 1).
//   - Order: available first, sold out last, each group keeping the owner's order.
//
// WHERE USED
//   app/shop/[slug]/page.js, inside each product card.
//
// TRADEOFFS
//   + Answers "do you have my size?" at a glance, no JavaScript sent.
//   - Not clickable yet; becomes a real picker in Batch 5.
//
// HOW TO USE
//   import SizeChips from '../../../components/shop/SizeChips';
//
// =============================================================================
// PIECE BY PIECE
//   MAX_SHOWN        = HOW MANY TAGS FIT ON ONE HANGER before we say "+3 more".
//   chipName(v)      = THE LABEL ON ONE TAG: values joined with a space.
//   ordered          = SORT THE RAIL: available sizes first, sold out last.
//   shown / hidden   = THE FIRST SIX, AND HOW MANY ARE LEFT OUT.
//   <ul aria-label>  = THE SIGN: "Size, Pattern" read aloud by screen readers.
//   line-through     = THE RED PEN: a crossed-out size.
//   <span class=sr-only> = A WHISPER for screen readers: "Sold out".
// =============================================================================

import { stockText } from '../../lib/stockText';

const MAX_SHOWN = 6;

// "S" + "Floral" -> "S Floral"; "M" + null -> "M"; null + null -> "" (nothing to name).
function chipName(v) {
  return [v.option1_value, v.option2_value].filter(Boolean).join(' ');
}

export default function SizeChips({ options }) {
  // Safety net: no options object, or no size rows (stock not tracked) = draw nothing.
  const variants = options?.variants ?? [];

  // A row with no values at all is the "plain stock number" row of a product without
  // options. It has no name to show, so it makes no chip.
  const named = variants.filter((v) => chipName(v) !== '');
  if (named.length === 0) return null;

  // Available first, sold out last. The two filters keep the owner's own order inside
  // each group (Array.filter never reorders).
  const ordered = [
    ...named.filter((v) => v.stock_label !== 'sold_out'),
    ...named.filter((v) => v.stock_label === 'sold_out'),
  ];
  const shown = ordered.slice(0, MAX_SHOWN);
  const hidden = ordered.length - shown.length;

  // The sign above the chips: "Size, Pattern" (or just "Size").
  const heading = [options.option1_name, options.option2_name].filter(Boolean).join(', ');

  return (
    <ul aria-label={heading || 'Options'} className="mt-2 flex flex-wrap gap-1">
      {shown.map((v) => {
        const soldOut = v.stock_label === 'sold_out';
        // Words for "low" only ("Only 3 left"); null for in stock; "Sold out" is handled
        // separately below so it can be crossed out and whispered.
        const info = soldOut ? null : stockText(v.stock_label, v.left);
        return (
          <li
            key={v.id}
            className={`rounded border px-1.5 py-0.5 text-xs ${
              soldOut
                ? 'border-gray-200 bg-gray-50 text-gray-400 line-through'
                : 'border-gray-300 bg-white text-brand-navy'
            }`}
          >
            {chipName(v)}
            {/* Screen readers cannot see a line through text, so they get the words. */}
            {soldOut && <span className="sr-only"> (Sold out)</span>}
            {info && (
              <span className="ml-1 font-semibold text-brand-orange-dark">{info.text}</span>
            )}
          </li>
        );
      })}
      {hidden > 0 && (
        <li className="px-1 py-0.5 text-xs text-gray-500">+{hidden} more</li>
      )}
    </ul>
  );
}
