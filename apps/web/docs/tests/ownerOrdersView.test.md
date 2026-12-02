# **ownerOrdersView.test.mjs**

**FILE:** `apps/web/tests/ownerOrdersView.test.mjs`

## RELATED FILES

- [apps/web/tests/ownerOrdersView.test.mjs](../../tests/ownerOrdersView.test.mjs) : the tests themselves
- [apps/web/src/lib/ownerOrdersView.js](../../src/lib/ownerOrdersView.js) : the file under test

## WHAT THIS FILE IS

- FILE: apps/web/tests/ownerOrdersView.test.mjs
- RELATED FILES: src/lib/ownerOrdersView.js (tested here); src/lib/ownerMessages.js (cardNote, used by cardView); docs/tests/ownerOrdersView.test.md (guide)
- WHY THIS FILE EXISTS: pins what each chip and card asks the API, the numbers on them, the query string and how one order card looks.
- DANGER: a wrong filter shows the owner the wrong orders; a wrong query word makes the API answer 400.
- HOW TO USE: cd apps/web && node --test tests/ownerOrdersView.test.mjs
- WHEN SOMETHING GOES WRONG: read the test name as a sentence, find its REAL LIFE line, fix that rule in src/lib/ownerOrdersView.js.

## HOW TO RUN

```powershell
cd apps/web
node --test tests/ownerOrdersView.test.mjs
```

## EVERY TEST, AND WHO IT PROTECTS

| Test (read it as a sentence) | Real life: who is hurt if it fails |
|---|---|
| the chips are the seven the owner agreed, each with a filter | the chips read All, New, Paid, Packed, Sent, Delivered, Cancelled, in that order, and every chip has a filter. |
| listParams always hides unpaid orders and sends nothing else by default | the old Orders page and the new one both hide orders nobody paid for. |
| each filter sends the words the API accepts | tapping a chip or a card must ask the API the exact question (words must match the API rules). |
| search and oldest first are added, newest first is not sent | search and the oldest-first switch ride along with the chosen chip. |
| an unknown filter falls back to All, and search is cut to the API limit of 60 | a broken bookmark or link must never crash the screen. |
| toQueryString encodes values and skips empty ones | the address on the envelope: spaces and symbols are written safely, blanks are left out. |
| filterCount reads the overview, and is null before the first answer | the number on each chip is the number in the list behind it. |
| overviewCards gives the four cards the owner approved | the four cards on top of the screen. |
| overviewCards has null numbers before the first answer | before the first answer the cards show dashes, not zeros that look like real numbers. |
| the today card says order for one | "1 order paid", not "1 orders paid". |
| statusTag knows every status and survives an unknown one | the small status pill keeps the colours the old page used. |
| cardView marks an unopened real order New, and never an opened, unpaid or cancelled one | the red New sticker is only on real orders the owner has not opened. |
| cardView carries the ref, name, amount and message note | the card shows the short order number, the name, the amount and the Messaged note. |
| cardView falls back to the phone, then to Customer, and survives a null row | an order with no name shows the phone number, and a broken row never crashes the list. |

## How to use this when a test fails

1. Read the test name as a sentence: it says what must be true.
2. Find its row above: the right-hand cell says who is hurt (the owner, a paying customer, the list).
3. Open the file under test and find the rule the name mentions; the comment above that piece explains the rule.
4. Fix the CODE, not the test, unless the rule itself was deliberately changed (then change the test and the guide of the code file together).
5. Urgency: tests about wrong messages, wrong fee wording or the signed-out rule come first; wording of labels last.

## If you only read this part

Run `node --test tests/ownerOrdersView.test.mjs`. All green = the rules in the file under test still hold. Red = read the failing name, find its row, fix the code.

---

*Written by AI at Sheryl's request, Week 30 Day 4 (owner Orders screen).*
