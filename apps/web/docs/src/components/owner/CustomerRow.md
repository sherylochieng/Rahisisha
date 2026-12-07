**FILE: apps/web/src/components/owner/CustomerRow.js** (Week 31 Day 2, Customers page: one table row)

RELATED FILES
- [CustomerRow.js](../../../../src/components/owner/CustomerRow.js) : the code.
- [customersView.md](../../lib/customersView.md) : customersRows and CUSTOMERS_GRID.
- [customers.page.md](../../app/customers.page.md) : draws one per customer.
- [customersLayout.test.md](../../../tests/customersLayout.test.md) : test 4 keeps it one link.

## WHY THIS FILE EXISTS
One row of the customer table. Tapping it opens the customer page.

## WHY IMPORTANT
Its grid must equal the header bar's grid, or numbers sit under the wrong titles.

## DANGER
The whole row is ONE link. Never put another link or button inside it.

## WHAT IT SOLVES
Wanjiru Kamau / 0712 345 678 / 3 / KES 4,500.00 / 5 Dec 2026; on a phone, the name with tags and one grey line.

## SYSTEM DESIGN
Layer: component (presentational, no state). `page -> customersRows -> [row] -> Link`. Never fetches. Principles: thin shell, DRY (shared grid and TagPill), responsive without JavaScript.

## RULES
Spent is bold navy; tags sit beside the name.

## HOW TO USE
`<CustomerRow row={row} />` with row from `customersRows`.

## REUSE IN FUTURE PROJECTS
Any people table: change the columns and the link. First test: customersLayout.test.mjs.

## LINE BY LINE
The root `Link` uses `CUSTOMERS_GRID` from `sm` up. The first span holds the name, the tags (`TagPill`) and, with `sm:hidden`, the phone/orders/spent/last-order line for phones. The four `hidden sm:block` spans are the columns on bigger screens.

## WHEN SOMETHING GOES WRONG
Misaligned columns: header and row use different grid classes.

## IF YOU ONLY READ THIS PART
One link, one shared grid, tags beside the name.

## UPDATE (Week 31 Day 2, WhatsApp message builder)
The row is no longer one link. It is a box with one stretched page link (the name, with `after:absolute after:inset-0`, so a tap anywhere opens the customer) and a SEPARATE WhatsApp button in a sixth column (`relative z-10`, so it sits above the stretched link). The button opens that customer's own message (shop name, last order, shop link) from `row.whatsappHref`, in a new tab with `noopener noreferrer`. No button when the number cannot be opened in WhatsApp. DANGER: never move the WhatsApp link inside the Link (a link inside a link is invalid HTML), and keep `relative z-10` or a tap on it would open the customer page. Tests: customersLayout.test.mjs 4.

## UPDATE (Week 31 Day 2, clickable-looking rows)
A row now looks clickable. An orange arrow (`&rsaquo;`, aria-hidden) ends every row, so phones, which cannot hover, still see it; on a phone it sits at the right edge and the row has `pr-8` room for it, and from `sm` up it is the seventh grid column. On hover the row tints orange (`hover:bg-orange-50`), gets an orange outline (`border-transparent` at rest, so nothing jumps) and the name turns orange and underlined (`group` + `group-hover`). This matches the orange arrow on the filter tiles. The real link is still the name. Test 4 in customersLayout.test.mjs checks the arrow, the hover outline and the underline.
