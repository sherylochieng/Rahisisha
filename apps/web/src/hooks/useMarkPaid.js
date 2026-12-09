'use client';

/**
 * FILE: apps/web/src/hooks/useMarkPaid.js   (Week 31 Day 3, How customers buy: the owner presses Mark as paid)
 * ALSO RELATED (Week 31 Day 4): onPaid now receives what was saved ({} or { code }) so apps/web/src/components/owner/payments/WaitingList.js can build the WhatsApp receipt (apps/web/src/lib/paymentReceipt.js).
 *
 * RELATED FILES:
 *  - apps/web/docs/src/hooks/useMarkPaid.md : the guide for this file.
 *  - apps/web/src/components/owner/orders/MarkPaidBox.js : the only caller.
 *  - apps/web/src/lib/markPaid.js : codeProblem, markPaidBody (the rules).
 *  - apps/web/src/lib/api.js : api.markOrderPaid (POST /orders/:id/mark-paid).
 *  - apps/web/src/hooks/useFormState.js : loading and error state.
 *  - apps/api/src/controllers/ownerPayment.controller.js : the other end.
 *  - apps/web/tests/buyingView.test.mjs : tests the rules this hook calls.
 *
 * WHY THIS FILE EXISTS: holds the typed code, the red message, and the request, so the box only draws.
 * WHY IMPORTANT: this is the moment an order becomes paid by the owner's word. It must send once and tell the truth.
 * DANGER: never call onPaid before the API says OK. A double tap must not send twice (loading blocks it).
 * WHAT IT SOLVES: Zawadi pastes the code, taps Mark as paid, the order moves to Paid and the panel refreshes.
 * SYSTEM DESIGN: layer = hook. Flow: box -> [useMarkPaid] -> POST /v1/orders/:id/mark-paid -> onPaid(). One request per tap; the API is idempotent-safe (409 if already paid).
 * SYSTEM DESIGN PRINCIPLE: functional core + thin hook, defence in depth.
 * RULES: 1) quick-check the code first. 2) block while sending. 3) show the API message on failure, including "already paid" (409).
 * HOW TO USE: const m = useMarkPaid(orderId, onPaid); m.code, m.setCode(v), m.problem, m.error, m.loading, m.submit(event)
 * REUSE IN FUTURE PROJECTS: 1) School fees: confirm a fee by hand. 2) Farm marketplace: confirm a bank transfer. Swap the lib file and the path.
 * WHEN SOMETHING GOES WRONG: error "not payable" -> the order was already paid or cancelled; reload the panel.
 *
 * WHY IT IS USED:
 *      The hook that sends Mark as paid and reports success. It is called whenever the owner opens the screen or the request this file serves; without it the owner would see nothing or the old behaviour.
 *
 * PRACTICAL EXAMPLE:
 *      Real life: after saving, the row shows Paid and the receipt link without a reload.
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

import { useState } from 'react';
import { api } from '../lib/api';
import { useFormState } from './useFormState';
import { codeProblem, markPaidBody } from '../lib/markPaid';

export function useMarkPaid(orderId, onPaid) {
  const { error, loading, startSubmit, failSubmit, resetSubmit } = useFormState();
  // WHAT THIS IS: the code the owner typed (optional) and the red message under the box.
  const [code, setCodeState] = useState('');
  const [problem, setProblem] = useState('');

  // Any typing clears the red message.
  function setCode(value) {
    setCodeState(value);
    setProblem('');
  }

  async function submit(event) {
    event?.preventDefault?.();
    if (loading) return;
    const quick = codeProblem(code);
    if (quick) { setProblem(quick); return; }
    startSubmit();
    try {
      await api.markOrderPaid(orderId, markPaidBody(code));
      resetSubmit();
      // (Week 31 Day 4) tell the caller what was saved ({} or { code }), so the WhatsApp receipt can include the code. Callers that ignore it are unaffected.
      onPaid?.(markPaidBody(code));
    } catch (err) {
      const detail = err.details && typeof err.details.code === 'string' ? err.details.code : '';
      if (detail) { setProblem(detail); failSubmit(''); } else failSubmit(err.message || 'Could not mark this order as paid.');
    }
  }

  return { code, setCode, problem, error, loading, submit };
}
