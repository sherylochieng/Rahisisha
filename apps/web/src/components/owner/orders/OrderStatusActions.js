// =============================================================================
// FILE: apps/web/src/components/owner/orders/OrderStatusActions.js   (Week 30 Day 4, owner orders screen)
// =============================================================================
//
// RELATED FILES
//   apps/web/docs/src/components/owner/orders/OrderStatusActions.md   its guide
//   apps/web/src/lib/orderSteps.js   nextStepsFor(): the moves the API allows from each status (never repeated here)
//   apps/web/src/lib/api.js   api.updateOrderStatus (PATCH /orders/:id) with the optional courier
//   apps/web/src/components/owner/orders/OrderDetailPanel.js   the parent: receives onMoved
//   apps/api/src/controllers/orders.controller.js   updateOrderStatus: the state machine and the courier rules
//
// WHY THIS FILE EXISTS: the buttons that move an order along (Mark packed, Mark sent, Customer collected, Mark delivered) and the Cancel button. Marking Sent opens a small optional box for the courier or rider and a reference.
// WHY IMPORTANT: this is how the order's status becomes true. The courier text is what the "on its way" message and the owner's records use later.
// DANGER: 1. Buttons come from nextStepsFor, which mirrors the API's state machine; never hard-code moves here. 2. Cancel is two taps (the second says Yes, cancel). A PAID order that is cancelled is NOT refunded by this app yet; the confirm text says so, so the owner refunds the customer herself. 3. The courier is optional: the owner who is her own rider just confirms.
// WHAT IT SOLVES: Real life: Amina presses Mark sent, types "G4S" and a waybill number, taps Confirm sent. The status becomes Sent and the courier is saved on the order.
// SYSTEM DESIGN: web component layer with small local state (courier box open, typed text, busy, error). Panel -> OrderStatusActions({ order, onMoved }) -> api.updateOrderStatus -> API state machine -> the order row comes back -> onMoved. The API refuses illegal moves with 409.
// SYSTEM DESIGN PRINCIPLE: defence in depth (buttons follow the state machine, the API enforces it), least surprise (a destructive action needs a second tap and an honest warning), single source of truth for moves (lib/orderSteps.js).
// RULES: 1. Next moves come from nextStepsFor(status). 2. Moving to sent opens the courier box first. 3. Cancel exists for paid, packed and sent orders. 4. One request at a time (busy). 5. Courier fields are at most 80 characters each (the API also checks).
// HOW TO USE: <OrderStatusActions order={order} onMoved={(row) => ...} />
// REUSE IN FUTURE PROJECTS: a salon booking app (Confirm, Done, Cancel), a farm produce marketplace (Packed, On the truck, Delivered). Copy the component, change the moves list in your lib file.
// WHEN SOMETHING GOES WRONG: a button answers 409 -> the order moved elsewhere (another device); reload the panel. The courier is not saved -> it is only saved when moving to Sent. "Could not update" with 400 -> a courier text is too long.
// =============================================================================
//
// EXPLAINED PIECE BY PIECE (simple words, real life)
//   PIECE 1  move()          send the new status (and the courier for Sent) to the API.
//   PIECE 2  the courier box  two optional boxes that appear when you press Mark sent.
//   PIECE 3  the move buttons the next steps from the state machine.
//   PIECE 4  Cancel           two taps, with an honest warning for a paid order.

'use client';

import { useState } from 'react';
import { api } from '../../../lib/api';
import { nextStepsFor } from '../../../lib/orderSteps';

// Statuses from which the API allows cancelling.
const CANCELLABLE = ['paid', 'packed', 'sent'];

