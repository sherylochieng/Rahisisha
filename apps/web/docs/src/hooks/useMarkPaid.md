# useMarkPaid.js

**FILE: apps/web/src/hooks/useMarkPaid.js** 

This guide is generated from the file's own header and the comment above every piece of code, so the two always agree. If you change the code, change its comments and re-read this guide.

## RELATED FILES

- [src/hooks/useMarkPaid.js](../../../src/hooks/useMarkPaid.js) : the code itself.
- [apps/web/docs/src/hooks/useMarkPaid.md](useMarkPaid.md) : the guide for this file.
- [apps/web/src/components/owner/orders/MarkPaidBox.js](../../../src/components/owner/orders/MarkPaidBox.js) : the only caller.
- [apps/web/src/lib/markPaid.js](../../../src/lib/markPaid.js) : codeProblem, markPaidBody (the rules).
- [apps/web/src/lib/api.js](../../../src/lib/api.js) : api.markOrderPaid (POST /orders/:id/mark-paid).
- [apps/web/src/hooks/useFormState.js](../../../src/hooks/useFormState.js) : loading and error state.
- [apps/api/src/controllers/ownerPayment.controller.js](../../../../api/src/controllers/ownerPayment.controller.js) : the other end.
- [apps/web/tests/buyingView.test.mjs](../../../tests/buyingView.test.mjs) : tests the rules this hook calls.

## WHY THIS FILE EXISTS

holds the typed code, the red message, and the request, so the box only draws.

## WHY IMPORTANT

this is the moment an order becomes paid by the owner's word. It must send once and tell the truth.

## DANGER

never call onPaid before the API says OK. A double tap must not send twice (loading blocks it).

## WHAT IT SOLVES

Zawadi pastes the code, taps Mark as paid, the order moves to Paid and the panel refreshes.

## SYSTEM DESIGN PRINCIPLE

functional core + thin hook, defence in depth.

## SYSTEM DESIGN

layer = hook. Flow: box -> [useMarkPaid] -> POST /v1/orders/:id/mark-paid -> onPaid(). One request per tap; the API is idempotent-safe (409 if already paid).

## RULES

1) quick-check the code first. 2) block while sending. 3) show the API message on failure, including "already paid" (409).

## HOW TO USE

const m = useMarkPaid(orderId, onPaid); m.code, m.setCode(v), m.problem, m.error, m.loading, m.submit(event)

## REUSE IN FUTURE PROJECTS

1) School fees: confirm a fee by hand. 2) Farm marketplace: confirm a bank transfer. Swap the lib file and the path.

## WHEN SOMETHING GOES WRONG

error "not payable" -> the order was already paid or cancelled; reload the panel.

## LINE BY LINE

Each block below is the real code. The plain-words explanation is the comment that sits above it in the file.

```js
import { useState } from 'react';
import { api } from '../lib/api';
import { useFormState } from './useFormState';
import { codeProblem, markPaidBody } from '../lib/markPaid';
```

Plain words: this block is explained by the comments written inside it (see the code above).

```js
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
      onPaid?.();
    } catch (err) {
      const detail = err.details && typeof err.details.code === 'string' ? err.details.code : '';
      if (detail) { setProblem(detail); failSubmit(''); } else failSubmit(err.message || 'Could not mark this order as paid.');
    }
  }

  return { code, setCode, problem, error, loading, submit };
}
```

Plain words: this block is explained by the comments written inside it (see the code above).

## WHEN SOMETHING GOES WRONG / WHEN A TEST FAILS

error "not payable" -> the order was already paid or cancelled; reload the panel.

## If you only read this part

- **Why This File Exists:** holds the typed code, the red message, and the request, so the box only draws.
- **What It Solves:** Zawadi pastes the code, taps Mark as paid, the order moves to Paid and the panel refreshes.
- **How To Use:** const m = useMarkPaid(orderId, onPaid); m.code, m.setCode(v), m.problem, m.error, m.loading, m.submit(event)

## Week 31 Day 4 update

After a successful save the hook now calls `onPaid(body)` with what was sent, so a row can show Paid and the receipt link without a reload.
