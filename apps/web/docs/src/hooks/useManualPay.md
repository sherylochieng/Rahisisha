# useManualPay.js

**FILE: apps/web/src/hooks/useManualPay.js** 

This guide is generated from the file's own header and the comment above every piece of code, so the two always agree. If you change the code, change its comments and re-read this guide.

## RELATED FILES

- [src/hooks/useManualPay.js](../../../src/hooks/useManualPay.js) : the code itself.
- [apps/web/docs/src/hooks/useManualPay.md](useManualPay.md) : the guide for this file.
- [apps/web/src/components/shop/ManualPayView.js](../../../src/components/shop/ManualPayView.js) : the only caller; it draws the card and the buttons.
- [apps/web/src/lib/manualPay.js](../../../src/lib/manualPay.js) : isManualAnswer (what counts as a hand payment).
- [apps/web/src/lib/checkoutApi.js](../../../src/lib/checkoutApi.js) : startPayment (gets the card), sayPaid, fetchOrderStatus.
- [apps/web/src/components/shop/CheckoutFlow.js](../../../src/components/shop/CheckoutFlow.js) : switches to the normal receipt screen when onPaid fires.
- [apps/api/src/controllers/checkout.controller.js](../../../../api/src/controllers/checkout.controller.js) : the other end (pay, said-paid, order status).

## WHY THIS FILE EXISTS

three jobs with timing: load the card, tell the shop "I have paid", and watch (gently) for the owner pressing Mark as paid.

## WHY IMPORTANT

this is the shopper's whole experience of paying by hand. A card that never loads, or a screen that never notices the confirmation, loses trust.

## DANGER

1. The loop must stop when the screen closes (cancelled flag) or it keeps using the customer's data. 2. "Paid" is decided by the server only; this hook asks, never decides. 3. A card request that fails because the order is no longer payable means: go and ask the normal status screen.

## WHAT IT SOLVES

Amina pays the till, taps I have paid, and a few minutes later her screen turns into the paid receipt without her doing anything.

## SYSTEM DESIGN PRINCIPLE

the server is the single source of truth about money; polling with back-off; one job per hook.

## SYSTEM DESIGN

layer = hook. Flow: ManualPayView -> [useManualPay] -> POST /pay (card), POST /said-paid, GET /orders/:id (poll every 8 s, then 20 s) -> onPaid. Scale: one light request per waiting customer.

## RULES

1) load the card once. 2) poll only while the screen is open. 3) stop at paid or packed. 4) failing to load the card calls onNotPayable so the normal status screen takes over.

## HOW TO USE

const m = useManualPay({ slug, orderId, onPaid, onNotPayable }); m.card, m.loading, m.error, m.saidPaid, m.sayPaid()

## REUSE IN FUTURE PROJECTS

1) School fees: parent pays a paybill by hand, school confirms. 2) Farm marketplace: buyer transfers, farmer confirms. Swap the three api calls.

## WHEN SOMETHING GOES WRONG

card never shows -> startPayment failed (read m.error). Screen never turns green -> the owner has not pressed Mark as paid yet.

## LINE BY LINE

Each block below is the real code. The plain-words explanation is the comment that sits above it in the file.

```js
import { useCallback, useEffect, useRef, useState } from 'react';
import { startPayment, sayPaid as sayPaidApi, fetchOrderStatus } from '../lib/checkoutApi';
import { isManualAnswer } from '../lib/manualPay';
```

Plain words: this block is explained by the comments written inside it (see the code above).

```js
const FAST_MS = 8000;
const SLOW_MS = 20000;
const SLOW_AFTER_MS = 120000;
```

Plain words: this block is explained by the comments written inside it (see the code above).

```js
export function useManualPay({ slug, orderId, onPaid, onNotPayable }) {
  // WHAT THIS IS: the card from the API, a loading flag, and the shopper's "I have paid" state.
  const [card, setCard] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [saidPaid, setSaidPaid] = useState(false);
  const [saying, setSaying] = useState(false);
  // Latest callbacks, so the effects below do not restart when the parent re-renders.
  const paidRef = useRef(onPaid);
  const notPayableRef = useRef(onNotPayable);
  paidRef.current = onPaid;
  notPayableRef.current = onNotPayable;

  // PIECE 1: load the card once.
  useEffect(() => {
    let cancelled = false;
    (async () => {
      const r = await startPayment(slug, orderId);
      if (cancelled) return;
      if (r.ok && isManualAnswer(r.data)) {
        setCard(r.data);
        setLoading(false);
      } else if (r.ok || r.error.code === 'conflict' || r.error.status === 409 || r.error.status === 404) {
        // Not a hand payment any more (paid, cancelled, or another kind): let the normal status screen decide.
        notPayableRef.current?.();
      } else {
        setError(r.error.message);
        setLoading(false);
      }
    })();
    return () => { cancelled = true; };
  }, [slug, orderId]);

  // PIECE 2: once the card is on screen, ask now and then whether the owner confirmed.
  useEffect(() => {
    if (!card) return undefined;
    let cancelled = false;
    let timer;
    const startedAt = Date.now();
    async function tick() {
      const r = await fetchOrderStatus(slug, orderId);
      if (cancelled) return;
      if (r.ok && (r.data.orderStatus === 'paid' || r.data.orderStatus === 'packed' || r.data.payment?.status === 'paid')) {
        paidRef.current?.();
        return;
      }
      timer = setTimeout(tick, Date.now() - startedAt > SLOW_AFTER_MS ? SLOW_MS : FAST_MS);
    }
    timer = setTimeout(tick, FAST_MS);
    return () => { cancelled = true; clearTimeout(timer); };
  }, [card, slug, orderId]);

  // PIECE 3: "I have paid". Safe to tap twice: the API keeps the first time.
  const sayPaid = useCallback(async () => {
    if (saying) return;
    setSaying(true);
    setError('');
    const r = await sayPaidApi(slug, orderId);
    setSaying(false);
    if (r.ok) setSaidPaid(true);
    else setError(r.error.message);
  }, [slug, orderId, saying]);

  return { card, loading, error, saidPaid, saying, sayPaid };
}
```

Plain words: this block is explained by the comments written inside it (see the code above).

## WHEN SOMETHING GOES WRONG / WHEN A TEST FAILS

card never shows -> startPayment failed (read m.error). Screen never turns green -> the owner has not pressed Mark as paid yet.

## If you only read this part

- **Why This File Exists:** three jobs with timing: load the card, tell the shop "I have paid", and watch (gently) for the owner pressing Mark as paid.
- **What It Solves:** Amina pays the till, taps I have paid, and a few minutes later her screen turns into the paid receipt without her doing anything.
- **How To Use:** const m = useManualPay({ slug, orderId, onPaid, onNotPayable }); m.card, m.loading, m.error, m.saidPaid, m.sayPaid()
