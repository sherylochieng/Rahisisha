**FILE: apps/web/src/app/(authed)/customers/[id]/page.js** (Week 31 Day 2, customer page)

RELATED FILES
- [page.js](../../../src/app/(authed)/customers/[id]/page.js) : the code.
- [customers.id.loading.md](customers.id.loading.md) : the grey boxes.
- [customers.page.md](customers.page.md) : the list it comes from.
- [customersView.md](../lib/customersView.md) : customerApiPath and customerPage.
- [customers.controller.md](../../../../api/docs/src/controllers/customers.controller.md) : GET /v1/customers/:id.
- [orders.page.md](orders.page.md) : where each order line leads.
- [customersLayout.test.md](../../tests/customersLayout.test.md) : tests 2 and 7.

## WHY THIS FILE EXISTS
One customer: their numbers, their orders, and a button to message them on WhatsApp right after you saw the insight.

## WHY IMPORTANT
This is where "gone quiet" becomes a sale: one tap opens a chat with a ready message.

## DANGER
A bad or other-shop id must give Not found (serverGetOptional + notFound), never an error page. The message never carries money. Rahisisha sends nothing: the link opens your own WhatsApp.

## WHAT IT SOLVES
Mercy Atieno, last order 74 days ago: "Message on WhatsApp" opens a chat with "Hi Mercy, it has been a while...".

## SYSTEM DESIGN
Layer: page (server). `row tap -> [page] -> serverGetOptional /v1/customers/:id -> customerPage -> header, tiles, message, orders`. Principles: server-first, thin page, defence in depth (the API returns 404 for other shops' ids).

## RULES
No usable phone: no button, and a note says why. The order list is the latest 20 orders that are not unpaid. Each order opens the normal order page.

## HOW TO USE
Tap a row on Customers; tap Message on WhatsApp; edit the text in WhatsApp if you like, then send.

## REUSE IN FUTURE PROJECTS
Any person page with a one-tap contact button and a history (salon clients, farm buyers). Copy the page and the `customerPage` function.

## LINE BY LINE
`await params` gives the id. `serverGetOptional(customerApiPath(id))` gives null for a missing customer; `customerPage` turns data into a view, and `notFound()` shows the normal page. The header holds name, phone and "customer since", plus the orange WhatsApp link (`target="_blank"`, `rel="noopener noreferrer"`) only when `view.whatsapp` exists. Tags follow. Four `StatTile`s with no link are read-outs. "Suggested message" shows the text so you see it before opening WhatsApp. "Orders" lists each order with reference, date, items, amount and the same status pill as the Orders page.

## WHEN SOMETHING GOES WRONG
Not found for a real customer: it belongs to another shop or the id was edited. No button: phone is not 254XXXXXXXXX.

## IF YOU ONLY READ THIS PART
Safe lookup, four numbers, the message you will send, the order list, and one WhatsApp button.

## UPDATE (Week 31 Day 2, WhatsApp message builder)
The "Message on WhatsApp" button moved from the page header into a Message card that holds [CustomerMessageBuilder](../components/owner/CustomerMessageBuilder.md): two optional boxes (last order, shop link), an editable text, and the button. The page gets the shop name and link from [ownerShop](../lib/ownerShop.md). With no usable number the card says so and shows no button. Tests: customersLayout.test.mjs 7 and 10.
