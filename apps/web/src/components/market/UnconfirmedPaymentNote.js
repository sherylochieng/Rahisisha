// =============================================================================
// FILE: apps/web/src/components/market/UnconfirmedPaymentNote.js   (Week 30 Day 3, stuck payments: the calm "could not confirm" message)
// =============================================================================
//
// RELATED FILES
//   apps/web/docs/src/components/market/UnconfirmedPaymentNote.md  (its guide, line by line)
//   apps/web/src/lib/unconfirmedPayment.js  (the rule that decides when this appears)
//   apps/web/src/hooks/useShopContacts.js  (loads the shop's public Call and WhatsApp details)
//   apps/web/src/components/shop/ShopContactButtons.js  (the Show contact and WhatsApp buttons, reused as they are)
//   apps/web/src/components/market/WaitingPaymentCheck.js  (the Check my payment again button, drawn right under this note)
//   apps/web/src/components/market/MyOrdersView.js  (the order card that draws this note)
//
// WHY THIS FILE EXISTS
//   After five minutes of "waiting", the shopper must be told clearly what is happening and what to do, with the shop one tap away.
//
// WHY IMPORTANT
//   A stuck shopper who has paid and is told nothing loses trust. This note says the payment is safe if the SMS came, says not to pay
//   again, and gives the shop's Call and WhatsApp so the shop can confirm the order.
//
// DANGER
//   1. It must never say the payment succeeded or failed. Only the server decides that.
//   2. It must never invite a second payment.
//   3. Contact buttons come from the shop's PUBLIC data only (useShopContacts).
//
// WHAT IT SOLVES
//   Real life: Amina's card stays unconfirmed for 6 minutes. She reads "We could not confirm this payment with M-Pesa. If you got an
//   M-Pesa SMS, your payment is safe. Show that SMS to the shop..." and taps WhatsApp.
//
// SYSTEM DESIGN
//   Layer: component (thin shell). Flow: Row -> UnconfirmedPaymentNote -> useShopContacts -> public shop route; buttons -> ShopContactButtons.
//   In: the order row. Out: markup. Never decides payment. Scale: one small note per unconfirmed card.
//
// SYSTEM DESIGN PRINCIPLE: separation of concerns; DRY (the existing contact buttons are reused, not copied).
// RULES: 'use client'; role="status"; brand colours; the wording never changes the meaning above.
// PRACTICAL EXAMPLE: {unconfirmed && <UnconfirmedPaymentNote row={row} />}
// DECISIONS: the note and the contact buttons are one component so the card has one clear block to read.
// WHERE USED: MyOrdersView.js (Row, shared by the marketplace orders page and a shop's orders tab).
// TRADEOFFS: + one calm place for the message.   - the wording is fixed here; change it here only.
// HOW TO USE: <UnconfirmedPaymentNote row={row} />   // row needs slug and shopName
//
// REUSE IN FUTURE PROJECTS
//   1. Booking app: "We could not confirm your deposit" with the salon's buttons. 2. School fee tracker: "We could not confirm your
//   payment" with the school office's buttons. Change the words and the contact source. First test to run: unconfirmedPayment.test.mjs.
//
// WHEN SOMETHING GOES WRONG
//   Symptom: the message shows but no buttons. Cause: the shop shared no contacts, or the public read failed. Look at the shop's Contact tab.
//
// EXPLAINED PIECE BY PIECE (real life: the assistant's note on the counter)
//   The grey box is the assistant's note: "Safaricom has not told us yet. Your SMS is your proof. Show it to the shop." The buttons are the
//   shop's phone number, ready to dial.
// =============================================================================
'use client';

import ShopContactButtons from '../shop/ShopContactButtons';
import { useShopContacts } from '../../hooks/useShopContacts';

export default function UnconfirmedPaymentNote({ row }) {
  // The shop's public contacts, loaded once because this note is on screen.
  const contacts = useShopContacts(row.slug, true);

  return (
    <div className="mt-3">
      <div role="status" className="rounded-lg bg-slate-50 p-3">
        <p className="text-sm font-medium text-brand-navy">We could not confirm this payment with M-Pesa</p>
        <p className="mt-1 text-xs leading-relaxed text-slate-600">
          If you got an M-Pesa SMS, your payment is safe. Show that SMS to the shop and they will confirm your order. Please do not pay again.
        </p>
      </div>
      {/* The shop's Call and WhatsApp, only when the shop shared them. */}
      {contacts && <ShopContactButtons contacts={contacts} shopName={row.shopName || row.slug} />}
    </div>
  );
}
