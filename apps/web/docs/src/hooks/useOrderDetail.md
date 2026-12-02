# **useOrderDetail.js**

**FILE:** `apps/web/src/hooks/useOrderDetail.js`

## RELATED FILES

- [apps/web/src/hooks/useOrderDetail.js](../../../src/hooks/useOrderDetail.js) : the code itself
- [apps/web/src/lib/api.js](../../../src/lib/api.js) : api.getOrderDetail, the one network call
- [apps/web/src/lib/ownerSignedOut.js](../../../src/lib/ownerSignedOut.js) : isSignedOutError: when to send the owner to /login
- [apps/web/src/components/owner/orders/OrderDetailPanel.js](../../../src/components/owner/orders/OrderDetailPanel.js) : the only user of this hook
- [apps/api/src/controllers/orderDelivery.controller.js](../../../../api/src/controllers/orderDelivery.controller.js) : GET /v1/orders/:id/detail, the answer this hook reads

## WHY THIS FILE EXISTS

the right-hand panel shows one order in full. It must load that order, load a different one when the owner taps another card, let the panel change a value (fee saved, message ticked, status moved) without a second trip, and refresh quietly after a change.

## WHY IMPORTANT

without "ignore old answers", tapping three cards quickly could show order 1's items under order 3's name. That would send a message to the wrong customer.

## DANGER

- An answer for an order that is no longer selected is thrown away.
- patch() changes what is on screen only; the real change was already saved by the API call that came before it.
- Never send a WhatsApp message built from an order that is still loading: the panel shows the loading state and no Send buttons until the order matches the selected id.

## WHAT IT SOLVES

Real life: Amina taps Wanjiru's card, then Brian's. Wanjiru's answer arrives last; the hook ignores it.

## SYSTEM DESIGN PRINCIPLE

last-request-wins, separation of concerns, optimistic merge only for values the API already confirmed.

## SYSTEM DESIGN

web hook layer. Panel -> useOrderDetail(orderId) -> api.getOrderDetail -> API. State is local to the panel and discarded when another order is chosen.

## RULES

- null orderId = nothing to load.
- A new orderId clears the old order at once.
- 401 sends the owner to /login.
- 404 shows "This order could not be found".

## HOW TO USE

const { order, loading, error, reload, patch } = useOrderDetail(orderId); after the API confirmed a change, patch({ messagesSent: [...] }) updates the screen; reload() fetches the truth again.

## REUSE IN FUTURE PROJECTS

a salon booking app (one booking in full), a school fee tracker (one pupil's ledger). Copy the hook and change the api call.

## WHEN SOMETHING GOES WRONG

the panel stays on "Loading" -> check GET /orders/:id/detail in the Network tab (404 = not this shop's order, 500 = migration 041 not run). The panel shows the previous order's name for a moment -> the clear on id change was removed.

## EXPLAINED PIECE BY PIECE (simple words, real life)

- PIECE 1  the effect on orderId   forget the old order, fetch the new one, ignore late answers.
- PIECE 2  reload                  fetch again quietly after a change.
- PIECE 3  patch                   change a value on screen after the API confirmed it.

## LINE BY LINE

Each block is the code, followed by what it does and why. Read it next to the file.

```js
'use client';
```

```js
import { useCallback, useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { api } from '../lib/api';
import { isSignedOutError } from '../lib/ownerSignedOut';
```

```js
export function useOrderDetail(orderId) {
  const router = useRouter();
  const [state, setState] = useState({ order: null, loading: Boolean(orderId), error: '' });
  const latest = useRef(0);
```

```js
  const load = useCallback(
    (id, quiet) => {
      latest.current += 1;
      const mine = latest.current;
      if (!quiet) setState({ order: null, loading: true, error: '' });
      api
        .getOrderDetail(id)
        .then((res) => {
          if (mine !== latest.current) return; // another order was chosen meanwhile
          setState({ order: res.data, loading: false, error: '' });
        })
        .catch((err) => {
          if (mine !== latest.current) return;
          if (isSignedOutError(err)) {
            router.replace('/login');
            return;
          }
          if (quiet) return; // a failed quiet refresh keeps the screen as it is
          setState({ order: null, loading: false, error: err.status === 404 ? 'This order could not be found.' : err.message || 'Could not load this order.' });
        });
    },
    [router]
  );
```
**What it does, in plain words:** One fetch for the given id. quiet = keep what is on screen while it loads.
- another order was chosen meanwhile
- a failed quiet refresh keeps the screen as it is

```js
  useEffect(() => {
    if (!orderId) {
      latest.current += 1; // drop any answer still on its way
      setState({ order: null, loading: false, error: '' });
      return;
    }
    load(orderId, false);
  }, [orderId, load]);
```
**What it does, in plain words:** PIECE 1: load whenever the chosen order changes.
- drop any answer still on its way

```js
  const reload = useCallback(() => {
    if (orderId) load(orderId, true);
  }, [orderId, load]);
```
**What it does, in plain words:** PIECE 2: fetch again without blanking the panel.

```js
  const patch = useCallback((changes) => {
    setState((s) => (s.order ? { ...s, order: { ...s.order, ...changes } } : s));
  }, []);
```
**What it does, in plain words:** PIECE 3: merge a confirmed change into what is on screen.

```js
  return { ...state, reload, patch };
}
```

## If you only read this part

- **What it is:** the right-hand panel shows one order in full. It must load that order, load a different one when the owner taps another card, let the panel change a value (fee saved, message ticked, status moved) without a second trip, and refresh quietly after a change.
- **Real life:** Real life: Amina taps Wanjiru's card, then Brian's. Wanjiru's answer arrives last; the hook ignores it.
- **Use it like this:** const { order, loading, error, reload, patch } = useOrderDetail(orderId); after the API confirmed a change, patch({ messagesSent: [...] }) updates the screen; reload() fetches the truth again.
- **If it breaks:** the panel stays on "Loading" -> check GET /orders/:id/detail in the Network tab (404 = not this shop's order, 500 = migration 041 not run). The panel shows the previous order's name for a moment -> the clear on id change was removed.

---

*Written by AI at Sheryl's request, Week 30 Day 4 (owner Orders screen).*
