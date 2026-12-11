**FILE: apps/web/src/lib/ownerShop.js** (Week 31 Day 2, Customers: the shop name and shop link for WhatsApp messages)

RELATED FILES
- [ownerShop.js](../../../src/lib/ownerShop.js) : the code.
- [session.md](session.md) : requireSession (who is signed in and their shop).
- [shopUrl.md](shopUrl.md) : buildShopUrl (the public address).
- [customersView.md](customersView.md) : puts the name and link into the message.
- [customers.page.md](../app/customers.page.md), [customers.id.page.md](../app/customers.id.page.md) : the two pages that call it.
- [customersLayout.test.md](../../tests/customersLayout.test.md) : test 10.

## WHY THIS FILE EXISTS
Two pages need the same two facts, the shop's name and its public link. One helper means one place that knows how to get them.

## WHY IMPORTANT
The name and link go into messages real customers read, so they must come from the signed-in session.

## DANGER
Server only (it reads cookies and headers). Never take the name or link from the page address: anyone could then write a message in your shop's name. An invalid shop word gives `url: ''` and the message simply has no link.

## WHAT IT SOLVES
"Hi Mercy, this is Zawadi Fashions. ... See what is new: https://zawadi.rahisisha.com".

## SYSTEM DESIGN
Layer: lib (server helper). `page -> [ownerShop] -> requireSession (/me) + request host -> { name, url } -> customersView`. One small extra call per page (the layout already makes the same one). Same for 1 shop or 10,000.

## SYSTEM DESIGN PRINCIPLE
DRY; trust the session, not the visitor; least surprise (unknown link is an empty string).

## RULES
1. Name and shop word come from the session. 2. The host only chooses http or https and the port. 3. Failure gives ''.

## HOW TO USE
```js
const shop = await ownerShop();   // { name: 'Zawadi Fashions', url: 'https://zawadi.rahisisha.com' }
const rows = customersRows(data.items, { shopName: shop.name, shopUrl: shop.url });
```

## REUSE IN FUTURE PROJECTS
1. Salon app: salon name and booking link in reminder messages. 2. Farm marketplace: farm name and stall link. Checklist: copy this file, session.js and shopUrl.js; set ROOT_DOMAIN; first test: customersLayout.test.mjs.

## LINE BY LINE
`requireSession()` returns the signed-in shop (redirects to login otherwise). `(await headers()).get('host')` is the host of this request. `buildShopUrl({ slug, host, rootDomain })` builds the public address or null. The function returns the trimmed name and `url ?? ''`.

## WHEN SOMETHING GOES WRONG
No link in messages: ROOT_DOMAIN or the shop word is missing. Wrong domain: check ROOT_DOMAIN in Vercel.

## IF YOU ONLY READ THIS PART
Session in, `{ name, url }` out.


---

## UPDATE (Week 31 Day 5, shop poster)

`ownerShop()` now also returns `plan`: the shop's plan (`starter`, `growth` or `pro`) as the sign-in check reports it, or an empty string if it is missing. Only the `return` line changed; the name and link are exactly as before.

Why: the shop poster page ([print.poster.page.md](../app/print.poster.page.md)) uses it to decide whether the Rahisisha branding may be hidden. Only `pro` may. A missing plan is treated as a plan that cannot hide it, so the branding always prints unless the server knows the shop is on the premium plan.

The plan is never typed in this file. A test ([posterWiring.test.mjs](../../../tests/posterWiring.test.mjs)) fails if someone hard-codes a plan name here.
