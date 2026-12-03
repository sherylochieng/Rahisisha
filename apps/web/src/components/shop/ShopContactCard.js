// =============================================================================
// FILE: apps/web/src/components/shop/ShopContactCard.js   (Week 30 Day 3, shop profile)
// =============================================================================
//
// RELATED FILES
//   apps/web/docs/src/components/shop/ShopContactCard.md  its guide
//   apps/web/src/lib/shopContacts.js                      cleanContacts, whatsappHref, telHref, prettyNumber
//   apps/web/src/components/shop/PaymentStatus.js         shows it on the paid receipt
//   apps/web/src/components/market/MyOrdersView.js        shows it under a paid order
//   apps/api/src/controllers/checkout.controller.js       the order status answer that carries shopContacts (paid only)
//
// WHY THIS FILE EXISTS: the "Contact the shop" card a customer sees after paying: WhatsApp, call, delivery note and hours.
// WHY IMPORTANT: after paying, the customer should be able to reach the shop in one tap.
// DANGER: it must draw nothing when there are no contacts (owner switched them off, or nothing filled in).
// WHAT IT SOLVES: Real life: the card the shopkeeper hands you after you pay.
// SYSTEM DESIGN: component layer, no state. Receipt / Orders -> cleanContacts(...) -> THIS. The data only exists for paid orders (the API decides).
// SYSTEM DESIGN PRINCIPLE: separation of concerns, validate at the edge (links only from checked numbers).
// RULES: links are built only from checked numbers; the card draws nothing without contacts.
// HOW TO USE: <ShopContactCard contacts={contacts} shopName={name} />
// REUSE IN FUTURE PROJECTS: a salon app: "Call the salon" after booking.
// WHEN SOMETHING GOES WRONG: card missing on a paid order -> the owner switched contacts off, or the order was paid before this feature (no contacts saved).
// =============================================================================
import { prettyNumber, telHref, whatsappHref } from '../../lib/shopContacts';

// (Delivery tracker) heading: optional own title, e.g. 'Contact Amina's Boutique to arrange delivery'. Without it the title is unchanged.
// (Orders page) note: optional sentence under the heading, e.g. 'To follow up on your order, contact the shop below.'
// (Week 30 Day 4) message: optional ready-typed WhatsApp text, e.g. the order number, items and M-Pesa code. Without it the old hello line is used.
export default function ShopContactCard({ contacts, shopName = 'the shop', heading, note, message }) {
  if (!contacts) return null;
  const wa = whatsappHref(contacts.whatsappNumber, message || `Hello ${shopName}, I have just paid for my order.`);
  const tel = telHref(contacts.callNumber);

  return (
    <section aria-label={`Contact ${shopName}`} className="mt-3 rounded-lg border border-gray-200 bg-white p-4 text-left">
      <h3 className="text-sm font-bold text-brand-navy">{heading || `Contact ${shopName}`}</h3>
      {note && <p className="mt-1 text-xs text-slate-600">{note}</p>}
      {contacts.deliveryNote && <p className="mt-1 whitespace-pre-line break-words text-sm text-gray-800">{contacts.deliveryNote}</p>}
      {(wa || tel) && (
        <div className="mt-3 flex flex-wrap gap-2">
          {wa && (
            <a href={wa} target="_blank" rel="noopener noreferrer" className="flex h-11 flex-1 items-center justify-center rounded-lg bg-brand-orange px-4 text-sm font-bold text-white hover:bg-brand-orange-dark active:scale-95">
              WhatsApp {prettyNumber(contacts.whatsappNumber)}
            </a>
          )}
          {tel && (
            <a href={tel} className="flex h-11 flex-1 items-center justify-center rounded-lg border-2 border-brand-navy px-4 text-sm font-bold text-brand-navy hover:bg-gray-50 active:scale-95">
              Call {prettyNumber(contacts.callNumber)}
            </a>
          )}
        </div>
      )}
      {contacts.hours && <p className="mt-3 text-xs text-gray-600">Open: {contacts.hours}</p>}
      {contacts.area && <p className="mt-1 text-xs text-gray-600">Delivery areas: {contacts.area}</p>}
    </section>
  );
}
