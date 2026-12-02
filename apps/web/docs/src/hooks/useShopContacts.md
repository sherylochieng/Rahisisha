# useShopContacts.js: the shop's public Call and WhatsApp for an unconfirmed card

**File:** [`apps/web/src/hooks/useShopContacts.js`](../../../src/hooks/useShopContacts.js)

**RELATED FILES**
- [useShopContacts.js](../../../src/hooks/useShopContacts.js) the hook
- [publicApi.js](../../../src/lib/publicApi.js) `fetchStorefront`, the shop's public page data
- [shopContacts.js](../../../src/lib/shopContacts.js) `cleanContacts`
- [UnconfirmedPaymentNote.js](../../../src/components/market/UnconfirmedPaymentNote.js) | [guide](../components/market/UnconfirmedPaymentNote.md) uses it
- [ShopContactTab.js](../../../src/components/shop/ShopContactTab.js) the shop page's own Contact tab, the same public data
- [checkout.controller.js](../../../../api/src/controllers/checkout.controller.js) hides contacts on unpaid orders, which is why this hook exists

## WHY THIS FILE EXISTS
An order card that says "Could not confirm" must offer the shop's Call and WhatsApp. The order status deliberately hides those numbers until the order is paid. The numbers are public on the shop's own page anyway, so this hook reads them from there, once per shop.

## WHY IMPORTANT
The card can show real buttons, and the privacy rule on the order status stays untouched.

## DANGER
1. Public shop data only. 2. A failed read never breaks the card. 3. The cache lives for one page load only, never in storage, because a shop can change its numbers.

## WHAT IT SOLVES (real life)
Amina's payment is unconfirmed after 5 minutes. The card loads Aminas Collection's public contacts and shows Show contact and WhatsApp.

## SYSTEM DESIGN
```
UnconfirmedPaymentNote -> useShopContacts -> fetchStorefront -> API public shop route
```
Layer: hook. In: slug and an enabled flag. Out: cleaned contacts or null. One read per shop per page load, so ten unconfirmed cards of one shop make one read.

## SYSTEM DESIGN PRINCIPLE
Separation of concerns; DRY (module cache shared by all cards); least privilege (public data only).

## RULES
`'use client'`; fetch only when enabled; cache by slug; swallow errors; ignore a late answer after unmount.

## DECISIONS
`fetchStorefront` returns the first page of products too. The extra size is small and only unconfirmed cards pay it. A tiny "contacts only" public route would be better later.

## TRADEOFFS
No API change and no privacy change, at the price of some extra download.

## HOW TO USE
```js
const contacts = useShopContacts('aminas', true);   // null until loaded, then { callNumber, whatsappNumber, ... }
```

## REUSE IN FUTURE PROJECTS
1. **Booking app:** the salon's phone on an unconfirmed deposit card. 2. **School fee tracker:** the school office number on an unpaid invoice.
Copy this hook, `shopContacts.js` and the public fetch.

## LINE BY LINE
```js
const cache = new Map();
```
Remembers contacts already read in this page load, by shop slug.

```js
const [contacts, setContacts] = useState(() => (cache.has(slug) ? cache.get(slug) : null));
```
Starts with the cached contacts if we already have them, else `null`.

```js
useEffect(() => {
  if (!enabled || !slug) return undefined;
  if (cache.has(slug)) { setContacts(cache.get(slug)); return undefined; }
  let alive = true;
  fetchStorefront(slug).then((result) => {
    const clean = cleanContacts(result?.shop?.contacts);
    cache.set(slug, clean);
    if (alive) setContacts(clean);
  }).catch(() => {});
  return () => { alive = false; };
}, [slug, enabled]);
```
Do nothing until it is needed. Use the cache when we have it. Otherwise read the shop's public page once, keep only valid numbers and short text (`cleanContacts`), cache them, and show them, unless the card has already gone. A failed read stays silent and is not cached, so a later render may try again.

## WHEN SOMETHING GOES WRONG
| Symptom | Cause | Where to look | Fix |
|---|---|---|---|
| Message shows but no buttons | the shop shared no contacts, or the public read failed | the shop's Contact tab | the shop adds its numbers in settings |

## IF YOU ONLY READ THIS PART
It reads the shop's public contacts once and gives them to the unconfirmed card. No contacts means no buttons, never an error.
