// =============================================================================
// FILE: apps/web/src/components/owner/orders/OrderMessageSteps.js   (Week 30 Day 4, owner orders screen)
// =============================================================================
//
// RELATED FILES
//   apps/web/docs/src/components/owner/orders/OrderMessageSteps.md   its guide
//   apps/web/src/lib/ownerMessages.js   stepStates() (the rows) and messageLink() (the wa.me address and the text)
//   apps/web/src/lib/api.js   api.markMessageSent (PATCH /orders/:id/messages): saves the Messaged tick
//   apps/web/src/components/owner/orders/OrderDetailPanel.js   the parent: owns the order and receives onSent
//   apps/api/src/controllers/ownerOrders.controller.js   markMessageSent: the API door and its rules
//
// WHY THIS FILE EXISTS: it is the list of WhatsApp messages for one order (ask where to deliver, the delivery fee, packed, on its way, delivered). Each row has a Send button that opens WhatsApp with the message typed and remembers that the owner sent it.
// WHY IMPORTANT: customers who are told the fee and the status call the shop less and pay the delivery fee sooner. The ticks show the owner at a glance who still needs a message.
// DANGER: 1. The owner is the one who presses send in WhatsApp; the app cannot know the message was delivered. The tick means "WhatsApp was opened for this step". 2. The tick is saved when the button is tapped; a failed save is silent on purpose (the message still opens) and the tick simply does not appear. 3. Rows are built only from an order that is FULLY loaded; never render this for a half-loaded order.
// WHAT IT SOLVES: Real life: Amina taps Send beside "Delivery fee and how to pay". WhatsApp opens with "Hi Wanjiru, delivery for order A41F is KES 200 ...". The row gets a green tick and the card in the list says "Fee message sent".
// SYSTEM DESIGN: web component layer with no state of its own. Panel -> OrderMessageSteps({ order, shop, onSent }) -> <a href=wa.me> + api.markMessageSent -> API. The wording and the rules are in lib/ownerMessages.js.
// SYSTEM DESIGN PRINCIPLE: functional core and imperative shell, least surprise (nothing is ever sent automatically; the owner reads and can edit the text first), idempotency (tapping Send again just reopens WhatsApp; the API adds a step once).
// RULES: 1. Rows: done (tick), now (orange number), missed (grey, still sendable), later (disabled). 2. A disabled Send says why (later, save the fee first, no valid number). 3. The link opens in a new tab with rel="noopener noreferrer".
// HOW TO USE: <OrderMessageSteps order={order} shop={shop} onSent={(list) => patch({ messagesSent: list })} />
// REUSE IN FUTURE PROJECTS: a salon booking app (confirm, remind, thank-you messages), a farm produce marketplace (order received, on the truck, delivered). Copy the component and the lib file; change the wording and step names.
// WHEN SOMETHING GOES WRONG: Send is grey -> read the small reason beside it. WhatsApp opens empty -> the order has no valid number. The tick does not appear -> PATCH /orders/:id/messages failed (Network tab).
// =============================================================================
//
// EXPLAINED PIECE BY PIECE (simple words, real life)
//   PIECE 1  stepStates(order)   the rows and their state, prepared by the lib file.
//   PIECE 2  the badge           a tick for done, the step number otherwise.
//   PIECE 3  the Send link       opens WhatsApp with the message typed, and saves the tick.

'use client';

import { api } from '../../../lib/api';
import { stepStates, messageLink } from '../../../lib/ownerMessages';

// The look of the small number or tick on the left of each row.
const BADGE = {
  done: 'bg-green-600 text-white',
  now: 'bg-brand-orange text-white',
  missed: 'bg-gray-300 text-gray-700',
  later: 'bg-gray-100 text-gray-400',
};

export default function OrderMessageSteps({ order, shop, onSent }) {
  // PIECE 1: the rows.
  const rows = stepStates(order);
  if (rows.length === 0) return null;

  // Save the tick. Silent on failure: the message already opened and the owner is not blocked.
  function remember(key) {
    api
      .markMessageSent(order.orderId, key)
      .then((res) => {
        if (res && res.data && Array.isArray(res.data.messagesSent)) onSent(res.data.messagesSent);
      })
      .catch(() => {});
  }

  return (
    <section aria-label="Messages to the customer">
      <h3 className="text-sm font-semibold text-brand-navy">Messages to {(order.customer && order.customer.name && order.customer.name.split(/\s+/)[0]) || 'the customer'}</h3>
      <ul className="mt-1 divide-y divide-gray-100">
        {rows.map((row, i) => {
          const link = messageLink(row.key, order, shop);
          return (
            <li key={row.key} className="flex items-center gap-2 py-2 text-sm">
              {/* PIECE 2 */}
              <span className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[11px] font-semibold ${BADGE[row.state]}`} aria-hidden="true">
                {row.state === 'done' ? '✓' : i + 1}
              </span>
              <span className={`min-w-0 flex-1 ${row.state === 'later' ? 'text-gray-400' : 'text-brand-navy'}`}>
                {row.label}
                {row.state === 'missed' && <span className="ml-1 text-xs text-gray-500">(not sent)</span>}
              </span>
              {/* PIECE 3 */}
              {row.enabled && link.href ? (
                <a
                  href={link.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => remember(row.key)}
                  className={`inline-flex h-8 shrink-0 items-center gap-1 rounded-lg px-3 text-xs font-bold active:scale-95 ${
                    row.state === 'done' ? 'border border-gray-300 text-gray-600 hover:bg-gray-50' : 'bg-green-600 text-white hover:opacity-90'
                  }`}
                >
                  <i className="ti ti-brand-whatsapp" aria-hidden="true" />
                  {row.state === 'done' ? 'Send again' : 'Send'}
                </a>
              ) : (
                <span className="shrink-0 text-xs text-gray-400">{row.why}</span>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
