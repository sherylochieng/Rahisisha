**FILE: apps/web/src/components/owner/CustomerMessageBuilder.js** (Week 31 Day 2, customer page: the editable WhatsApp message)

RELATED FILES
- [CustomerMessageBuilder.js](../../../../src/components/owner/CustomerMessageBuilder.js) : the code.
- [customersView.md](../../lib/customersView.md) : customerMessage writes the text; customerPage makes the `builder` data.
- [shopContacts.md](../../lib/shopContacts.md) : whatsappHref.
- [customers.id.page.md](../../app/customers.id.page.md) : draws it.
- [customersLayout.test.md](../../../tests/customersLayout.test.md) : test 7.

## WHY THIS FILE EXISTS
You should see and change the message before WhatsApp opens: tick or untick the last order and the shop link, and edit the words.

## WHY IMPORTANT
This text goes to a real customer in your shop's name.

## DANGER
Ticking a box writes the text again from scratch, so choose the boxes first and edit after. The text never contains money. No custom hook was needed: only this one component holds the state.

## WHAT IT SOLVES
Mercy (gone quiet): "Hi Mercy, this is Zawadi Fashions. It has been a while since your order #3F9A1C on 28 Sept 2026 (Floral dress (M)) ..." then one tap on Message on WhatsApp.

## SYSTEM DESIGN
Layer: component (client, local state). `page -> [builder] -> customerMessage -> whatsappHref -> <a href> in a new tab`. Rahisisha sends nothing; the link opens your own WhatsApp. Principles: thin shell over a pure lib, least privilege, the owner stays in control.

## RULES
1. Two boxes (last order, shop link), each shown only when there is something to add. 2. The text is editable (up to 1000 characters). 3. The button is a plain external link.

## HOW TO USE
`<CustomerMessageBuilder builder={view.builder} />`. `builder` is `{ phone, name, stats, lastOrder, shopName, shopUrl }`, and null (so the page draws no builder) when the number cannot be opened.

## REUSE IN FUTURE PROJECTS
Any "write a message, then send on WhatsApp" step, such as a salon's booking reminder: swap the lib function and the boxes.

## LINE BY LINE
`canOrder` and `canLink` say whether there is anything to add. Two `useState` hold the ticked boxes; `write(order, link)` calls `customerMessage` with the boxes; `useState(() => write(...))` writes the first text. `toggleOrder` and `toggleLink` store the box and write the text again. The textarea edits `text`. The anchor uses `whatsappHref(phone, text)`, which encodes the text, with `target="_blank"` and `rel="noopener noreferrer"`.

## WHEN SOMETHING GOES WRONG
Empty chat in WhatsApp: the text was empty. Boxes missing: no last order or no shop link was available.

## IF YOU ONLY READ THIS PART
Two boxes, an editable text, one WhatsApp link.
