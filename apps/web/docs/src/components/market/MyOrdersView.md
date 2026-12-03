**FILE: apps/web/src/components/market/MyOrdersView.js**

## RELATED FILES

- [apps/web/src/components/market/MyOrdersView.js](../../../../src/components/market/MyOrdersView.js) (the code this guide explains)
- apps/web/docs/src/components/market/MyOrdersView.md (its guide)
- [apps/web/src/hooks/useMyOrders.js](../../../../src/hooks/useMyOrders.js) (supplies the rows and keeps them fresh)
- [apps/web/src/lib/myOrders.js](../../../../src/lib/myOrders.js) (agoWords and the row shape)
- [apps/web/src/app/(market)/my-orders/page.js](../../../../src/app/%28market%29/my-orders/page.js) (places this view)
- [apps/web/src/app/(market)/thanks/page.js](../../../../src/app/%28market%29/thanks/page.js) (where "Add delivery details" leads)
- [apps/web/src/lib/marketplaceView.js](../../../../src/lib/marketplaceView.js) (kesWords: money in words)

## WHY THIS FILE EXISTS

Draws the shopper's orders: waiting for payment, payment did not go through, paid with delivery still needed, paid and done.
It is a thin picture; every rule is in myOrders.js and every check is in the hook.

## WHY IMPORTANT

The row wording tells the shopper what to do next. A wrong word here ("paid" on an unpaid order) would mislead about money.

## DANGER

A row says "Paid" only when row.state is 'paid', which only the server's answer can cause. Never compute state in this file.

## WHAT IT SOLVES

Amina returns later and sees: "Zawadi, KES 1,500, Waiting for M-Pesa, started 5 min ago. We are checking" which then
turns into "Paid. Add delivery details".

## SYSTEM DESIGN

Layer: component (client). Flow: useMyOrders -> rows -> Row cards -> links to /thanks (delivery) or the shop's checkout.
In: nothing (the hook). Out: markup. Must never write storage or call the network itself.

## SYSTEM DESIGN PRINCIPLE

Thin component over a hook; separation of concerns; DRY (one Row for every state).

## RULES

waiting -> "We check every few seconds"; failed -> "Pay again"; paid and delivery needed -> orange button; paid and done -> quiet note.

## DECISIONS

Paid rows link to /thanks for the delivery form (one form for all shops) instead of repeating a form here (DRY).

## WHERE USED

my-orders/page.js.

## TRADEOFFS

Gain: small and consistent. Cost: the delivery form lives one tap away.

## HOW TO USE (worked example)

```js
<MyOrdersView />   (no props)
```

## REUSE IN FUTURE PROJECTS

A salon's "My bookings": same Row, change the words and the link target. Copy: this file and its hook.

## WHEN SOMETHING GOES WRONG

Symptom: empty although an order was started: another browser or private tab. Symptom: stuck "Checking": offline.

## LINE BY LINE

### LOOK
A small table of label and pill colour per state: waiting is amber, failed is red, paid is green. One place to change the wording.

### Row({ row })
Draws one order: shop name (a link to the shop), the state pill, "N items · KES total · 5 min ago". Then by state:
- waiting: a calm note "If you already entered your M-Pesa PIN, this updates here by itself. Please do not pay again yet." (prevents double payment).
- failed: an orange "Pay again" link to that shop's checkout (the basket is still there).
- paid: the M-Pesa receipt if known, then either "Add delivery details" (links to `/thanks`, which has the single delivery form for every shop) or a quiet "Delivery details sent to the shop".

### MyOrdersView()
Gets `{ ready, rows, waitingCount, checking, refresh }` from `useMyOrders`. Not ready: "Looking for your orders…". No rows: an empty page with Explore products and Your baskets. Otherwise: while something waits, a line "Checking your payments…" or "We check waiting payments every few seconds." with a Check now button, then a two-column grid of rows on wider screens.

### Real life
The shopper sees one honest word per order and one obvious next step, and never needs to remember an order id.

## WHEN SOMETHING GOES WRONG, RECAP

See the WHEN SOMETHING GOES WRONG section above: read the symptom, check the cause, then the file named there.

## IF YOU ONLY READ THIS PART

Thin drawing of the hook's rows. State words come only from the rows; paid orders send you to /thanks for delivery details.

## ADDED IN THE SINGLE-SHOP FLOW

The order card is also exported as `OrderRow` so the shop's own orders page shows the same card ([ShopBagView](../shop/ShopBagView.md)). The small tick next to "Delivery details sent" is now a plain ✓ character, because shop pages do not load the icon font.

## ADDED (shop profile)

