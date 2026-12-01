**FILE: apps/web/tests/shopContacts.test.mjs**

## RELATED FILES

- [apps/web/tests/shopContacts.test.mjs](../../tests/shopContacts.test.mjs) the file itself
- [src/lib/shopContacts.js](../../src/lib/shopContacts.js) (tested here); docs/tests/shopContacts.test.md (guide)

## WHY THIS FILE EXISTS

pins how the shop's contacts are cleaned and turned into links.

## DANGER

an unchecked number could build a link to the wrong chat or another website.

## LINE BY LINE

```js
import test from 'node:test';
import assert from 'node:assert/strict';
import { cleanContacts, prettyNumber, whatsappHref, telHref } from '../src/lib/shopContacts.js';
```
Plain code: the lines above do the work described by the nearest comment; see the header sections of this guide for the reasons.

```js
test('cleanContacts keeps good boxes and drops bad ones', () => {
  assert.deepEqual(
    cleanContacts({ whatsappNumber: '254711000001', callNumber: 'abc', deliveryNote: '  1-2 days ', hours: '', area: null }),
    { whatsappNumber: '254711000001', deliveryNote: '1-2 days' }
  );
});
test('cleanContacts gives null for nothing usable', () => {
  assert.equal(cleanContacts(null), null);
  assert.equal(cleanContacts('x'), null);
  assert.equal(cleanContacts({ whatsappNumber: '0711' }), null);
});
test('cleanContacts cuts long text', () => {
  assert.equal(cleanContacts({ deliveryNote: 'x'.repeat(500) }).deliveryNote.length, 300);
});
test('prettyNumber writes 0711 000 001', () => {
  assert.equal(prettyNumber('254711000001'), '0711 000 001');
  assert.equal(prettyNumber('bad'), '');
});
test('whatsappHref builds a wa.me link only for a good number', () => {
  assert.equal(whatsappHref('254711000001'), 'https://wa.me/254711000001');
  assert.equal(whatsappHref('254711000001', 'Hi, I paid'), 'https://wa.me/254711000001?text=Hi%2C%20I%20paid');
  assert.equal(whatsappHref('123'), '');
});
test('telHref builds a tel link only for a good number', () => {
  assert.equal(telHref('254722000002'), 'tel:+254722000002');
  assert.equal(telHref('javascript:alert(1)'), '');
});
```
REAL LIFE: only real boxes survive; a bad number is dropped, not shown. REAL LIFE: nothing to show means nothing is drawn. REAL LIFE: long text from a damaged memory is cut, not trusted. REAL LIFE: the number reads the way people write it. REAL LIFE: the WhatsApp button opens a chat with the shop, with a hello ready. REAL LIFE: the Call button dials the shop.

## IF YOU ONLY READ THIS PART



Use it like this: ``

## How to use this when a test fails

Read the test name as a sentence, find its row, see who is affected, fix the named function first.

| Test | Real life: who is hurt if it fails |
|---|---|
| cleanContacts keeps good boxes and drops bad ones | only real boxes survive; a bad number is dropped, not shown. |
| cleanContacts gives null for nothing usable | nothing to show means nothing is drawn. |
| cleanContacts cuts long text | long text from a damaged memory is cut, not trusted. |
| prettyNumber writes 0711 000 001 | the number reads the way people write it. |
| whatsappHref builds a wa.me link only for a good number | the WhatsApp button opens a chat with the shop, with a hello ready. |
| telHref builds a tel link only for a good number | the Call button dials the shop. |

## ADDED (About and Contact page)

New test: `contactActions` gives the WhatsApp and call buttons, or none.

## ADDED (at least one number)

`contactActions` test now expects the WhatsApp number to be used by Show contact when there is no call number; new test for `tapMessage`.
