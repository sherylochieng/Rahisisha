**FILE: apps/web/src/app/(authed)/stock/loading.js** (Week 30 Day 5, Batch C1)

## RELATED FILES
- [apps/web/src/app/(authed)/stock/loading.js](../../../src/app/%28authed%29/stock/loading.js) (the code)
- [stock.page.md](stock.page.md) (the page it stands in for)

## WHY THIS FILE EXISTS
Next.js shows this automatically while the Stock page waits for the API: grey boxes where rows will be, instead of a blank screen.

## DANGER
None; it never fetches. `role="status"` and screen-reader text say the page is loading.

## SYSTEM DESIGN
Layer: page loading boundary (Next.js convention). Same idea as sales and orders loading files.

## LINE BY LINE
Wrapper `animate-pulse space-y-4`; a heading bar, three pill-shaped bars, three row-shaped bars (`h-20 rounded-2xl`), plus an `sr-only` "Loading your stock...".

## HOW TO USE
Nothing to call; the file sitting beside page.js is enough.

## REUSE IN FUTURE PROJECTS
Copy beside any server page and draw boxes the size of the real content.

## WHEN SOMETHING GOES WRONG
Boxes stay forever: the API is slow or down; look there, not here.

## IF YOU ONLY READ THIS PART
Grey placeholder while waiting; never fetches.
