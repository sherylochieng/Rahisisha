# sales/loading.js: grey boxes while Sales loads

**FILE:** `apps/web/src/app/(authed)/sales/loading.js`   **Added in:** Week 30 Day 5

**RELATED FILES:** [loading.js](../../../src/app/%28authed%29/sales/loading.js) (code), [page.js](../../../src/app/%28authed%29/sales/page.js) (the page it stands in for), guide [sales.page.md](sales.page.md), sibling [products.loading.md](products.loading.md)

## WHY / IMPORTANT
Next.js shows this file by itself while the page waits for the API, so the owner sees the shape of the page, not a blank screen.

## DANGER
None; it never fetches. `role="status"` with hidden text "Loading your sales..." tells a screen reader what is happening. If the boxes are very different in size from the page, the screen jumps when the real page appears.

## SYSTEM DESIGN
Layer: page (loading boundary, a Next.js convention). Same shape as the other loading files.

## HOW TO USE
Nothing to call. Throttle the network in the browser to see it.

## REUSE IN FUTURE PROJECTS
Copy next to any server page; draw boxes the size of the real cards.

## WHEN SOMETHING GOES WRONG
Boxes never go away: the API call is slow or hanging; look at the API, not this file.

## LINE BY LINE
`animate-pulse` makes the boxes breathe. One title box, three tab pills, three card boxes and one tall chart box, in the same order as the real page.

## IF YOU ONLY READ THIS PART
Pure placeholder. No logic.

---

## UPDATE (Week 31 Day 1, Sales page)
*Adjusted.* The placeholder now shows four tiles (it had three), matching the four tiles of the page.