export default function OrderStatusActions({ order, onMoved }) {
  const [courierOpen, setCourierOpen] = useState(false);
  const [courierName, setCourierName] = useState('');
  const [courierRef, setCourierRef] = useState('');
  const [confirmCancel, setConfirmCancel] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const moves = nextStepsFor(order.status);
  const canCancel = CANCELLABLE.includes(order.status);
  if (moves.length === 0 && !canCancel) return null;

  // PIECE 1: one request. extra carries the courier when moving to sent.
  async function move(status, extra = {}) {
    if (busy) return;
    setError('');
    setBusy(true);
    try {
      const res = await api.updateOrderStatus(order.orderId, status, extra);
      setCourierOpen(false);
      setConfirmCancel(false);
      onMoved(res.data);
    } catch (err) {
      setError((err.details && (err.details.courierName || err.details.courierRef)) || err.message || 'Could not update the order. Try again.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <section aria-label="Update the order" className="space-y-2">
      {/* PIECE 2: the courier box, only while moving to Sent. */}
      {courierOpen && (
        <div className="rounded-xl border border-gray-200 bg-gray-50 p-3">
          <p className="text-sm font-semibold text-brand-navy">Who is taking it? (optional)</p>
          <label htmlFor={`courier-${order.orderId}`} className="sr-only">Courier or rider</label>
          <input
            id={`courier-${order.orderId}`}
            value={courierName}
            onChange={(e) => setCourierName(e.target.value)}
            maxLength={80}
            placeholder="Courier or rider, e.g. G4S"
            className="mt-2 h-10 w-full rounded-xl border border-gray-300 bg-white px-3 text-base text-brand-navy outline-none focus:border-brand-navy"
          />
          <label htmlFor={`courier-ref-${order.orderId}`} className="sr-only">Reference or phone number</label>
          <input
            id={`courier-ref-${order.orderId}`}
            value={courierRef}
            onChange={(e) => setCourierRef(e.target.value)}
            maxLength={80}
            placeholder="Reference or phone number"
            className="mt-2 h-10 w-full rounded-xl border border-gray-300 bg-white px-3 text-base text-brand-navy outline-none focus:border-brand-navy"
          />
          <div className="mt-2 flex gap-2">
            <button type="button" disabled={busy} onClick={() => move('sent', { courierName, courierRef })} className="h-10 flex-1 rounded-xl bg-brand-orange px-4 text-sm font-bold text-white disabled:opacity-60">
              Confirm sent
            </button>
            <button type="button" disabled={busy} onClick={() => setCourierOpen(false)} className="h-10 rounded-xl border border-gray-300 px-4 text-sm font-medium text-gray-600">
              Back
            </button>
          </div>
        </div>
      )}

      {/* PIECE 3: the move buttons. Hidden while the courier box is open. */}
      {!courierOpen && moves.length > 0 && (
        <div className="flex flex-col gap-2 sm:flex-row">
          {moves.map((step) => (
            <button
              key={step.status}
              type="button"
              disabled={busy}
              onClick={() => (step.status === 'sent' ? setCourierOpen(true) : move(step.status))}
              className="h-11 flex-1 rounded-xl bg-brand-orange px-4 text-sm font-bold text-white hover:opacity-90 active:scale-95 disabled:opacity-60"
            >
              {step.label}
            </button>
          ))}
        </div>
      )}

      {/* PIECE 4: Cancel, two taps. */}
      {!courierOpen && canCancel && !confirmCancel && (
        <button type="button" onClick={() => setConfirmCancel(true)} className="h-10 w-full rounded-xl border border-red-300 px-4 text-sm font-medium text-red-700 hover:bg-red-50">
          Cancel order
        </button>
      )}
      {!courierOpen && confirmCancel && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-3">
          <p className="text-sm text-red-800">
            Cancel this order?
            {order.status !== 'created' && ' The customer has already paid. This app does not refund yet, so you must refund them yourself.'}
          </p>
          <div className="mt-2 flex gap-2">
            <button type="button" disabled={busy} onClick={() => move('cancelled')} className="h-10 flex-1 rounded-xl bg-red-600 px-4 text-sm font-bold text-white disabled:opacity-60">
              Yes, cancel
            </button>
            <button type="button" disabled={busy} onClick={() => setConfirmCancel(false)} className="h-10 rounded-xl border border-gray-300 bg-white px-4 text-sm font-medium text-gray-600">
              No, keep it
            </button>
          </div>
        </div>
      )}

      {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
    </section>
  );
}
