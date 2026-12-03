**FILE: apps/web/tests/textTidy.test.mjs**

RELATED FILES: [textTidy.test.mjs](../../tests/textTidy.test.mjs), code [textTidy.js](../../src/lib/textTidy.js), guide [textTidy.md](../src/lib/textTidy.md)

## WHAT THE TESTS DO
Five plain `node --test` tests. Run: `node --test tests/textTidy.test.mjs`.

## HOW TO USE THIS WHEN A TEST FAILS
| Test name read as a sentence | Who is hurt | Urgency | Fix first |
|---|---|---|---|
| tidyName makes sentence case and squashes spaces | every shop list looks uneven | medium | `tidyName` in textTidy.js |
| tidyName handles empty and missing input | the product form could crash | high | the `?? ''` in `squash` |
| tidyDescription capitalises each sentence and the word I | descriptions look careless | low | the regex in `tidyDescription` |
| tidyDescription keeps new lines | owners lose their line breaks | medium | the space squash (must not touch \n) |
| tidySku uppercases and trims | SKU search misses | medium | `tidySku` |

## LINE BY LINE
Each test calls one function with messy text and checks the tidy result with `assert.equal`. The "REAL LIFE" comment above each test names who is hurt.

## WHEN SOMETHING GOES WRONG
Test file will not start: the import must end in `.js`, and run from `apps/web`.

## IF YOU ONLY READ THIS PART
Five tests, one per rule. Fix the function named in the table.
