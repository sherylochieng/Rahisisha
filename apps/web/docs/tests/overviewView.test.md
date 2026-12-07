# **apps/web/tests/overviewView.test.mjs**: checks the Overview tag words and colours

*(Week 31 Day 1, Overview in the shared look)*

**RELATED FILES**
- [apps/web/tests/overviewView.test.mjs](../../tests/overviewView.test.mjs): the code this guide explains.
- [apps/web/src/lib/overviewView.js](../../src/lib/overviewView.js) (guide [overviewView.md](../src/lib/overviewView.md)): the rules tested.
- [apps/web/src/lib/theme.js](../../src/lib/theme.js): `TONES`, which every returned tone must exist in.

## WHAT THIS IS
8 plain `node --test` checks, no browser. Run: `cd apps/web && node --test tests/overviewView.test.mjs`.

## WHY IT EXISTS, WHY IMPORTANT, DANGER
The tag words and colours are rules; a wrong tone silently draws a grey tag and a tag for zero makes a calm card look alarming. The tests pin words and tone names, not looks: look at the page by eye too.

## HOW TO USE THIS WHEN A TEST FAILS
Read the test name as a sentence, find its row, see who is affected.

| # | Test says | Who is hurt if it fails | Urgency | Fix first |
|---|---|---|---|---|
| 1 | statuses become Active / Draft / Archived with the right colours | owner misreads which products are on sale | medium | `STATUS_WORDS` |
| 2 | unknown or missing status stays visible in grey | a product vanishes or the page crashes after an API change | high | fallback line in `productStatusTag` |
| 3 | a fresh object each time | one card's change leaks into another | low | keep `{ ...known }` |
| 4 | low is amber, sold out is red, in words | owner cannot tell low from gone | medium | `restockTags` |
| 5 | empty when nothing is low or sold out | a calm card shows a red "0 sold out" | medium | the `> 0` checks |
| 6 | waitingTag is amber or null | "Needs packing" shows with nothing to pack | medium | `waitingTag` |
| 7 | every tone exists in the theme | a tag silently turns grey | medium | use a tone from `TONES` |
| 8 | grey bars name two columns, second right-aligned | the bar words or layout break | low | the column lists, `BAR_GRID` |

## WHEN SOMETHING GOES WRONG
If you changed a word on purpose (say "Needs packing" to "Pack now"), change it in `overviewView.js`, here, and in the guide. If a test fails and you changed nothing, a function lost its zero check or a tone name was mistyped.

## IF YOU ONLY READ THIS PART
8 checks that the Overview tags say the right words in the right colours, and say nothing for zero.
