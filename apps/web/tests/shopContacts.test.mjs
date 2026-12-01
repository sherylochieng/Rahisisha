// FILE: apps/web/tests/shopContacts.test.mjs
// RELATED FILES: src/lib/shopContacts.js (tested here); docs/tests/shopContacts.test.md (guide)
// WHY THIS FILE EXISTS: pins how the shop's contacts are cleaned and turned into links.
// DANGER: an unchecked number could build a link to the wrong chat or another website.
import test from 'node:test';
import assert from 'node:assert/strict';
import { contactActions, tapMessage, cleanContacts, prettyNumber, whatsappHref, telHref } from '../src/lib/shopContacts.js';

// REAL LIFE: only real boxes survive; a bad number is dropped, not shown.
test('cleanContacts keeps good boxes and drops bad ones', () => {
  assert.deepEqual(
    cleanContacts({ whatsappNumber: '254711000001', callNumber: 'abc', deliveryNote: '  1-2 days ', hours: '', area: null }),
    { whatsappNumber: '254711000001', deliveryNote: '1-2 days' }
  );
});
// REAL LIFE: nothing to show means nothing is drawn.
test('cleanContacts gives null for nothing usable', () => {
  assert.equal(cleanContacts(null), null);
  assert.equal(cleanContacts('x'), null);
  assert.equal(cleanContacts({ whatsappNumber: '0711' }), null);
});
// REAL LIFE: long text from a damaged memory is cut, not trusted.
test('cleanContacts cuts long text', () => {
  assert.equal(cleanContacts({ deliveryNote: 'x'.repeat(500) }).deliveryNote.length, 300);
});
// REAL LIFE: the number reads the way people write it.
test('prettyNumber writes 0711 000 001', () => {
  assert.equal(prettyNumber('254711000001'), '0711 000 001');
  assert.equal(prettyNumber('bad'), '');
});
// REAL LIFE: the WhatsApp button opens a chat with the shop, with a hello ready.
test('whatsappHref builds a wa.me link only for a good number', () => {
  assert.equal(whatsappHref('254711000001'), 'https://wa.me/254711000001');
  assert.equal(whatsappHref('254711000001', 'Hi, I paid'), 'https://wa.me/254711000001?text=Hi%2C%20I%20paid');
  assert.equal(whatsappHref('123'), '');
});
// REAL LIFE: the Call button dials the shop.
test('telHref builds a tel link only for a good number', () => {
  assert.equal(telHref('254722000002'), 'tel:+254722000002');
  assert.equal(telHref('javascript:alert(1)'), '');
});

// REAL LIFE: (About and Contact page) the two buttons exist only when their number exists.
test('contactActions gives the WhatsApp and call buttons, or none', () => {
  const both = contactActions({ whatsappNumber: '254711000001', callNumber: '254722000002' }, 'Aminas');
  assert.ok(both.whatsapp.href.startsWith('https://wa.me/254711000001?text='));
  assert.equal(both.call.href, 'tel:+254722000002');
  assert.equal(both.call.number, '0722 000 002');
  const onlyWa = contactActions({ whatsappNumber: '254711000001' }, 'A');
  // (at least one number) with no call number, Show contact uses the WhatsApp number
  assert.equal(onlyWa.call.href, 'tel:+254711000001');
  const onlyCall = contactActions({ callNumber: '254722000002' }, 'A');
  assert.equal(onlyCall.whatsapp, null);
  assert.deepEqual(contactActions(null), { whatsapp: null, call: null });
});

// REAL LIFE: a tapped button with nothing to open tells the shopper why, in plain words.
test('tapMessage explains a missing number or hidden numbers', () => {
  assert.equal(tapMessage('whatsapp', { callNumber: '254722000002' }), 'This shop has not added a WhatsApp number yet.');
  assert.equal(tapMessage('call', { whatsappNumber: null }), 'This shop has not added a phone number yet.');
  assert.equal(tapMessage('call', null), 'This shop shares its numbers on your receipt after you pay.');
});
