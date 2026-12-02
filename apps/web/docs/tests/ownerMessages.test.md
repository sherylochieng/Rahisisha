# **ownerMessages.test.mjs**

**FILE:** `apps/web/tests/ownerMessages.test.mjs`

## RELATED FILES

- [apps/web/tests/ownerMessages.test.mjs](../../tests/ownerMessages.test.mjs) : the tests themselves
- [apps/web/src/lib/ownerMessages.js](../../src/lib/ownerMessages.js) : the file under test

## WHAT THIS FILE IS

- FILE: apps/web/tests/ownerMessages.test.mjs
- RELATED FILES: src/lib/ownerMessages.js (tested here); src/lib/deliveryMessage.js (which number to use); docs/tests/ownerMessages.test.md (guide)
- WHY THIS FILE EXISTS: pins the six WhatsApp messages, which one comes next, when Send is allowed, and the wa.me link.
- DANGER: a wrong message tells a paying customer the wrong thing; a wrong "next message" makes the owner forget the delivery fee.
- HOW TO USE: cd apps/web && node --test tests/ownerMessages.test.mjs
- WHEN SOMETHING GOES WRONG: read the test name as a sentence, find its REAL LIFE line, fix that rule in src/lib/ownerMessages.js.

## HOW TO RUN

```powershell
cd apps/web
node --test tests/ownerMessages.test.mjs
```

## EVERY TEST, AND WHO IT PROTECTS

| Test (read it as a sentence) | Real life: who is hurt if it fails |
|---|---|
| there are six steps, each with a label | the web, the API and the database must all know the same six steps. |
| currentStep follows the status, and keeps the fee until it is sent | which message does the owner send next for each order? |
| cardNote is todo until the step is sent, then done; it reads list rows (snake_case) too | the small note under each order card: orange when a message is waiting, green when it is done. |
| cardNote ignores junk in the sent list | junk from the server must not crash the card. |
| stepStates on a paid order: ask place and fee now, the rest later | a paid order shows five rows; the first two are "send now", the rest wait. |
| the fee step cannot be sent until a fee is saved | the owner must never send "the delivery fee is KES null". |
| stepStates marks passed-but-unsent steps as missed and ticked steps as done | a step that was never sent and whose time has passed stays visible and still sendable. |
| created has no rows and cancelled has one | unpaid orders get no messages; cancelled orders get only the cancelled one. |
| every Send is off when the order has no valid number | no valid number means WhatsApp cannot open, so Send is switched off with a reason. |
| ask_place names the order, the items, the code and asks for a place | message 1 from the plan: asks where to deliver, with the order, items and M-Pesa code. |
| ask_place works without an M-Pesa code | an order with no receipt on file must not say "code null". |
| fee message shows the fee in whole shillings, the place and the shop number | message 2: the fee, the place the shopper gave and where to send it. |
| fee message adapts when there is no place and no shop number | no place given and no shop number saved: the message still reads well. |
| packed, sent, delivered and cancelled messages | messages 3 to 6. |
| messageLink builds the wa.me address with the typed text | the wa.me link opens the customer's chat with the text typed, using the delivery number when there is one. |
| messageLink is empty for a bad number or an unknown step | no valid number means no link at all, so the button can never open an empty chat. |

## How to use this when a test fails

1. Read the test name as a sentence: it says what must be true.
2. Find its row above: the right-hand cell says who is hurt (the owner, a paying customer, the list).
3. Open the file under test and find the rule the name mentions; the comment above that piece explains the rule.
4. Fix the CODE, not the test, unless the rule itself was deliberately changed (then change the test and the guide of the code file together).
5. Urgency: tests about wrong messages, wrong fee wording or the signed-out rule come first; wording of labels last.

## If you only read this part

Run `node --test tests/ownerMessages.test.mjs`. All green = the rules in the file under test still hold. Red = read the failing name, find its row, fix the code.

---

*Written by AI at Sheryl's request, Week 30 Day 4 (owner Orders screen).*
