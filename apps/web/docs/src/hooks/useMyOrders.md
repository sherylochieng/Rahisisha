**FILE: apps/web/src/hooks/useMyOrders.js**

## RELATED FILES

- [apps/web/src/hooks/useMyOrders.js](../../../src/hooks/useMyOrders.js) (the code this guide explains)
- apps/web/docs/src/hooks/useMyOrders.md (its guide, line by line)
- [apps/web/src/lib/myOrders.js](../../../src/lib/myOrders.js) (every rule; this hook only wires them to React and the network)
- [apps/web/src/lib/paidOrders.js](../../../src/lib/paidOrders.js) (the paid receipt list; recordPaidOrder is called here when a waiting order turns paid)
- [apps/web/src/lib/checkoutApi.js](../../../src/lib/checkoutApi.js) (fetchOrderStatus: the shop's public answer for one order)
- [apps/web/src/lib/cart.js](../../../src/lib/cart.js) (loadCart and clearCart: the basket is emptied only when it still matches what was paid)
- [apps/web/src/hooks/usePaidOrders.js](../../../src/hooks/usePaidOrders.js) (the sibling hook for the paid list; same listening pattern)
- [apps/web/src/components/market/MyOrdersView.js](../../../src/components/market/MyOrdersView.js) (the only component that uses this hook)
- [apps/web/tests/myOrders.test.mjs](../../../tests/myOrders.test.mjs) (tests the rules this hook calls)

## WHY THIS FILE EXISTS

The My orders page needs three things at once: the saved lists, a check with the shop for each waiting order, and a safe way
to settle an order that turned paid while the shopper was away. That is state, listening and network work, so it lives in a
hook and the component stays a thin picture.

## WHY IMPORTANT

This is the moment a late payment is noticed. If it is skipped, the shopper stays "waiting" for money that already arrived
and never gives the delivery address.

## DANGER

1. Only the server's answer may turn an order paid (classifyOrderStatus). A network error must leave the order waiting.
2. The basket is emptied only when shouldClearBasket says it still matches. Otherwise a new item would vanish.
3. Checks must not pile up: one round at a time, and stop when the component leaves the page.

## WHAT IT SOLVES

Amina paid, her phone locked, she closed the tab. She taps the bag, then My orders. The hook asks Zawadi about the order,
hears "paid", writes the receipt, tidies the basket, and the row now says "Paid, add delivery details".

## SYSTEM DESIGN

Architecture: custom hook as the imperative shell around the functional core in myOrders.js. Layer: hook.
Flow: MyOrdersView -> useMyOrders -> localStorage lists + fetchOrderStatus (GET public order) -> settle -> lists change ->
      events -> rows re-read. In: nothing. Out: { ready, rows, checking, refresh }. Must never decide money by itself.
Scaling: at most 10 waiting orders; checks run one after another, about every 20 seconds, only while something is waiting.
Safety: every storage and network call is wrapped; failures leave the order as it was.

## SYSTEM DESIGN PRINCIPLE

Functional core and imperative shell; single source of truth (rules in myOrders.js); idempotency (settling twice is safe:
recordPaidOrder keeps one line per order); fail safe (unknown means still waiting).

## RULES

1. On opening, and every 20 seconds while something is waiting, ask the shop about each active waiting order.
2. paid -> record the receipt, drop the waiting line, clear the basket only if it still matches.
   closed -> drop the line. failed -> mark it failed. waiting or error -> change nothing.
3. Old waiting lines (over 120 minutes) are not shown and are dropped.

## DECISIONS

Poll every 20 s (not faster): the payment screen already polls faster for the shopper who is looking at it; this page is
for the shopper who came back later. Alternative: server push (rejected: no accounts, no channel).

## WHERE USED

components/market/MyOrdersView.js.

## TRADEOFFS

Gain: nothing lost, no server change. Cost: a few small requests while the page is open. Change when: shopper accounts exist.

## HOW TO USE (worked example)

```js
const { ready, rows, checking, refresh } = useMyOrders();
rows.map((r) => <Row key={r.orderId} row={r} />)   // r.state is 'waiting' | 'failed' | 'paid'
```

## REUSE IN FUTURE PROJECTS

Example 1, salon bookings: swap fetchOrderStatus for "fetch booking", rows become bookings; the settle step records a
confirmed deposit. Example 2, school fees: same, a parent returns later to see if the fee arrived.
Rahisisha specific: shop slug, M-Pesa words. General: read lists, ask the server, settle, listen for changes.
Copy checklist: this hook, myOrders.js, a status call. First test: myOrders.test.mjs "an order in both lists shows once".

## WHEN SOMETHING GOES WRONG

Symptom: stuck on waiting though paid. Look at Network for GET .../orders/<id>; a 404 or offline keeps it waiting (safe).
Symptom: the basket was not emptied. It changed since the payment, which is the correct reason. Symptom: rows flicker:
check that only one listener is added (the effect cleans up).

## LINE BY LINE

### Imports and the 20-second constant
The hook uses React's `useState`, `useEffect`, `useCallback`, `useRef`; the rules from `myOrders.js`; the paid receipt functions; `loadCart` and `clearCart`; and `fetchOrderStatus`. `RECHECK_MS = 20000` is how often it asks again while something waits. Real life: a waiter checking a table every twenty seconds, not every second.

### store()
Returns `window.localStorage` or `null` when blocked. Called every time (never kept) because a private tab can throw on access.

### read()
Loads the waiting list, hides and drops lines older than 120 minutes, merges with the paid receipts through `buildOrderRows`, and counts the lines still `waiting`. Pure reading plus tidy-up.

### settleOne(line)
Asks the shop `fetchOrderStatus(line.slug, line.orderId)`. If the call fails it returns and the order stays waiting (offline is never paid). Then `classifyOrderStatus` decides:
- `paid`: `recordPaidOrder` first (so the order can never be lost), then `dropWaitingOrder`, then clear the basket only if `shouldClearBasket(line.basketKey, basketKeyOf(loadCart(line.slug)))`, then announce.
- `closed`: drop the line.
- `failed`: mark it failed.
- otherwise nothing changes.
The total comes from the server's answer when it is a whole number, otherwise the saved one.

### useMyOrders()
`state` starts `{ ready:false, rows:[] }` so the server page and first phone paint match. `busy` is a ref so two rounds of checks never run at once. `refresh` re-reads the notebooks. `checkAll` runs `settleOne` for each active waiting line one after another, then announces so the screen re-reads.

The effect: read once, check once, listen to `storage` (other tabs) and the two in-page events, and set a 20-second timer that only checks when the page is visible and something is waiting. The cleanup removes every listener and the timer, so leaving the page leaves nothing running.

It returns `{ ready, rows, waitingCount, checking, refresh }` (`refresh` is the "Check now" button, it runs `checkAll`).

### Real life
Amina pays, phone locks, tab closes. Later she opens My orders: `read()` shows "Waiting for M-Pesa", `checkAll()` hears "paid", the receipt is written, her basket (unchanged) is emptied, the row becomes "Paid, add delivery details".

## WHEN SOMETHING GOES WRONG, RECAP

See the WHEN SOMETHING GOES WRONG section above: read the symptom, check the cause, then the file named there.

## IF YOU ONLY READ THIS PART

A thin React wrapper: read both lists, ask the shop about each waiting order, settle by the server's answer only, listen for changes, clean up on leave.

## ADDED (shop profile)

When a waiting order turns paid, the shop's contacts from the API answer are saved with the receipt line.

---

## ADDED (Week 30 Day 3): a real "Check my payment", and a bug fix

**Related files:** [paymentCheckAnswer.js](../../../src/lib/paymentCheckAnswer.js) | [guide](../lib/paymentCheckAnswer.md) | [WaitingPaymentCheck.js](../../../src/components/market/WaitingPaymentCheck.js) | [guide](../components/market/WaitingPaymentCheck.md)

1. **Bug fixed in `settleOne`.** `fetchOrderStatus` returns `{ ok, data }`. The old code gave that whole envelope to `classifyOrderStatus`, which then always answered "waiting". A waiting card could never turn Paid on its own. Now `answerData` opens the envelope first. If there is no data (a refusal), the order is left alone and tried again later.
2. **`settleFromAnswer(line, answer)`** is the second half of the old `settleOne`, moved into its own function so the quiet read and the new button record a paid order in ONE place.
3. **`askMpesaOne(line)` and `askMpesaForOrder(orderId)`** ask M-Pesa through our server (`checkPayment`), record what is true, and return `{ kind, text }` for the card. They never throw.
4. **`refresh` (the "Check now" button) is now `askMpesaAll`:** it asks M-Pesa about every waiting order, one after another. The quiet 20-second rounds are unchanged and stay read-only, so we never pester Safaricom on our own.

**When something goes wrong:** a card that never turns Paid even after Check my payment means M-Pesa itself has not confirmed (the card says so); check the Render logs for the callback time. A refusal "wait a few seconds" is the server's one-check-per-5-seconds rule.

**Nothing important removed:** the first half of `settleOne` kept its comments; one line changed (`answer = await fetchOrderStatus(...)` now goes through `answerData`).


## ADDED (Week 30 Day 4, item names on the card)

When a late payment is settled (`settleFromAnswer`), the paid line gets `itemsText` from the shop's answer (`itemsLabel(answer.items)`), and falls back to the names saved at checkout (`line.itemsText`) if the answer has none. See [myOrderInfo.md](../lib/myOrderInfo.md).
