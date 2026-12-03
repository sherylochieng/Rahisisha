// =============================================================================
// FILE: apps/web/src/components/market/OrderNumberStrip.js   (Week 30 Day 4, My orders: order number with Copy)
// =============================================================================
//
// RELATED FILES
//   apps/web/docs/src/components/market/OrderNumberStrip.md   its guide
//   apps/web/src/lib/myOrderInfo.js   orderNumber: the short number shown here
//   apps/web/src/hooks/useCopyLink.js   copy and the "Copied!" words (reused, not copied)
//   apps/web/src/components/market/MyOrdersView.js   draws one strip on every order card
//   apps/web/src/components/market/MyOrdersSearch.js   the search box that finds an order by this number
//   apps/web/src/lib/deliveryMessage.js   shortOrderRef: the rule behind the number, shared with the owner screen
//
// WHY THIS FILE EXISTS: a shopper who needs to confirm one order with the shop must be able to say which order. This strip shows the short order number on the card, with a Copy button, so she can paste it into a message or read it out.
// WHY IMPORTANT: the owner's Orders screen shows and searches the very same number. One shared number means no long "which order do you mean?" chat.
// DANGER: 1. The number is not a secret and not a login; it only helps the shop find the order, so showing it is safe. 2. Copying can be refused by the browser (no https, no permission); the strip then shows words telling her to copy the number by hand. 3. It must stay small: it sits on every card.
// WHAT IT SOLVES: Real life: Wanjiru taps Copy beside "Order A41F2C" and pastes it into a call note, an SMS or WhatsApp.
// SYSTEM DESIGN: web component layer, thin: Card -> OrderNumberStrip({ orderId }) -> orderNumber + useCopyLink. No network, no storage.
// SYSTEM DESIGN PRINCIPLE: DRY (the number rule and the copy hook are reused), separation of concerns (rule in lib, copying in the hook, drawing here).
// RULES: 1. Shows nothing when the order id gives no number. 2. The button says Copy, then "Copied!" for 3 seconds. 3. The number is also readable text, so it can be selected by hand.
// HOW TO USE: <OrderNumberStrip orderId={row.orderId} />
// REUSE IN FUTURE PROJECTS: a salon booking app (booking number), a school fee tracker (receipt number): copy the component, swap orderNumber for your own reference rule.
// WHEN SOMETHING GOES WRONG: Copy does nothing -> the page is not on https or the browser blocked the clipboard; the strip says to copy it by hand. The strip is missing -> the row has no valid order id.
// =============================================================================
//
// EXPLAINED PIECE BY PIECE (simple words, real life)
//   PIECE 1  the number     the 6 characters both sides can read out.
//   PIECE 2  the Copy button  one tap puts the number on the shopper's clipboard.

'use client';

import { useCopyLink } from '../../hooks/useCopyLink';
import { orderNumber } from '../../lib/myOrderInfo';

export default function OrderNumberStrip({ orderId }) {
  // PIECE 1: the same number the owner sees on her Orders screen.
  const number = orderNumber(orderId);
  // PIECE 2: copy() puts it on the clipboard; message is "Copied!" or the fail words for a few seconds.
  const { copy, message } = useCopyLink(3000, 'Could not copy. Please copy the order number by hand.');
  if (!number) return null;

  return (
    <div className="mt-2 flex items-center gap-2 rounded-lg border border-orange-200 bg-orange-50 px-2.5 py-1.5 text-xs text-slate-600">
      <span>Order</span>
      <span className="font-semibold tracking-wide text-brand-navy">{number}</span>
      <button
        type="button"
        onClick={() => copy(number)}
        aria-label={`Copy order number ${number}`}
        className="ml-auto rounded-full border border-brand-orange bg-white px-2.5 py-0.5 text-[11px] font-medium text-orange-800 active:scale-95"
      >
        {message ? (message === 'Copied!' ? 'Copied!' : 'Copy') : 'Copy'}
      </button>
      {message && message !== 'Copied!' && <span role="status" className="basis-full text-[11px] text-red-600">{message}</span>}
    </div>
  );
}
