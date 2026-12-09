// =============================================================================
// FILE: apps/web/src/components/owner/orders/OrderListCard.js   (Week 30 Day 4, owner orders screen)
// =============================================================================
//
// RELATED FILES
//   apps/web/docs/src/components/owner/orders/OrderListCard.md   its guide
//   apps/web/src/lib/ownerOrdersView.js   cardView(): turns one API row into the words on the card
//   apps/web/src/lib/ownerMessages.js   cardNote(): the "Fee message not sent" note (through cardView)
//   apps/web/src/components/owner/orders/OwnerOrdersScreen.js   the parent: draws one card per order
//   apps/api/src/controllers/orders.controller.js   GET /v1/orders, the rows this card draws
//
// WHY THIS FILE EXISTS: one order in the list: its position number, the customer, the order number, the amount, when it came, its status, a New tag when she has not opened it, and a small note about the next WhatsApp message.
// WHY IMPORTANT: this card is what the owner scans all day. The New tag and the note are how she knows what needs her attention.
// DANGER: 1. It only draws; the New rule and the note rule live in lib. 2. The whole card is ONE button (not a link) so tapping opens the panel without a page load; keep it a button for keyboard users. 3. The number on the card is the position in the CURRENT list, not a permanent order number; it changes when the owner filters or searches.
// WHAT IT SOLVES: Real life: Amina sees "1  Wanjiru M.  New", "#A41F, KES 1,500, 10:02", "Fee message not sent" in orange and knows the first thing to do.
// SYSTEM DESIGN: web component layer, presentational. Screen -> OrderListCard({ order, number, selected, onOpen }) -> one button. No fetching, no state.
// SYSTEM DESIGN PRINCIPLE: functional core and imperative shell, accessibility (a labelled button with a selected state).
// RULES: 1. Shows the number, name, New tag, ref, amount, time, status tag and message note. 2. The selected card has an orange left edge and a tinted background. 3. Unpaid and cancelled orders never show New.
// HOW TO USE: <OrderListCard order={row} number={index + 1} selected={row.id === selectedId} onOpen={open} />
// REUSE IN FUTURE PROJECTS: a salon booking app (a booking card with the client name, time and a "reminder not sent" note), a school fee tracker (a payment card). Copy the component and change the lib function that feeds it.
// WHEN SOMETHING GOES WRONG: the New tag never goes away -> opening an order did not call the API (check the Network tab for PATCH /orders/:id/opened). The note is missing -> the list row has no messages_sent (migration 041 not run).
// =============================================================================
//
// EXPLAINED PIECE BY PIECE (simple words, real life)
//   PIECE 1  cardView(order)   all the words for this card, prepared by the lib file.
//   PIECE 2  the number badge  a navy circle with 1, 2, 3 ... down the list.
//   PIECE 3  the note          an orange dot "not sent" or a green tick "sent" for the next WhatsApp message.

'use client';

import { cardView } from '../../../lib/ownerOrdersView';

export default function OrderListCard({ order, number, selected, onOpen }) {
  // PIECE 1: the prepared words.
  const card = cardView(order);

  return (
    <button
      type="button"
      onClick={() => onOpen(card.id)}
      aria-current={selected ? 'true' : undefined}
      aria-label={`Order ${number}, ${card.name}, ${card.tag.label}${card.isNew ? ', new' : ''}`}
      className={`flex w-full gap-3 rounded-2xl border px-3 py-3 text-left transition active:scale-[0.99] ${
        selected ? 'border-brand-orange bg-orange-50' : 'border-gray-200 bg-white hover:border-gray-300'
      }`}
    >
      {/* PIECE 2: the position number. */}
      <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-brand-navy text-xs font-semibold text-white" aria-hidden="true">
        {number}
      </span>

      <span className="min-w-0 flex-1">
        <span className="flex items-center justify-between gap-2">
          <span className="truncate text-sm font-semibold text-brand-navy">{card.name}</span>
          {card.isNew ? (
            <span className="shrink-0 rounded-full bg-orange-100 px-2 py-0.5 text-[10px] font-bold text-orange-800">New</span>
          ) : (
            <span className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-medium ${card.tag.classes}`}>{card.tag.label}</span>
          )}
        </span>
        <span className="mt-0.5 block text-xs text-gray-500">
          #{card.ref}
          <span className="mx-1.5 text-gray-300">|</span>
          <span className="font-semibold text-brand-orange">{card.amount}</span>
          <span className="mx-1.5 text-gray-300">|</span>
          {card.when}
        </span>
        {/* A New order still shows its status, small, so the owner sees both. */}
        {card.isNew && <span className={`mt-1 inline-block rounded-full px-2 py-0.5 text-[10px] font-medium ${card.tag.classes}`}>{card.tag.label}</span>}

        {/* (Week 31 Day 3, How customers buy) who vouched for the payment, or that the customer says they paid and is waiting for you to check. */}
        {card.saidPaid && <span className="mt-1 block text-[11px] font-semibold text-amber-700">Customer says they paid. Check your M-Pesa.</span>}
        {card.confirmedLabel && <span className="mt-1 block text-[11px] text-gray-500">{card.confirmedLabel}</span>}

        {/* PIECE 3: the message note. */}
        {card.note && (
          <span className={`mt-1 block text-[11px] ${card.note.kind === 'todo' ? 'text-orange-700' : 'text-green-700'}`}>
            {card.note.kind === 'todo' ? '● ' : '✓ '}
            {card.note.text}
          </span>
        )}
      </span>
    </button>
  );
}
