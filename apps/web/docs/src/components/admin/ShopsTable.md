# ShopsTable.js (guide)

**File:** `apps/web/src/components/admin/ShopsTable.js`

## What it is
Draws the register of shops: Shop, Owner, Plan, Status, Verified, Joined.

## Architecture
**Separation of concerns:** `ShopsBrowser` fetches and filters; `ShopsTable` only draws what it is given.

## Data minimisation
The owner's phone number is not shown here. The detail page will show it, where the admin has a reason to look.

## The shop name is a link (Week 30 Day 3, part 3a)
The shop name now links to `/admin/shops/<id>`, the shop's own page. One clear place to click is easier to use and to read aloud than a clickable row. (Earlier this was plain text because the page did not exist yet.)

## Reuse
Any admin table: change `HEADINGS` and the cells.

## LINE BY LINE
1. `HEADINGS`: one list feeds the table head.
2. Outer `<div className="overflow-x-auto ...">`: on a phone the table scrolls inside its box, never the page.
3. `<caption className="sr-only">`: a hidden title for screen readers.
4. `scope="col"` on headings: tells screen readers these head the columns.
5. First cell: shop name (bold navy) and slug beneath.
6. `shop.owner ? shop.owner.name : '—'`: no owner row shows a dash, never a crash.
7. `capitalize` on plan: "free" shows as "Free".
8. `ShopStatusChip` and `VerifiedMark`: the shared pieces.
9. `formatNairobiDate(shop.createdAt)`: join date in Nairobi time.
10. `<Link href={`/admin/shops/${shop.id}`}>`: the shop name, linking to its page.

---

## UPDATE (Week 31 Day 5): a Joined from column

RELATED FILES
- [apps/web/src/lib/signupSource.js](../../../../src/lib/signupSource.js): all the rules and labels
- [apps/web/src/components/admin/SourceChip.js](../../../../src/components/admin/SourceChip.js): the one pill
- [apps/web/tests/signupSourceWiring.test.mjs](../../../../tests/signupSourceWiring.test.mjs): checks the wiring

---

WHY THIS CHANGED

The poster join QR now opens the seller page with a source word (/sell?ref=poster). To measure the posters, the platform admin must see where each shop joined from. Nothing existing was removed or reworded except the lines listed below.

---

WHAT CHANGED

The shops table has a new column, Joined from, showing the SourceChip.

---

LINES ADDED (all with a Week 31 Day 5 comment above them)

- the import of SourceChip
- 'Joined from' in HEADINGS
- one table cell with the SourceChip

---

LINES REMOVED OR CHANGED, AND WHY

- const HEADINGS = ['Shop', 'Owner', 'Plan', 'Status', 'Verified', 'Joined'] was rewritten with 'Joined from' added before 'Joined'. No heading was removed.

---

SAFETY

The chip cleans the word and React escapes the text.

---

TESTS

tests/signupSourceWiring.test.mjs tests 5 and 6.

---

WHEN SOMETHING GOES WRONG

Symptom: every shop shows a dash. Cause: the API does not return signupSource (migration not run).
