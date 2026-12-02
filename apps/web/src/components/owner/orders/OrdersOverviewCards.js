// =============================================================================
// FILE: apps/web/src/components/owner/orders/OrdersOverviewCards.js   (Week 30 Day 4, owner orders screen)
// =============================================================================
//
// RELATED FILES
//   apps/web/docs/src/components/owner/orders/OrdersOverviewCards.md   its guide
//   apps/web/src/lib/ownerOrdersView.js   overviewCards(): decides what each card says and which filter it opens
//   apps/web/src/components/owner/orders/OwnerOrdersScreen.js   the parent: passes the overview and receives onPick
//   apps/web/src/hooks/useOrdersOverview.js   where the numbers come from
//   apps/api/src/controllers/ownerOrders.controller.js   GET /v1/orders/overview, the source of every number
//
// WHY THIS FILE EXISTS: the four cards at the top of the Orders screen give the owner a quick glance (New orders, Need fee message, Packed / Sent, Today) and double as shortcuts: tapping a card shows that list.
// WHY IMPORTANT: this is the first thing the owner sees each morning. A missing "New orders" number means a paid customer waits.
// DANGER: 1. It only DRAWS; every number and rule comes from lib/ownerOrdersView.js. Never compute a count here. 2. Cards are real buttons (keyboard and screen readers work); keep the aria-pressed state. 3. A null number is drawn as a dash, never as 0, because 0 would claim "nothing to do" before the answer arrives.
// WHAT IT SOLVES: Real life: Amina opens Orders at 8 am, sees "3" on the orange New orders card, taps it, and the list shows exactly those three.
// SYSTEM DESIGN: web component layer, thin and presentational. Screen -> OrdersOverviewCards({ overview, activeFilter, onPick }) -> buttons. No fetching, no state.
// SYSTEM DESIGN PRINCIPLE: functional core and imperative shell (this is the shell), single source of truth (cards come from one lib function), accessibility (buttons with pressed state).
// RULES: 1. Four cards: New orders, Need fee message, To pack / on the way, Today. 2. Tapping a filter card calls onPick(filterKey); tapping it again (when active) shows All. 3. Today is not tappable.
// HOW TO USE: <OrdersOverviewCards overview={overview} activeFilter={filter} onPick={setFilter} />
// REUSE IN FUTURE PROJECTS: a salon booking app (cards: new bookings, reminders to send, today's takings), a school fee tracker (cards: unpaid pupils, receipts to send). Copy the component, keep the card list coming from your lib function.
// WHEN SOMETHING GOES WRONG: all cards show dashes -> the overview request failed (Network tab: GET /orders/overview). A card opens the wrong list -> its filter key in ownerOrdersView.js overviewCards(). Layout breaks on a phone -> the grid classes below.
// =============================================================================
//
// EXPLAINED PIECE BY PIECE (simple words, real life)
//   PIECE 1  show()        a number, or a dash while we do not know it yet.
//   PIECE 2  FilterCard    a tappable tile that opens a list (New orders, Need fee message).
//   PIECE 3  SplitCard     one tile with two tappable numbers (packed and sent).
//   PIECE 4  InfoCard      a plain tile (Today).

'use client';

import { overviewCards } from '../../../lib/ownerOrdersView';

// PIECE 1: null means "not known yet": draw a dash, never a 0.
const show = (value) => (value === null || value === undefined ? '–' : value);

// PIECE 2: a tile that is a button. active = this list is showing now (orange ring).
function FilterCard({ card, active, onPick }) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={() => onPick(active ? 'all' : card.filter)}
      className={`rounded-2xl border bg-white p-3 text-left transition active:scale-[0.98] ${
        active ? 'border-brand-orange bg-orange-50' : 'border-gray-200 hover:border-gray-300'
      }`}
    >
      <p className="text-xs text-gray-500">{card.label}</p>
      <p className="mt-1 text-2xl font-bold text-brand-orange">{show(card.value)}</p>
      <p className="text-xs text-gray-500">{card.hint}</p>
    </button>
  );
}

// PIECE 3: one tile, two numbers. Each number is its own button.
function SplitCard({ card, activeFilter, onPick }) {
  return (
    <div className="rounded-2xl border border-gray-200 bg-white p-3">
      <p className="text-xs text-gray-500">{card.label}</p>
      <div className="mt-1 flex items-end gap-4">
        {card.parts.map((part) => {
          const active = activeFilter === part.filter;
          return (
            <button
              key={part.filter}
              type="button"
              aria-pressed={active}
              onClick={() => onPick(active ? 'all' : part.filter)}
              className={`rounded-lg px-1.5 py-0.5 text-left active:scale-95 ${active ? 'bg-orange-100 ring-1 ring-brand-orange' : 'hover:bg-orange-50'}`}
            >
              <span className="text-2xl font-bold text-brand-orange">{show(part.value)}</span>
              <span className="ml-1 text-xs text-gray-500">{part.label}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

// PIECE 4: a tile that only informs.
function InfoCard({ card }) {
  return (
    <div className="rounded-2xl border border-gray-200 bg-white p-3">
      <p className="text-xs text-gray-500">{card.label}</p>
      <p className="mt-1 text-xl font-bold text-brand-orange">{show(card.value)}</p>
      <p className="text-xs text-gray-500">{card.hint}</p>
    </div>
  );
}

export default function OrdersOverviewCards({ overview, activeFilter, onPick }) {
  const cards = overviewCards(overview);
  return (
    <section aria-label="Orders at a glance" className="grid grid-cols-2 gap-3 lg:grid-cols-4">
      {cards.map((card) => {
        if (card.kind === 'filter') return <FilterCard key={card.id} card={card} active={activeFilter === card.filter} onPick={onPick} />;
        if (card.kind === 'split') return <SplitCard key={card.id} card={card} activeFilter={activeFilter} onPick={onPick} />;
        return <InfoCard key={card.id} card={card} />;
      })}
    </section>
  );
}
