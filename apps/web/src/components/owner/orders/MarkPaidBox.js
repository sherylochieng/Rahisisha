'use client';

/**
 * FILE: apps/web/src/components/owner/orders/MarkPaidBox.js   (Week 31 Day 3, How customers buy: "Mark as paid" inside the order panel)
 * ALSO RELATED (Week 31 Day 4): apps/web/src/components/owner/payments/WaitingList.js : the Payments Waiting for payment tab uses the compact layout of this box (compact prop); apps/web/src/lib/paymentReceipt.js : the receipt button shown after a confirmation.
 *
 * RELATED FILES:
 *  - apps/web/docs/src/components/owner/orders/MarkPaidBox.md : the guide for this file.
 *  - apps/web/src/hooks/useMarkPaid.js : state and request.
 *  - apps/web/src/lib/markPaid.js : paymentFacts (the "Customer says they paid" flag).
 *  - apps/web/src/components/owner/orders/OrderDetailPanel.js : draws this box when showMarkPaid() is true.
 *  - apps/web/src/components/shared/FormError.js : the red message.
 *  - apps/web/tests/buyingLayout.test.mjs : checks the box is wired.
 *
 * WHY THIS FILE EXISTS: the owner sees the money in her M-Pesa and confirms the order here, with an optional code.
 * WHY IMPORTANT: it is the only way an order paid to a till or number becomes Paid.
 * DANGER: only press it after you really see the money. The order will then say "Confirmed by you".
 * WHAT IT SOLVES: Zawadi checks her phone, sees KES 1,500, pastes the code, taps the button.
 * SYSTEM DESIGN: layer = component. Flow: OrderDetailPanel -> [MarkPaidBox] -> useMarkPaid -> API.
 * SYSTEM DESIGN PRINCIPLE: thin component, one job, labelled input with its error attached.
 * RULES: 1) code optional. 2) one orange button. 3) warn that this is the owner's word.
 * HOW TO USE: <MarkPaidBox orderId={order.orderId} saidPaid={facts.saidPaid} onPaid={moved} />
 * REUSE IN FUTURE PROJECTS: 1) School fees: "Mark fee as received". 2) Farm marketplace: "Mark transfer received".
 * WHEN SOMETHING GOES WRONG: button does nothing -> a red message is showing under the box.
 *
 * WHY IT IS USED:
 *      The one Mark as paid form, with an optional M-Pesa code. It is called whenever the owner opens the screen or the request this file serves; without it the owner would see nothing or the old behaviour.
 *
 * PRACTICAL EXAMPLE:
 *      Real life: Wanjiru confirms KES 3,500 in the Waiting row and types the code QK12ABC.
 *
 * DECISIONS:
 *      Kept as one small file with one job (separation of concerns) and shared helpers instead of copied logic (DRY); changed additively in Week 31 Day 4.
 *
 * WHERE USED:
 *      See RELATED FILES at the top of this file; the app wires it in through its normal import or route.
 *
 * TRADEOFFS:
 *      Gain: one place to change and one place to test. Cost: a reader must follow one import to see the whole picture. Change this only when the behaviour itself changes.
 *
 * EXPLAINED PIECE BY PIECE:
 *      Read the comment above each block of code in this file: each says what the piece does, why it exists and what could go wrong, in plain words.
 */

import { useMarkPaid } from '../../../hooks/useMarkPaid';
import { THEME } from '../../../lib/theme';
import FormError from '../../shared/FormError';

// (Week 31 Day 4) compact: the one-line layout used inside the Payments list (code box and button side by side, no amber card, no long help words).
// Same hook, same checks, same button: only the layout differs, so there is still ONE Mark as paid.
// The box id carries the order id in compact mode because a list has many boxes on one page and ids must be unique.
export default function MarkPaidBox({ orderId, saidPaid, onPaid, compact = false }) {
  const m = useMarkPaid(orderId, onPaid);
  const boxId = compact ? `mark-code-${orderId}` : 'mark-code';
  if (compact) {
    return (
      <form onSubmit={m.submit} noValidate className="flex flex-wrap items-start gap-2">
        <div>
          <label htmlFor={boxId} className="sr-only">M-Pesa code (optional)</label>
          <input
            id={boxId}
            autoComplete="off"
            autoCapitalize="characters"
            maxLength={16}
            placeholder="M-Pesa code (optional)"
            value={m.code}
            onChange={(e) => m.setCode(e.target.value)}
            aria-invalid={m.problem ? 'true' : 'false'}
            aria-describedby={m.problem ? `${boxId}-error` : undefined}
            className={`w-44 ${THEME.field}`}
          />
          <FormError id={`${boxId}-error`} message={m.problem} className="mt-1" />
          <FormError message={m.error} className="mt-1" />
        </div>
        <button
          type="submit"
          disabled={m.loading}
          aria-busy={m.loading}
          className="rounded-lg bg-brand-orange px-3 py-2 text-sm font-semibold text-white hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {m.loading ? 'Saving...' : 'Mark as paid'}
        </button>
      </form>
    );
  }
  return (
    <form onSubmit={m.submit} noValidate className="rounded-2xl border border-amber-200 bg-amber-50 p-4">
      <p className="text-sm font-bold text-brand-navy">Waiting for payment</p>
      {saidPaid && <p className="mt-1 text-sm font-semibold text-amber-800">The customer says they paid. Check your M-Pesa.</p>}
      <p className="mt-1 text-xs text-gray-600">Press the button only after you see the money. The order will then say Confirmed by you.</p>
      <label htmlFor="mark-code" className={`mt-3 block ${THEME.fieldLabel}`}>M-Pesa code (optional)</label>
      <input
        id="mark-code"
        autoComplete="off"
        autoCapitalize="characters"
        maxLength={16}
        placeholder="QWE12ABCD3"
        value={m.code}
        onChange={(e) => m.setCode(e.target.value)}
        aria-invalid={m.problem ? 'true' : 'false'}
        aria-describedby={m.problem ? 'mark-code-error' : undefined}
        className={`mt-1 w-full ${THEME.field}`}
      />
      <FormError id="mark-code-error" message={m.problem} className="mt-2" />
      <FormError message={m.error} className="mt-2" />
      <button
        type="submit"
        disabled={m.loading}
        aria-busy={m.loading}
        className="mt-3 rounded-lg bg-brand-orange px-4 py-2 text-sm font-semibold text-white hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60"
      >
        {m.loading ? 'Saving...' : 'Mark as paid'}
      </button>
    </form>
  );
}
