'use client';
// =============================================================================
// FILE: apps/web/src/components/shop/BasketLines.js   (Batch 1, single-shop flow)
// =============================================================================
// RELATED FILES
//   - apps/web/docs/src/components/shop/BasketLines.md     its guide
//   - apps/web/src/components/shop/BasketPanel.js           pop-up: all lines, no fold
//   - apps/web/src/components/shop/CheckoutForm.js          checkout page: folds after 3
//   - apps/web/src/components/shop/CartProvider.js          useCart: items, setQty, remove
//   - apps/web/src/lib/basketPanel.js                       rules: names, totals, minus/plus, fold
//
// WHY THIS FILE EXISTS: the editable list of basket lines (photo, name, - n +, Remove, line total)
//   used to live inside the pop-up. The checkout page needs the SAME list, so it is one component now.
// WHY IMPORTANT: DRY. A fix to the stepper applies in the pop-up and at checkout at once.
// DANGER: a bug here edits the basket in two places; "-" at 1 must remove, "+" must stop at 50.
// WHAT IT SOLVES: Real life: you change your mind at the till: "make it 2, drop the belt".
// SYSTEM DESIGN: component layer. Page -> BasketLines -> useCart -> localStorage (server re-prices
//   when the order is created). Must never trust prices for payment. 30 lines max per basket.
// SYSTEM DESIGN PRINCIPLE: DRY, single source of truth (the cart), pure rules in lib.
// RULES: `foldAfter` null = show all; a number = fold the rest behind "Show N more items".
// HOW TO USE: <BasketLines foldAfter={3} />   or   <BasketLines foldAfter={null} className="px-4" />
// REUSE IN FUTURE PROJECTS: a salon app's "services in this booking"; a farm app's produce box.
//   Copy this file + lib rules, swap useCart for your own list state.
// WHEN SOMETHING GOES WRONG: lines do not update -> the page is not inside CartProvider;
//   two rows for one product -> lineKey changed; fold button missing -> 3 or fewer lines.
// =============================================================================
import { useState } from 'react';

import { useCart } from './CartProvider';
import { formatKes } from '../../lib/format';
import { lineKey } from '../../lib/cart';
import { photoUrl } from '../../lib/photoUrl';
import {
  foldLabel,
  hiddenCount,
  lineName,
  lineTotalCents,
  minusAction,
  plusDisabled,
  visibleLines,
} from '../../lib/basketPanel';

export default function BasketLines({ foldAfter = null, className = '' }) {
  const { items, setQty, remove } = useCart();
  // Has the shopper opened the folded part? Only matters when foldAfter is a number.
  const [expanded, setExpanded] = useState(false);

  const shown = visibleLines(items, expanded, foldAfter);
  const hidden = hiddenCount(items, expanded, foldAfter);
  // Show the button when something is tucked away, or when open and the list is long enough to fold.
  const canFold = foldAfter != null && items.length > foldAfter;

  return (
    <div className={className}>
      <ul className="divide-y divide-gray-100">
        {shown.map((line) => {
          const name = lineName(line);
          return (
            <li key={lineKey(line.productId, line.variantId)} className="flex items-center gap-3 py-3">
              {/* The photo (small copy), or a letter tile when there is none. */}
              {line.imageUrl ? (
                <img src={photoUrl(line.imageUrl, 'thumb')} alt="" className="h-12 w-12 shrink-0 rounded bg-gray-50 object-contain" />
              ) : (
                <div aria-hidden="true" className="flex h-12 w-12 shrink-0 items-center justify-center rounded bg-brand-cream font-display text-lg font-bold text-brand-orange">
                  {line.name.trim().charAt(0).toUpperCase()}
                </div>
              )}

              {/* Name (with size), then the - qty + control. */}
              <div className="min-w-0 flex-1">
                <p className="break-words text-sm font-semibold text-brand-navy">{name}</p>
                <div className="mt-1 inline-flex items-center rounded-lg border border-brand-navy">
                  <button
                    type="button"
                    aria-label={minusAction(line) === 'remove' ? `Remove ${name}` : `Remove one ${name}`}
                    onClick={() =>
                      minusAction(line) === 'remove'
                        ? remove(line.productId, line.variantId ?? null)
                        : setQty(line.productId, line.quantity - 1, line.variantId ?? null)
                    }
                    className="h-8 w-8 rounded-l-lg text-base font-bold text-brand-navy hover:bg-gray-100 active:scale-95"
                  >
                    −
                  </button>
                  <span className="min-w-[2rem] text-center text-sm font-semibold text-brand-navy" aria-live="polite">
                    {line.quantity}
                  </span>
                  <button
                    type="button"
                    aria-label={`Add one more ${name}`}
                    disabled={plusDisabled(line)}
                    onClick={() => setQty(line.productId, line.quantity + 1, line.variantId ?? null)}
                    className="h-8 w-8 rounded-r-lg text-base font-bold text-brand-navy hover:bg-gray-100 active:scale-95 disabled:cursor-not-allowed disabled:text-gray-300 disabled:hover:bg-transparent"
                  >
                    +
                  </button>
                </div>
              </div>

              {/* Line total, and a plain Remove for anyone who does not trust "-". */}
              <div className="text-right">
                <p className="text-sm font-semibold text-brand-navy">{formatKes(lineTotalCents(line))}</p>
                <button
                  type="button"
                  aria-label={`Remove ${name} from basket`}
                  onClick={() => remove(line.productId, line.variantId ?? null)}
                  className="mt-1 text-xs text-red-700 underline hover:text-red-900"
                >
                  Remove
                </button>
              </div>
            </li>
          );
        })}
      </ul>

      {/* The fold button: "Show 2 more items" / "Show fewer items". */}
      {canFold && (
        <button
          type="button"
          onClick={() => setExpanded((open) => !open)}
          aria-expanded={expanded}
          className="mt-1 w-full rounded-lg border border-gray-200 py-2 text-sm font-semibold text-brand-navy hover:bg-gray-50 active:scale-95"
        >
          {foldLabel(hidden, expanded)}
        </button>
      )}
    </div>
  );
}
