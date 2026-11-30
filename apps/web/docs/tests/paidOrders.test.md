**FILE: apps/web/tests/paidOrders.test.mjs**

## RELATED FILES

- apps/web/docs/tests/paidOrders.test.md (its guide, includes "how to use this when a test fails")
- [apps/web/src/lib/paidOrders.js](../../src/lib/paidOrders.js) (the file under test)
- [apps/web/src/lib/baskets.js](../../src/lib/baskets.js) (shopNameFor, also checked here)
- [apps/web/src/hooks/usePaidOrders.js](../../src/hooks/usePaidOrders.js) (the hook that uses the rules)

## WHY THIS FILE EXISTS

Pins the rules of the shopper's receipt list and the one delivery sentence sent to every shop.

## WHY IMPORTANT

A wrong rule means a receipt is lost, an order is listed twice, a shop gets no delivery details, or a too-long note is
refused by the API after the shopper pressed Save.

## DANGER

Without these checks, recording an order twice could undo a saved-delivery tick, or the note could grow past the API's
300-character limit and fail only in front of the shopper.

## WHAT IT SOLVES

13 one-sentence checks: recording once, repeat safety, newest first, the cap, broken data, recent only, pending only, ticking,
the sentence, the 300 limit, the form checks, the change signal, and the shop name helper.

## SYSTEM DESIGN PRINCIPLE

Test the pure core with a plain fake storage (no browser, no network).

## RULES

Imports end in .js. Each test has a REAL LIFE comment; each fixture a WHAT THIS IS comment.

## DECISIONS

A tiny fake store (getItem, setItem) instead of a browser library: it is all the rules need.

## WHERE USED

`npm test` in apps/web and CI.

## TRADEOFFS

Fast and exact; the hook's listeners and the page drawing are checked by hand in the browser.

## HOW TO USE (worked example)

```js
cd apps/web && npm test
```

## REUSE IN FUTURE PROJECTS

Salon app or farm market: change the field names in order() and keep the tests. First one to run: "recording the same order
twice keeps one line".

## WHEN A TEST FAILS

Read the name as a sentence, find the REAL LIFE line, fix paidOrders.js first.

## LINE BY LINE

- `fakeStore(data)` is a phone's storage with `getItem` and `setItem`; `order(id)` is one paid order; `T0` and `minutesLater` control time.
- Recording twice: one line, and a saved-delivery tick is not undone.
- Newest first; capped at 30 orders.
- Broken data: `null`, `{{`, an object, a bad line (receipt not text, `deliverySaved` as `'yes'`, no id, negative money) all give an empty or cleaned list.
- Only the last 72 hours; pending lists only unticked orders.
- The sentence joins name, area and details, skips blanks, collapses extra spaces, never passes 300 characters.
- The form needs a name and an area, and warns when the sentence would pass 300.
- Bad input: a missing or full storage never crashes.
- The change signal: right name, and quiet without a `window`; the ledger key name.
- The shop name for a receipt: saved name, readable fallback, and a missing store.

## WHEN SOMETHING GOES WRONG, RECAP


## How to use this when a test fails

Read the test name as a sentence, find its row, see who is affected and fix `paidOrders.js` first.

| Test | Who is hurt if it fails | Urgency | Fix first |
|---|---|---|---|
| recording the same order twice keeps one line and does not undo a saved delivery | Receipts appear twice, or a shop is sent the details again | High | the "already recorded" return in `recordPaidOrder` |
| orders come back newest first | The latest payment is buried | Low | the sort in `loadPaidOrders` |
| the list is capped at 30 orders | Storage grows without end | Low | `MAX_ENTRIES` |
| broken or odd saved data gives an empty or cleaned list | The payment or thank-you page crashes on damaged storage | High | `parseLedger` |
| only the last 72 hours are shown | Last month's orders mix into this trip | Medium | `recentOrders` |
| pending delivery lists only the orders without delivery details | A shop is sent a note again, or never | High | `pendingDelivery`, `markDeliverySaved` |
| the delivery sentence joins name, area and details and skips blanks | Shops read a messy address | Medium | `buildDeliveryNote` |
| the delivery sentence never passes 300 characters | The API refuses the note after the shopper pressed Save | High | `.slice(0, NOTE_MAX)` |
| the delivery form needs a name and an area | A shop gets a note with no name or area | High | `checkDelivery` |
| the delivery form warns when the sentence would pass 300 characters | The shopper is told too late | Medium | `checkDelivery` |
| recording ignores bad input and a missing or full storage without crashing | A full phone breaks the payment screen | High | `recordPaidOrder`, `writeLedger` |
| the paid-orders change signal exists and does not crash without a window | The Next card does not notice a new payment | Medium | `announcePaidOrdersChanged` |
| the shop name for a receipt is the saved one or a readable fallback | Receipts show address words | Low | `shopNameFor` in `baskets.js` |


## IF YOU ONLY READ THIS PART

Thirteen checks protect the receipt list and the delivery sentence. If "recording the same order twice" or "never passes 300 characters" fails, fix those first.
