// ═══════════════════════════════════════════════════════════
// FILE: apps/web/src/components/shop/BasketPanel.js
// ═══════════════════════════════════════════════════════════
'use client';
//
// WHY THIS FILE EXISTS
//   The BASKET PANEL: the sheet that slides up when the shopper taps the bar
//   at the bottom (or "View basket"). It is the one place where a shopper can
//   change their mind: make an item one more or one less, remove it, see the
//   total, then either Checkout or Keep shopping.
//
// WHY IMPORTANT
//   Before this, a shopper could add things but not easily take them away.
//   Someone who added the wrong thing and cannot fix it simply leaves. Being
//   able to correct the basket in one tap is what lets an unsure shopper keep
//   going to payment.
//
// DANGER
//   1. The totals are for SHOWING. The server recalculates the real total at
//      checkout from its own prices.
//   2. A sheet that covers the page must be easy to leave: Escape closes it,
//      a tap outside closes it, and the "Close" and "Keep shopping" buttons
//      close it. It also locks the page behind it from scrolling while open,
//      and gives the scroll back when it closes.
//   3. Keyboard users must not tab out into the page behind the sheet. Tab
//      is kept inside the panel while it is open, and focus goes back to
//      what the shopper pressed when it closes.
//
// WHAT IT SOLVES
//   Props: slug (the shop), open (true or false), onClose (a function).
//   - Each basket line: photo (or letter), name with size, - qty +, Remove,
//     line total.
//   - The total, a solid orange Checkout button (always orange) and an
//     orange-outline Keep shopping button of the SAME size (light orange on
//     hover).
//
// SYSTEM DESIGN PRINCIPLE
//   Controlled component: whoever shows the panel (the bottom bar, or the
//   product page) owns the open/closed state; this file only draws and
//   forwards taps. Functional core: the number rules (line total, what "-"
//   does) are in lib/basketPanel.js and tested without a browser. DRY: it
//   reads and changes the basket through the same useCart() as everything else.
//
// RULES
//   1. "-" at quantity 1 removes the line (the same as the small - 1 + control
//      on a shop card). "+" stops at 50 (the server limit).
//   2. Every control has a spoken label ("Remove one Ankara dress, M").
//   3. The panel is a dialog: role="dialog", aria-modal, labelled by its title.
//   4. If the last line is removed, the panel closes by itself.
//   5. Must be inside <CartProvider slug="...">.
//
// PRACTICAL EXAMPLE
//   const [open, setOpen] = useState(false);
//   <BasketPanel slug={slug} open={open} onClose={() => setOpen(false)} />
//
// DECISIONS
//   - Checkout is a LINK (it navigates); Keep shopping is a BUTTON (it only
//     closes the panel). Both are h-12 and full width so they are easy thumb
//     targets and match each other.
//   - Checkout is always solid orange; Keep shopping is outlined and only
//     fills (light orange) on hover, so the main action never competes.
//   - The text of the outline button uses the darker orange for readability.
//   - A bottom sheet on a phone (thumb reach), a centred card on a laptop.
//
// WHERE USED
//   components/shop/BasketBar.js (tap the bar) and ProductBuyBox.js
//   ("View basket" after adding).
//
// TRADEOFFS
//   + One place to review and fix the basket, same on every page.
//   - A small amount of focus handling code, the price of being usable with a
//     keyboard and a screen reader.
//
// HOW TO USE
//   Render it next to the button that opens it and keep `open` in state.
//
// ═══════════════════════════════════════════════════════════
// PIECE BY PIECE (real life: the counter and the basket)
// ═══════════════════════════════════════════════════════════
//   open / onClose     = lifting the basket onto the counter / putting it back.
//   closeRef + effect  = when the basket is lifted up: put your finger on the
//                        "Close" tab, listen for Escape, freeze the shop
//                        behind, and when it goes back, return your finger to
//                        where it was.
//   Tab loop           = a ring around the counter: you cannot reach past it
//                        until you put the basket away.
//   each line          = one line of the slip: item, size, - 1 +, Remove, price.
//   total              = the sum at the bottom of the slip.
//   Checkout / Keep    = "go to the till" or "carry on shopping".
// ═══════════════════════════════════════════════════════════

import { useEffect, useRef } from 'react';
import Link from 'next/link';

import { useCart } from './CartProvider';
import { formatKes } from '../../lib/format';
import { lineKey } from '../../lib/cart';
import { photoUrl } from '../../lib/photoUrl';
import { itemsLabel, lineName, lineTotalCents, minusAction, plusDisabled } from '../../lib/basketPanel';

// The things a keyboard can land on, used to keep Tab inside the panel.
const FOCUSABLE = 'a[href], button:not([disabled])';

