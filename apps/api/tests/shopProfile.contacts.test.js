// =============================================================================
// FILE: apps/api/tests/shopProfile.contacts.test.js   (Week 30 Day 3, shop profile)
// =============================================================================
//
// RELATED FILES
//   apps/api/docs/tests/shopProfile.contacts.test.md   its guide
//   apps/api/src/controllers/shopProfile.controller.js  the owner form checks
//   apps/api/src/services/shopProfile.service.js        saves and reads the new boxes
//   sql/migrations/039_shop_profile_contacts.sql        the columns (must be applied first)
//
// WHY THIS FILE EXISTS: proves the owner can save the new profile boxes (call number, delivery note, About, hours, contacts switch) and that bad input is refused.
// WHY IMPORTANT: these boxes feed the About and Contact tabs and the contacts shown after payment.
// DANGER: needs migration 039 applied to the test database.
// WHAT IT SOLVES: catches a lost box on partial save, a wrong phone shape, and a switch that accepts "yes" instead of a real true or false.
// SYSTEM DESIGN PRINCIPLE: test through the owner's real door (login cookie + HTTP).
// HOW TO USE: npm test -- tests/shopProfile.contacts.test.js
// WHEN A TEST FAILS: read the name as a sentence; the REAL LIFE comment says who is hurt.
// =============================================================================
import request from 'supertest';
import dotenv from 'dotenv';
import app from '../src/app.js';
import { signupTestShop } from './helpers/categoryKit.js';

dotenv.config();

let cookie;
// WHAT THIS IS: the owner's save and read calls.
const put = (body) => request(app).put('/v1/shop/profile').set('Cookie', cookie).send(body);
const get = () => request(app).get('/v1/shop/profile').set('Cookie', cookie);

beforeAll(async () => {
  cookie = (await signupTestShop('Contacts Shop')).cookie;
});

describe('shop profile: contacts, delivery note, About and hours', () => {
  // REAL LIFE: the owner fills in the new form and finds it all there tomorrow.
  test('1. saving the new boxes stores them, and the call number is cleaned to 254 form', async () => {
    const res = await put({
      callNumber: '0722 000 002', deliveryNote: 'We deliver in 1-2 days',
      about: 'Family dress shop', workingHours: 'Mon-Sat 8-6', showContacts: true,
    });
    expect(res.status).toBe(200);
    expect(res.body.data).toMatchObject({
      call_number: '254722000002', delivery_note: 'We deliver in 1-2 days',
      about: 'Family dress shop', working_hours: 'Mon-Sat 8-6', show_contacts: true,
    });
  });

  // REAL LIFE: changing only the hours must not wipe the owner's other boxes.
  test('2. a partial save leaves the other new boxes alone', async () => {
    await put({ workingHours: 'Mon-Fri 9-5' });
    const res = await get();
    expect(res.body.data).toMatchObject({ working_hours: 'Mon-Fri 9-5', about: 'Family dress shop', call_number: '254722000002' });
  });

  // REAL LIFE: the owner can hide the contacts, and show them again.
  test('3. the contacts switch turns off and on, and only a real true or false is accepted', async () => {
    expect((await put({ showContacts: false })).body.data.show_contacts).toBe(false);
    expect((await put({ showContacts: true })).body.data.show_contacts).toBe(true);
    const bad = await put({ showContacts: 'yes' });
    expect(bad.status).toBe(400);
  });

  // REAL LIFE: a mistyped number or an essay in a small box is refused, with the box named.
  test('4. a bad call number and too-long text are refused', async () => {
    expect((await put({ callNumber: '12345' })).status).toBe(400);
    expect((await put({ deliveryNote: 'x'.repeat(301) })).status).toBe(400);
    expect((await put({ about: 'x'.repeat(1001) })).status).toBe(400);
    expect((await put({ workingHours: 'x'.repeat(121) })).status).toBe(400);
  });

  // REAL LIFE: emptying a box means "nothing written", not an empty string.
  test('5. empty text clears a new box', async () => {
    // (UPDATED, at least one number) a WhatsApp number is sent too, so clearing the call number leaves the shop reachable
    const res = await put({ deliveryNote: '', callNumber: '', whatsappNumber: '0711 000 001' });
    expect(res.body.data.delivery_note).toBeNull();
    expect(res.body.data.call_number).toBeNull();
  });

  // REAL LIFE: a shop must be reachable: a save that leaves BOTH numbers empty is refused, with a clear message.
  test('6. a save that leaves both numbers empty is refused', async () => {
    await put({ whatsappNumber: '0711 000 001', callNumber: '' });
    const res = await put({ whatsappNumber: '', callNumber: '' });
    expect(res.status).toBe(400);
    expect(res.body.error.details.numbers).toMatch(/WhatsApp number or a call number/);
    // nothing was changed
    expect((await get()).body.data.whatsapp_number).toBe('254711000001');
  });

  // REAL LIFE: clearing one number is fine while the other stays (also when only one box is sent).
  test('7. one number is enough, and clearing only one box keeps the other', async () => {
    await put({ whatsappNumber: '0711 000 001', callNumber: '0722 000 002' });
    expect((await put({ callNumber: '' })).status).toBe(200);
    const res = await put({ whatsappNumber: '' });
    expect(res.status).toBe(400); // the call box is already empty, so this would leave none
  });

  // REAL LIFE: older flows that do not touch the numbers (a town-only update) keep working.
  test('8. a save that does not mention the numbers is never blocked by the rule', async () => {
    const res = await put({ town: 'Kitengela' });
    expect(res.status).toBe(200);
  });
});
