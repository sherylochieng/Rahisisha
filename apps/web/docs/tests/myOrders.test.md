**FILE: apps/web/tests/myOrders.test.mjs**

## RELATED FILES

- [apps/web/tests/myOrders.test.mjs](../../tests/myOrders.test.mjs) (the code this guide explains)
- apps/web/docs/tests/myOrders.test.md (its guide)
- [apps/web/src/lib/myOrders.js](../../src/lib/myOrders.js) (the rules these tests check)
- [apps/web/src/lib/paidOrders.js](../../src/lib/paidOrders.js) (the paid receipt list merged in buildOrderRows)

## WHY THIS FILE EXISTS

The My orders rules decide what a shopper sees about money: waiting, paid, or gone. They are pure functions, so a plain
`node --test` run proves each rule in milliseconds, without a browser or the network.

## WHY IMPORTANT

If these rules break, a shopper can lose a paid order (no delivery details) or pay twice for a waiting one.

## DANGER

A test that is deleted or loosened hides exactly the bugs this file exists to catch. A wrong "paid" classification is the worst.

## WHAT IT SOLVES

Each test below states one real-life promise, for example "an order paid after the shopper left the page is still found".

## SYSTEM DESIGN

Layer: test of the lib layer. Flow: node --test -> myOrders.js with a fake in-memory store -> assertions. Must never touch
the network, the real clock or real localStorage (a fake store and a fixed Date are passed in).

## SYSTEM DESIGN PRINCIPLE

Test the functional core with plain data (no mocks needed), deterministic time (now is passed in).

## RULES

One behaviour per test; the name reads as a sentence; every test has a REAL LIFE comment.

## DECISIONS

A tiny fake store (a Map with getItem/setItem) instead of a DOM library: it is all the rules need.

## WHERE USED

`npm test` in apps/web, and CI.

## TRADEOFFS

Does not test React drawing (MyOrdersView); that stays a thin shell over these rules.

## HOW TO USE (worked example)

```js
cd apps/web ; npm test   (or: node --test tests/myOrders.test.mjs)
```

## REUSE IN FUTURE PROJECTS

Salon bookings or school fees: copy the fake store and the "twice is once" test, rename orderId.
Copy checklist: this file, myOrders.js, the fake store. First test to run: "recording twice leaves one line".

## WHEN SOMETHING GOES WRONG

See the guide: read the failing test name as a sentence, find who is hurt, fix the rule not the test.

## LINE BY LINE

### The helpers
`fakeStore()` is a small stand-in for the phone's storage (a Map with `getItem` and `setItem`). `brokenStore()` throws on every call, like a full or blocked store. `order()` builds one order as checkout records it. `NOW` and `minutesAgo(n)` fix the clock so tests never depend on the real time.

### The 16 tests, one sentence each
| Test name | Who is hurt if it fails |
|---|---|
| recording the same waiting order twice leaves one line | Amina sees two rows for one payment and pays again by mistake |
| an order with no id is ignored | a ghost row she cannot open |
| lines come back newest first | the payment she just made is buried |
| the list never holds more than the maximum | storage grows without end |
| broken or odd stored text becomes an empty list | the page crashes for anyone with damaged browser data |
| a blocked or full store never throws | checkout breaks in a private tab |
| dropping an order removes only that one | a paid order's row lingers as waiting, or the wrong one disappears |
| marking failed changes the state of that order only | the wrong row says "Pay again" |
| lines older than the limit are hidden | a dead order is shown as if still held |
| classifyOrderStatus follows the server answer | the worst one: a wrong word about money |
| a missing or odd answer is never paid | offline looks like "paid" and the shopper stops waiting for a prompt that never came |
| the basket is cleared only when it is still what was paid for | a new item she added meanwhile disappears |
| basketKeyOf ignores prices and survives odd input | basket comparisons break after a price change |
| an order in both lists shows once, as paid | duplicate rows |
| rows are newest first and delivery is needed only until saved | the delivery button shows for an order already done |
| agoWords gives short readable times | confusing times on every row |

### How to use this when a test fails
1. Read the test name as a sentence: it is the promise that broke.
2. Find its row above to see who is hurt. Anything touching "paid" or the basket is URGENT; wording and sorting can wait a little.
3. Open `src/lib/myOrders.js`, find the function named in the test and fix the RULE, not the test.
4. Run `node --test tests/myOrders.test.mjs` until all 16 pass, then the whole `npm test`.

### Mutation proof
Four deliberate breakages were tried and each made at least one test fail: allowing the empty basket, treating "created" as paid, removing the duplicate check, and removing the paid-wins merge.

## WHEN SOMETHING GOES WRONG, RECAP

See "How to use this when a test fails" in the LINE BY LINE section above.

## IF YOU ONLY READ THIS PART

16 plain tests, no browser or network. They prove: record once, never crash on bad storage, hide old lines, trust only the server for "paid", keep a changed basket, show each order once.
