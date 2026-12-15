// =============================================================================
// FILE: apps/web/tests/siteContact.test.mjs   (Week 31 Day 5)
// =============================================================================
//
// RELATED FILES
//   apps/web/docs/tests/siteContact.test.md  .. the guide for this file
//   apps/web/src/lib/siteContact.js  .. the rules under test
//   apps/web/src/components/site/ContactForm.js  .. read as text
//   apps/web/src/app/contact/page.js  .. read as text
//
// WHY THIS FILE EXISTS
//   Checks the contact rules: phone cleaning, WhatsApp links, the message text, and what is shown.
//
// WHY IMPORTANT
//   The public page is the first thing a visitor sees. A wrong WhatsApp link sends visitors to a stranger or nowhere.
//
// DANGER
//   If this test is weakened, a wrong whatsapp link sends visitors to a stranger or nowhere. You would learn it from a visitor, not from a failing test.
//
// WHAT IT SOLVES
//   Real life: A wrong WhatsApp link sends visitors to a stranger or nowhere.
//
// SYSTEM DESIGN
//   Layer: test (plain node --test).
//   Flow: test -> imports or reads the real files -> asserts.
//   Never changes any file.
//
// SYSTEM DESIGN PRINCIPLE
//   Test the real source, one reason per test.
//
// RULES
//   - Imports end in .js.
//   - Comments are stripped before text checks.
//   - Each test has a REAL LIFE line.
//
// WHY IT IS USED
//   Runs in npm test and before every push.
//
// PRACTICAL EXAMPLE
//   node --test tests/siteContact.test.mjs
//
// DECISIONS
//   Pure checks for rules, text checks for wiring (no browser needed).
//
// WHERE USED
//   npm test in apps/web.
//
// TRADEOFFS
//   Cannot see pixels or animation; a phone check does that.
//
// HOW TO USE
//   Run node --test tests/siteContact.test.mjs from apps/web.
//
// REUSE IN FUTURE PROJECTS
//   1. Salon app: copy, point at its own page words.
//   2. School fee tracker: same.
//   Copy checklist: this file + the lib it checks; first run: node --test tests/siteContact.test.mjs.
//
// WHEN SOMETHING GOES WRONG
//   Read the test name as a sentence, open the file in RELATED FILES, fix the source unless the change was intended.
//
// EXPLAINED PIECE BY PIECE
//   Numbered rule tests, each with a REAL LIFE line saying who is hurt if it fails.
// =============================================================================
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { CONTACT, digitsOnly, whatsappLink, contactMessage, availableWays } from '../src/lib/siteContact.js';

// WHAT THIS IS: reads a source file as text.
const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');

// REAL LIFE: a number typed with spaces and a plus must still make a working link.
test('1. digitsOnly keeps only the numbers', () => {
  assert.equal(digitsOnly('+254 712-345 678'), '254712345678');
  assert.equal(digitsOnly(null), '');
  assert.equal(digitsOnly(5), '');
});

// REAL LIFE: the Chat on WhatsApp button must open the right chat with the words ready.
test('2. whatsappLink builds a wa.me link with the message encoded', () => {
  assert.equal(whatsappLink('+254 712 345 678'), 'https://wa.me/254712345678');
  assert.equal(whatsappLink('254712345678', 'Hi there & thanks'), 'https://wa.me/254712345678?text=Hi%20there%20%26%20thanks');
});

// REAL LIFE: no number means no button, never a broken one.
test('3. no or too short a number gives null', () => {
  assert.equal(whatsappLink(''), null);
  assert.equal(whatsappLink('12345'), null);
  assert.equal(whatsappLink(undefined, 'x'), null);
});

// REAL LIFE: the message you receive should read clearly and say who sent it.
test('4. contactMessage writes a tidy message', () => {
  assert.equal(contactMessage({ name: 'Amina', contact: '0712', text: ' Do you work with salons? ' }), 'Hi Rahisisha Biashara,\nDo you work with salons?\nFrom: Amina, 0712');
  assert.equal(contactMessage({ text: 'Hello' }), 'Hi Rahisisha Biashara,\nHello');
  assert.equal(contactMessage(), 'Hi Rahisisha Biashara,');
});

// REAL LIFE: only real ways to reach you are drawn.
test('5. availableWays reports what is filled in', () => {
  assert.deepEqual(availableWays({ whatsapp: '', email: '', phone: '', hours: '', location: '' }), { whatsapp: false, email: false, phone: false, hours: false, location: false });
  const all = availableWays({ whatsapp: '254712345678', email: 'a@b.co', phone: '+254 712 345 678', hours: '8 to 6', location: 'Nairobi' });
  assert.deepEqual(all, { whatsapp: true, email: true, phone: true, hours: true, location: true });
  assert.equal(availableWays({ email: 'not-an-email' }).email, false);
});

// REAL LIFE: the committed details must be valid, whether filled or empty.
test('6. the real CONTACT has a usable shape', () => {
  for (const k of ['whatsapp', 'email', 'phone', 'hours', 'location']) assert.equal(typeof CONTACT[k], 'string', k);
  if (CONTACT.whatsapp) assert.ok(whatsappLink(CONTACT.whatsapp), 'whatsapp number should be digits with country code');
});

// REAL LIFE: the form must refuse an empty message and use the safe window options.
test('7. the form checks the message and opens WhatsApp safely; the page shows only real ways', () => {
  const form = read('src/components/site/ContactForm.js');
  assert.match(form, /if \(!text\.trim\(\)\)/);
  assert.match(form, /noopener,noreferrer/);
  const page = read('src/app/contact/page.js');
  assert.match(page, /availableWays\(CONTACT\)/);
  assert.match(page, /ways\.whatsapp &&/);
});

// (Week 31 Day 5) REAL LIFE: a visitor must be able to reach you. If this fails, your real WhatsApp, email or hours were blanked or broken and the Contact page loses that way of reaching you.
test('7. your real WhatsApp, email and hours are filled in and usable', () => {
  const ways = availableWays(CONTACT);
  assert.equal(ways.whatsapp, true);
  assert.equal(ways.email, true);
  assert.equal(ways.hours, true);
  assert.match(whatsappLink(CONTACT.whatsapp), /^https:\/\/wa\.me\/254\d{9}$/);
});
