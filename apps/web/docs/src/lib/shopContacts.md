**FILE: apps/web/src/lib/shopContacts.js**

## RELATED FILES

- [apps/web/src/lib/shopContacts.js](../../../src/lib/shopContacts.js) the file itself
- [apps/web/docs/src/lib/shopContacts.md](shopContacts.md) its guide
- [apps/web/src/components/shop/ShopContactCard.js](../../../src/components/shop/ShopContactCard.js) draws the "Contact the shop" card
- [apps/web/src/lib/paidOrders.js](../../../src/lib/paidOrders.js) keeps the contacts with a paid order (cleanContacts)
- [apps/web/src/lib/myOrders.js](../../../src/lib/myOrders.js) passes them to the order card
- [apps/api/src/services/shopProfile.service.js](../../../../api/src/services/shopProfile.service.js) readContacts: where the data comes from (paid orders only)
- [apps/web/tests/shopContacts.test.mjs](../../../tests/shopContacts.test.mjs) tests this file

## WHY THIS FILE EXISTS

cleans and formats the shop's contacts for a customer who has paid: a WhatsApp link, a call link and the delivery note.

## WHY IMPORTANT

the numbers come from the network and from the browser's memory; this makes them safe to show and to link.

## DANGER

a link built from unchecked text could open the wrong app or a different website.

## WHAT IT SOLVES

Real life: the card the shopkeeper hands you after you pay: "WhatsApp or call us, we deliver in 1-2 days".

## SYSTEM DESIGN

lib layer, pure. API answer -> cleanContacts -> ShopContactCard. Only digits go into links.

## SYSTEM DESIGN PRINCIPLE

never trust input (validate at the edge), functional core.

## RULES

numbers must be 254 followed by 9 digits; text is trimmed and cut; empty boxes disappear.

## HOW TO USE (worked example)

```js
const c = cleanContacts(answer.shopContacts); whatsappHref(c.whatsappNumber, 'Hello')
```

## REUSE IN FUTURE PROJECTS

a salon app's "call the salon" card after booking; a farm app's "contact the farmer" after purchase. Copy the file (and its test), rename the words, run the test first.

## LINE BY LINE

```js
const MSISDN = /^254\d{9}$/;
```
Plain code: the lines above do the work described by the nearest comment; see the header sections of this guide for the reasons.

```js
function cut(value, max) {
  return typeof value === 'string' ? value.trim().slice(0, max) : '';
}
```
cut(value, max): trimmed text of at most `max` letters, or ''.

```js
export function cleanContacts(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const out = {};
  if (typeof raw.whatsappNumber === 'string' && MSISDN.test(raw.whatsappNumber)) out.whatsappNumber = raw.whatsappNumber;
  if (typeof raw.callNumber === 'string' && MSISDN.test(raw.callNumber)) out.callNumber = raw.callNumber;
  const note = cut(raw.deliveryNote, 300);
  if (note) out.deliveryNote = note;
  const hours = cut(raw.hours, 120);
  if (hours) out.hours = hours;
  const area = cut(raw.area, 300);
  if (area) out.area = area;
  return Object.keys(out).length > 0 ? out : null;
}
```
cleanContacts(raw) -> { whatsappNumber, callNumber, deliveryNote, hours, area } or null. Only boxes with something in them are kept; no box at all gives null (so nothing is drawn). Example: { whatsappNumber: '254711000001', callNumber: 'abc' } -> { whatsappNumber: '254711000001' }.

```js
export function prettyNumber(msisdn) {
  if (!MSISDN.test(msisdn || '')) return '';
  const local = `0${msisdn.slice(3)}`;
  return `${local.slice(0, 4)} ${local.slice(4, 7)} ${local.slice(7)}`;
}
```
prettyNumber('254711000001') -> '0711 000 001', for reading on the screen.

```js
export function whatsappHref(msisdn, message = '') {
  if (!MSISDN.test(msisdn || '')) return '';
  const text = message ? `?text=${encodeURIComponent(message)}` : '';
  return `https://wa.me/${msisdn}${text}`;
}
```
whatsappHref('254711000001', 'Hello') -> 'https://wa.me/254711000001?text=Hello'. Empty for a bad number.

```js
export function telHref(msisdn) {
  return MSISDN.test(msisdn || '') ? `tel:+${msisdn}` : '';
}
```
telHref('254722000002') -> 'tel:+254722000002'. Empty for a bad number.

## WHEN SOMETHING GOES WRONG

button missing -> the number is not in 254 form; link opens the wrong chat -> check the digits.

## IF YOU ONLY READ THIS PART

the numbers come from the network and from the browser's memory; this makes them safe to show and to link.

Use it like this: `const c = cleanContacts(answer.shopContacts); whatsappHref(c.whatsappNumber, 'Hello')`

## ADDED (About and Contact page): contactActions

`contactActions(contacts, shopName)` returns `{ whatsapp: { href, number } | null, call: { href, number } | null }`: the WhatsApp link (with a hello line) and the tap-to-call link. A missing number means that button does not exist. Used by `ShopContactButtons`.

## ADDED (at least one number)

`contactActions` now falls back to the WhatsApp number for "Show contact" when there is no call number. New `tapMessage(kind, contacts)` returns the short line shown when a tapped button has nothing to open (kind is `call` or `whatsapp`; `contacts` null means the numbers are kept for paying customers).
