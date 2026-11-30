**FILE: apps/web/tests/liveSearch.test.mjs**

## RELATED FILES

- [apps/web/tests/liveSearch.test.mjs](../../tests/liveSearch.test.mjs) (the tests this guide explains)
- [apps/web/src/lib/liveSearch.js](../../src/lib/liveSearch.js) (the file under test; guide: [liveSearch.md](../src/lib/liveSearch.md))
- [apps/web/src/hooks/useLiveSearch.js](../../src/hooks/useLiveSearch.js) (the hook that uses the rules)

## WHY THIS FILE EXISTS

Pins the two rules that keep live search from flooding the database and from wiping the shopper's filters.

## WHY IMPORTANT

A wrong rule means a search on every key press (a slow database for every shop) or filters silently lost.

## DANGER

Without it, a change to the minimum length or the "already searched" check could pass unnoticed and only show up as a slow marketplace in a busy hour.

## WHAT IT SOLVES

Eight one-sentence checks with plain `node --test`.

## SYSTEM DESIGN

Layer: test. It calls the pure functions with plain data and never imports React. The typing timing (debounce, spinner) is checked by hand in the browser.

## SYSTEM DESIGN PRINCIPLE

Test the pure core; keep the hook and the box thin.

## HOW TO USE

`cd apps/web && npm test`.

## How to use this when a test fails

Read the name as a sentence, find its row, see who is affected and fix `liveSearch.js` first.

| Test | Who is hurt if it fails | Urgency | Fix first |
|---|---|---|---|
| it never searches for the word already in the address | Every answer starts another search; the database is hit twice as often, and the page may loop | High | `shouldRunLiveSearch` first check |
| emptying the box searches, to clear the word | A shopper deletes the word and the list stays filtered | Medium | the empty-text branch |
| one letter is not searched, two letters are | One-letter searches hit the database for nothing | High | `minChars` check |
| spaces around the word are ignored | Spaces trigger searches | Low | `trim()` calls |
| the pause is 400 ms and the shortest word is 2 letters | The protection numbers were changed by accident | Medium | the two constants |
| the address for a typed word keeps the other filters | Typing wipes Nairobi or Verified only | High | `liveSearchHref` |
| a new search drops the old Show more bookmark | Page 2 of the old list is shown for the new word | Medium | `liveSearchHref` |
| an empty word gives the clean address | The address carries an empty q= | Low | the address writers |

## REUSE IN FUTURE PROJECTS

Salon app or farm market: change the address expected in the last four tests and keep the rest. First one to run: "it never searches for the word already in the address".

## LINE BY LINE

- First test: the same word, with and without spaces, must not search.
- Second: `''` and spaces search when a word is on screen, but not when nothing is on screen.
- Third and fourth: `'d'` no, `'dr'` yes, with or without spaces.
- Fifth: the constants are 400 and 2.
- Sixth to eighth: the addresses for `/shops` and `/explore`, the dropped bookmark and the empty word.

## WHEN SOMETHING GOES WRONG

If every test fails with "cannot find module", the import path or the `.js` ending changed.

## IF YOU ONLY READ THIS PART

If "it never searches for the word already in the address" or "one letter is not searched" fails, fix that first: both protect the database.
