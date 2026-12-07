**FILE: apps/web/src/lib/pagination.js** (Week 30 Day 5, Batch C1b)

## RELATED FILES
- [apps/web/src/lib/pagination.js](../../../src/lib/pagination.js) (the code)
- [pagination.test.md](../../tests/pagination.test.md) (tests)
- [Pagination.md](../components/shared/Pagination.md) (the bar that uses it)

## WHY THIS FILE EXISTS
Which page numbers to draw and the Showing words are plain rules. Kept here so they are tested without a browser.

## WHY IMPORTANT / DANGER
A wrong window hides pages or repeats numbers; wrong words (Showing 21 to 40 of 45) mislead.

## WHAT IT SOLVES
On page 8 of 15 the strip reads 1 ... 7 8 9 ... 15.

## SYSTEM DESIGN
Pure lib layer: numbers in, list out. Used by the Pagination component; reusable by any list.

## RULES
Always the first and last page; the current page plus or minus span; one gap marker `'gap'`; a single skipped number is shown instead of a gap; `No products` when total is 0.

## LINE BY LINE
`pageWindow(page, pages, span = 1)` builds a sorted set of wanted numbers (ends and the neighbours), then walks it: when two neighbours are more than one apart, it pushes `'gap'` (or the one missing number when only one is skipped).
`showingText(page, pageSize, total)` computes first = (page-1)*pageSize+1 and last = min(page*pageSize, total) and returns `Showing 21 to 40 of 45`.

## HOW TO USE
`pageWindow(3, 15)` gives `[1, 2, 3, 4, 'gap', 15]`; `showingText(2, 20, 45)` gives `Showing 21 to 40 of 45`.

## REUSE IN FUTURE PROJECTS
Any paged list. Copy the file and its test.

## WHEN SOMETHING GOES WRONG
A number repeats or is missing: run `node --test tests/pagination.test.mjs`; the failing test names the case.

## IF YOU ONLY READ THIS PART
Two small functions, five tests.

---

## UPDATE (Week 31 Day 1)
*Added.* `showingText(page, pageSize, total, noun = 'products')`: the optional fourth word names the empty list ("No jobs" on Today). Everyone else still gets "No products". Test: web test 34.
