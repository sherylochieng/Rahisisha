# **myOrderInfo.test.mjs**

**FILE:** `apps/web/tests/myOrderInfo.test.mjs`

## RELATED FILES

- [apps/web/tests/myOrderInfo.test.mjs](../../tests/myOrderInfo.test.mjs) : the tests themselves
- [apps/web/src/lib/myOrderInfo.js](../../src/lib/myOrderInfo.js) : the file under test

## WHAT THIS FILE IS

- FILE: apps/web/tests/myOrderInfo.test.mjs   (Week 30 Day 4, My orders: item names, order number, message and search)
- RELATED FILES: src/lib/myOrderInfo.js (tested here); src/lib/deliveryMessage.js (shortOrderRef); src/lib/marketplaceView.js (kesWords); docs/tests/myOrderInfo.test.md (guide)
- WHY THIS FILE EXISTS: pins the words on the My orders card, the order number, the ready-typed WhatsApp message and the search rules.
- DANGER: a wrong order number or code in the message makes the owner look up the wrong order; a search that matches too much or too little hides a shopper's order.
- HOW TO USE: cd apps/web && node --test tests/myOrderInfo.test.mjs
- WHEN SOMETHING GOES WRONG: read the test name as a sentence, find its REAL LIFE line, fix that rule in src/lib/myOrderInfo.js.

## HOW TO RUN

```powershell
cd apps/web
node --test tests/myOrderInfo.test.mjs
```

## EVERY TEST, AND WHO IT PROTECTS

| Test (read it as a sentence) | Real life: who is hurt if it fails |
|---|---|
| itemsLabel writes name × quantity, with a size when there is one | the card shows what was bought instead of "1 item". |
| itemsLabel shows three lines then "+N more" | a big basket must not make a huge line on a small phone card. |
| itemsLabel survives junk, missing names and bad quantities | odd data from storage must not break the card. |
| itemsLabel cuts a long name and the whole text | a very long product name is cut so the saved text and the link stay small. |
| orderNumber is the first six characters of the order id, upper case | the shopper and the owner must read the same number off the card. |
| shopperMessage for a paid order has the shop, name, order number, items, amount and M-Pesa code | the message the shopper sends to confirm one order. |
| shopperMessage leaves the name out when there is none | a shopper who never typed a name still sends a clean message. |
| shopperMessage says "Payment not confirmed yet." for an order that is not paid | an unpaid order must not pretend to have a code; the owner is told why. |
| shopperMessage works without item names | an order saved before item names were kept still produces a good message. |
| searchRows finds by shop name, item name, order number (with or without #) and M-Pesa code, in any letter case | the shopper types any of the four things she remembers about the order. |
| searchRows with an empty or blank search returns every row | clearing the box must bring every order back. |
| showSearch is true only from five orders | a shopper with one or two orders should not see a search box. |

## How to use this when a test fails

1. Read the test name as a sentence: it says what must be true.
2. Find its row above: the right-hand cell says who is hurt (the owner, a paying customer, the list).
3. Open the file under test and find the rule the name mentions; the comment above that piece explains the rule.
4. Fix the CODE, not the test, unless the rule itself was deliberately changed (then change the test and the guide of the code file together).
5. Urgency: tests about wrong messages, wrong fee wording or the signed-out rule come first; wording of labels last.

## If you only read this part

Run `node --test tests/myOrderInfo.test.mjs`. All green = the rules in the file under test still hold. Red = read the failing name, find its row, fix the code.

---

*Written by AI at Sheryl's request, Week 30 Day 4 (owner Orders screen).*