A paid order shows the [ShopContactCard](../shop/ShopContactCard.md) when the shop shared contacts.

## ADDED (Delivery tracker)

- Paid orders show a status pill (Paid, Packed, Sent, Delivered), a mini progress bar and "Delivery fee: KES x" when the shop set one. Statuses come from `useOrderProgress(rows)`.
- The page now has sections: waiting/failed payments on top (unchanged), "Awaiting delivery (n)", "Delivered (n)", built by `groupOrderRows`.
- While an order is only Paid, the contact card is titled "Contact <shop> to arrange delivery".
- If the shop cannot be reached, orders keep showing the stored "Paid". Nothing else removed.
See [OrderTracker.md](OrderTracker.md), [useOrderProgress.md](../../hooks/useOrderProgress.md), [orderProgress.md](../../lib/orderProgress.md).

## ADDED (Delivery pop-up, filters and cards)

- Filter buttons on top: All, Payment pending, Details needed, Awaiting delivery, Delivered, with counts ([OrdersFilterBar.md](OrdersFilterBar.md), [orderFilters.md](../../lib/orderFilters.md)). All keeps the earlier sections; any other button shows a flat list.
- Each paid card now shows the full labelled tracker (replacing the mini bar), then the delivery fee, then the details line, then the contact block.
- "Add delivery details" opens a pop-up ([DeliverySheet.md](DeliverySheet.md)) instead of the long Thanks page. Rows used elsewhere without the handler still link to /thanks.
- After details are added: a green "Delivery details added" line. Delivered orders show no details line or button.
- The contact card is titled "Questions about this order?" with a sentence naming the shop.
- Cards have a soft orange border (orange-300) that turns solid brand orange on hover.

## CHANGED (shared board)

The filter buttons, sections and delivery pop-up described above now live in [OrdersBoard.md](OrdersBoard.md) so the single shop's orders tab can use them too. MyOrdersView keeps the payment check line, the empty page and the Row card, and renders `<OrdersBoard rows={rows} Card={Row} />`. Behaviour on this page is unchanged.

---

## ADDED (Week 30 Day 3): "Check my payment" on a waiting card

**Related files:** [WaitingPaymentCheck.js](../../../../src/components/market/WaitingPaymentCheck.js) | [guide](WaitingPaymentCheck.md) | [paymentCheckAnswer.md](../../lib/paymentCheckAnswer.md)

A card in the "Waiting for M-Pesa" state now shows the sentence "If you already entered your M-Pesa PIN and got an M-Pesa SMS, tap the button below. Please do not pay again yet." followed by `<WaitingPaymentCheck row={row} />`: an orange Check my payment button, a kind answer under it, and a quiet "Open payment screen" link. The single-shop orders tab shares this card, so it gets the same button. The "Check now" link at the top now asks M-Pesa for every waiting card.

**Why:** the old sentence said the card "updates here by itself", but the page only re-read our server and never asked M-Pesa, so a lost callback left a card stuck on Waiting.

**Nothing important removed:** one sentence reworded; everything else is unchanged.

---

## ADDED (Week 30 Day 3, part 2): the card changes to "Could not confirm" after 5 minutes

**Related files:** [UnconfirmedPaymentNote.js](../../../../src/components/market/UnconfirmedPaymentNote.js) | [guide](UnconfirmedPaymentNote.md) | [unconfirmedPayment.md](../../lib/unconfirmedPayment.md) | [useShopContacts.md](../../hooks/useShopContacts.md)

`Row` now asks `isUnconfirmed(row, new Date())`. When true (a waiting order at least 5 minutes old): the pill reads "Could not confirm" (orange, a new `LOOK.unconfirmed`), the card shows `UnconfirmedPaymentNote` (the calm message and the shop's contacts), and the button reads "Check my payment again". Younger waiting cards, and paid and failed cards, are unchanged.

**Nothing important removed:** only additions.


## ADDED (Week 30 Day 4, item names, order number, message and search)

The card design is unchanged. Added only:
- a line with the item names (`row.itemsText`), shown instead of the "1 item" count when the phone has the names (older orders keep the count);
- [OrderNumberStrip](OrderNumberStrip.md): "Order A41F2C" with a Copy button, under the amount line;
- on a paid card, the WhatsApp button opens with the ready-typed message (`message={shopperMessage({ row, name: loadCustomer().name })}`);
- [MyOrdersSearch](MyOrdersSearch.md) above the orders, only when there are 5 or more. It filters the rows on the phone with `searchRows`; a search with no match shows "No orders match."

No new hook was needed: the search text is one `useState` in this component and the filtering is a pure function in [myOrderInfo.md](../../lib/myOrderInfo.md).