export default function BasketPanel({ slug, open, onClose }) {
  const { ready, items, count, totalCents, setQty, remove } = useCart();

  // The panel's own box, and the Close button (where focus goes first).
  const panelRef = useRef(null);
  const closeRef = useRef(null);
  // Always the latest onClose, without making the effect below run again each render.
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  // While open: focus the Close button, listen for Escape and Tab, freeze the page
  // behind, and undo all of it when the panel closes.
  useEffect(() => {
    if (!open) return undefined;

    // Remember what had focus (the bar, or "View basket") to give it back later.
    const before = document.activeElement;
    closeRef.current?.focus();

    // Freeze the page behind the panel so a swipe does not scroll the shop.
    const oldOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    function onKey(e) {
      // Escape closes.
      if (e.key === 'Escape') {
        onCloseRef.current();
        return;
      }
      // Tab stays inside the panel: from the last control back to the first, and back.
      if (e.key === 'Tab' && panelRef.current) {
        const nodes = [...panelRef.current.querySelectorAll(FOCUSABLE)];
        if (nodes.length === 0) return;
        const first = nodes[0];
        const last = nodes[nodes.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    }
    document.addEventListener('keydown', onKey);

    // Cleanup: stop listening, unfreeze the page, give focus back.
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = oldOverflow;
      if (before && typeof before.focus === 'function') before.focus();
    };
  }, [open]);

  // The last line was removed: there is nothing to show, so close.
  // `ready` matters: before the saved basket has been read from the phone the list is
  // briefly empty, and that must NOT count as "the shopper emptied the basket".
  useEffect(() => {
    if (open && ready && count === 0) onCloseRef.current();
  }, [open, ready, count]);

  // Closed: draw nothing at all.
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center">
      {/* The dim backdrop. A tap on it closes the panel. aria-hidden: it is only a surface;
          keyboard users have Escape and the Close button. */}
      <div aria-hidden="true" className="absolute inset-0 bg-black/50" onClick={onClose} />

      {/* The panel itself. max-h keeps it on the screen and scrolls inside when long. */}
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="basket-title"
        className="relative flex max-h-[88vh] w-full flex-col rounded-t-2xl bg-white shadow-lg sm:max-w-md sm:rounded-2xl"
        style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}
      >
        {/* THE TITLE ROW */}
        <div className="flex items-center justify-between px-4 pb-2 pt-4">
          <h2 id="basket-title" className="font-display text-base font-bold text-brand-navy">
            Your basket ({count})
          </h2>
          <button
            ref={closeRef}
            type="button"
            onClick={onClose}
            aria-label="Close basket"
            className="rounded-md px-2 py-1 text-sm text-gray-600 hover:bg-gray-100 hover:text-brand-navy"
          >
            Close ✕
          </button>
        </div>

        {/* THE LINES. Scrolls inside the panel when there are many. */}
        <ul className="flex-1 divide-y divide-gray-100 overflow-y-auto px-4">
          {items.map((line) => {
            const name = lineName(line);
            return (
              <li key={lineKey(line.productId, line.variantId)} className="flex items-center gap-3 py-3">
                {/* The photo (small copy), or a letter tile when there is none. */}
                {line.imageUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={photoUrl(line.imageUrl, 'thumb')}
                    alt=""
                    className="h-12 w-12 shrink-0 rounded bg-gray-50 object-contain"
                  />
                ) : (
                  <div
                    aria-hidden="true"
                    className="flex h-12 w-12 shrink-0 items-center justify-center rounded bg-brand-cream font-display text-lg font-bold text-brand-orange"
                  >
                    {line.name.trim().charAt(0).toUpperCase()}
                  </div>
                )}

                {/* Name (with size), then the - qty + control. */}
                <div className="min-w-0 flex-1">
                  <p className="break-words text-sm font-semibold text-brand-navy">{name}</p>
                  <div className="mt-1 inline-flex items-center rounded-lg border border-brand-navy">
                    <button
                      type="button"
                      aria-label={
                        minusAction(line) === 'remove' ? `Remove ${name}` : `Remove one ${name}`
                      }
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

        {/* THE TOTAL AND THE TWO BUTTONS, the same size. */}
        <div className="border-t border-gray-100 px-4 pb-4 pt-3">
          <div className="flex items-center justify-between text-sm">
            <span className="text-gray-600">Total ({itemsLabel(count)})</span>
            <span className="text-lg font-bold text-brand-navy">{formatKes(totalCents)}</span>
          </div>

          {/* Checkout: ALWAYS solid orange. */}
          <Link
            href={`/shop/${slug}/checkout`}
            className="mt-3 flex h-12 w-full items-center justify-center gap-2 rounded-lg bg-brand-orange text-base font-bold text-white transition hover:bg-brand-orange-dark active:scale-95"
          >
            Checkout · {formatKes(totalCents)}
          </Link>

          {/* Keep shopping: the same size, orange outline, no fill; a light orange fill on hover. */}
          <button
            type="button"
            onClick={onClose}
            className="mt-2 flex h-12 w-full items-center justify-center rounded-lg border-2 border-brand-orange bg-transparent text-base font-bold text-brand-orange-dark transition hover:bg-brand-cream active:scale-95"
          >
            Keep shopping
          </button>
        </div>
      </div>
    </div>
  );
}
