**FILE: apps/web/tests/chipPicker.test.mjs**

## RELATED FILES

- [apps/web/tests/chipPicker.test.mjs](../../tests/chipPicker.test.mjs) (the tests this guide explains)
- [apps/web/src/lib/chipPicker.js](../../src/lib/chipPicker.js) (the file under test; guide: [chipPicker.md](../src/lib/chipPicker.md))
- [apps/web/src/components/market/ChipPicker.js](../../src/components/market/ChipPicker.js) (the component that uses those rules)

## WHY THIS FILE EXISTS

Pins the rules that decide which filter chips show up front, which wait behind "More", and how the panel search narrows them.

## WHY IMPORTANT

If a rule breaks, shoppers cannot find or clear a filter, or the screen fills with 60 chips again.

## DANGER

Without these checks a change could hide the chip the shopper picked, and nobody would notice until a shopper complained that the list is short and cannot be cleared.

## WHAT IT SOLVES

Nine one-sentence checks, run with plain `node --test`, no browser.

## SYSTEM DESIGN

Layer: test. It only calls the pure functions with plain data. It must never import React or fetch anything. Scaling: the fixture is ten towns; the rules do not depend on size.

## SYSTEM DESIGN PRINCIPLE

Test the pure core; keep the component a thin shell.

## HOW TO USE

`cd apps/web && npm test`. Expect all tests to pass (263 at the time of writing).

## How to use this when a test fails

Read the test name as a sentence, find its row, see who is affected, and fix the matching function first.

| Test | Who is hurt if it fails | Urgency | Fix first |
|---|---|---|---|
| chips are ranked by count, then by name | Shoppers see busy towns buried and the order jumping | Low | `rankChips` |
| ranking does not change the original list | Other chips on the page reshuffle by surprise | Low | `rankChips` must copy with `[...items]` |
| the row shows at most max chips and counts the hidden ones | The screen fills with chips again | Medium | `splitChips` |
| the picked chip is always shown | A shopper cannot see or clear the filter they are on | High | `splitChips` picked-chip branch |
| a picked chip that is already in the row changes nothing | A town appears twice or a busy town is pushed out | Medium | `splitChips` |
| a short list shows everything and no More button | A pointless "More (0)" button on a young marketplace | Low | `splitChips` early return |
| searching ignores capital letters and extra spaces | Typing "KIS" finds nothing | Medium | `clean` and `filterChips` |
| an empty search shows everything and no match shows nothing | The panel opens empty or never narrows | Medium | `filterChips` |
| the button words and the chip look are right | The button reads wrongly or chips lose their colour | Low | `moreLabel`, `chipClass` |

## REUSE IN FUTURE PROJECTS

Salon app or farm market: copy the file, change the ten fixture towns to your own words, keep the nine tests. First one to run: "the picked chip is always shown".

## LINE BY LINE

- The fixture `towns` is ten towns with counts, deliberately NOT in order, so the ranking test proves the sorting.
- `keys(list)` turns a list of chips into a list of keys so the checks are short and readable.
- Ranking test: the first four are Nairobi, Mombasa, Nakuru, Eldoret; the four towns tied on 1 shop end in A to Z order.
- Copy test: ranks the list, then checks the original order is untouched.
- Row test: 10 towns and room for 6 means 6 shown and 4 hidden.
- Picked test: asking for the tiny town Machakos still gives 6 chips, includes Machakos, and keeps the five biggest towns.
- Already in the row: picking Nairobi gives the same row as picking nothing.
- Short list: 3 towns show all 3 with 0 hidden.
- Search tests: `'  KIS '` finds Kisii and Kisumu; empty shows all 10; `zzz` shows none.
- Words and look: `moreLabel('towns', 34)` is `More towns (34)`; `chipClass(true)` contains `bg-orange-100` and `chipClass(false)` contains `bg-white`.

## WHEN SOMETHING GOES WRONG

- Everything fails with "cannot find module": the import path or the `.js` ending changed.
- Only the picked-chip test fails: someone removed the branch in `splitChips` that puts the picked chip in the row.

## IF YOU ONLY READ THIS PART

Nine checks protect the chip rules. If "the picked chip is always shown" fails, fix that first.
