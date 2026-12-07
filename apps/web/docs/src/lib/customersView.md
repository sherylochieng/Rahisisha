**FILE: apps/web/src/lib/customersView.js** (Week 31 Day 2, Customers page: the plain rules)

RELATED FILES
- [customersView.js](../../../src/lib/customersView.js) : the code.
- [customers.page.md](../app/customers.page.md) and [customers.id.page.md](../app/customers.id.page.md) : the two pages that use it.
- [CustomersToolbar.md](../components/owner/CustomersToolbar.md), [CustomerRow.md](../components/owner/CustomerRow.md) : the bar and the row.
- [shopContacts.md](shopContacts.md) : whatsappHref and prettyNumber (reused).
- [customersParams.md](../../../../api/docs/src/services/customersParams.md) : the API twin of the words and day limits.
- [customersView.test.md](../../tests/customersView.test.md) : the checks.

## WHY THIS FILE EXISTS
Every sentence and decision of the Customers pages is a plain function here, so the pages stay thin and each rule is testable without a browser.

## WHY IMPORTANT
It is where an API number becomes "Mercy has not ordered in 74 days", and where the message you send to a real customer is written.

## DANGER
- Filter or sort words that drift from the API make a tile silently show everyone (test 8).
- Day limits that drift make a row tag and a tile count disagree (test 8).
- The suggested message must never contain money (test 5).

## WHAT IT SOLVES
Wanjiru Kamau: `0712 345 678 | 3 | KES 4,500.00 | 5 Dec 2026 | Repeat`. Mercy Atieno (gone quiet): a ready message "Hi Mercy, it has been a while since your last order..." behind a button.

## SYSTEM DESIGN
Layer: lib (pure functional core). `Customers page -> customersApiPath -> API -> customersTiles / customersRows / customerPage / customerWhatsapp -> components`. In: API answers and address words. Out: plain objects and sentences. Never React, fetch or the clock. 20 rows a page; one shop or 10,000 shops, the page is the same size.

## SYSTEM DESIGN PRINCIPLE
Functional core and imperative shell; single source of truth (kept equal to the API by a test); DRY (whatsappHref, prettyNumber, statusTag, formatKes reused); least privilege (no money in the message); URL as state.

## RULES
1. Four tiles are filters: they link, show an arrow and light when chosen; the lit one links back to All. 2. Bad words become the defaults (all, spent, page 1). 3. The page address leaves defaults out. 4. Tiles show the whole shop whatever you search (and a tile keeps your search and sort, but goes to page 1). 5. Message by segment: gone quiet, else new, else repeat, else plain thank you. 6. No WhatsApp button when the phone is not 254XXXXXXXXX.

## DECISIONS / TRADEOFFS
- No shop name in the message (this page does not hold it); you can edit the text in WhatsApp.
- The 30 and 60 day numbers live in the API; here they only write the tile hints.
- English only; one message per segment.

## HOW TO USE (worked example)
```js
const params = parseCustomersParams(await searchParams);
const data = await serverGet(customersApiPath(params));
const tiles = customersTiles(data.totals, params);
const rows = customersRows(data.items);
const view = customerPage(await serverGetOptional(customerApiPath(id))); // view.whatsapp.href
```

## REUSE IN FUTURE PROJECTS
1. Salon app: clients who have not booked in 60 days, with a rebooking message. 2. Farm marketplace: buyers who stopped ordering. Checklist: copy this file and its test; change labels, API path and message words; first test to run: customersView.test.mjs. Rahisisha-specific: KES, Nairobi dates, wa.me for Kenyan numbers.

## LINE BY LINE
`CUSTOMERS_FILTERS` and `CUSTOMERS_SORTS` are the allowed words (first is the default). `CUSTOMERS_COLUMNS` and `CUSTOMERS_GRID` are shared by the header bar and every row so numbers sit under their titles. `first`/`text` take the first of a repeated word and trim. `parseCustomersParams` turns any address into four safe values. `query` builds the `?a=b` words: the page address skips defaults, the API address always sends them. `customersHref` is the page address, `customersApiPath` the API address, `customerApiPath` encodes the id so a strange id cannot change the address. `customersTiles` builds four tiles; each tile links to its own filter (or back to All when lit). `displayName` falls back to the phone, then "Customer". `tagsFor` makes New (blue), Repeat (green), Gone quiet (amber). `customersRows` builds one display row per customer, with Nairobi dates and KES. `customersEmpty` words the empty list by reason. `customerMessage` writes the message by segment, first name only, no money. `customerWhatsapp` builds the wa.me link with `whatsappHref` or returns null. `customerPage` builds name, tags, four tiles, the WhatsApp object and the order lines (each linking to `/orders/<id>`, with the same status colours as Orders).

## WHEN SOMETHING GOES WRONG
A tile does nothing: words differ from the API (test 8). No button: the phone is not 254XXXXXXXXX. A date is a day off: use formatNairobiDate.

## IF YOU ONLY READ THIS PART
Four safe words, four tiles, one row per customer, one message per segment, and the WhatsApp link.

## UPDATE (Week 31 Day 2, WhatsApp message builder)
- `customerMessage(customer, stats, opts)` now takes optional `shopName`, `shopUrl`, `lastOrder`, `includeOrder`, `includeLink`. With none of them the text is exactly the earlier plain message. With them: "Hi Mercy, this is Zawadi Fashions. It has been a while since your order #3F9A1C on 28 Sept 2026 (Floral dress (M)) and we would love to see you again. We have new items in. See what is new: <your link>". Item lists are cut at 80 characters. No money, ever.
- `customerWhatsapp(customer, stats, opts)` passes the options on. `customersRows(items, opts)` adds `whatsappHref` to each row (its own customer's message, using the API's `lastOrder`). `lastPaidOrder(orders)` picks the newest order that counts (paid, packed, sent, delivered) from the customer page's list. `customerPage(data, shop)` also returns `builder`, the plain data the message box needs (or null when there is no usable number).
- A sixth, untitled column was added to `CUSTOMERS_COLUMNS` and `CUSTOMERS_GRID` for the row button.
- Related: [ownerShop.md](ownerShop.md), [CustomerMessageBuilder.md](../components/owner/CustomerMessageBuilder.md). Tests 10 to 14 in [customersView.test.md](../../tests/customersView.test.md).
WHEN SOMETHING GOES WRONG: no shop name in the message -> the page did not pass `shop`. No link -> ROOT_DOMAIN missing. The row button names no order -> the API's lastOrder is null.

## UPDATE (Week 31 Day 2, clickable-looking rows)
`CUSTOMERS_COLUMNS` gained a seventh untitled column (`go`) and `CUSTOMERS_GRID` a narrow `1.25rem` column for the row arrow. Header bar and rows share both, so they stay aligned.
