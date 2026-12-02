// FILE: apps/web/tests/ownerMessages.test.mjs
// RELATED FILES: src/lib/ownerMessages.js (tested here); src/lib/deliveryMessage.js (which number to use); docs/tests/ownerMessages.test.md (guide)
// WHY THIS FILE EXISTS: pins the six WhatsApp messages, which one comes next, when Send is allowed, and the wa.me link.
// DANGER: a wrong message tells a paying customer the wrong thing; a wrong "next message" makes the owner forget the delivery fee.
// HOW TO USE: cd apps/web && node --test tests/ownerMessages.test.mjs
// WHEN SOMETHING GOES WRONG: read the test name as a sentence, find its REAL LIFE line, fix that rule in src/lib/ownerMessages.js.
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  MESSAGE_STEPS,
  STEP_LABELS,
  currentStep,
  cardNote,
  stepStates,
  buildOwnerMessage,
  messageLink,
} from '../src/lib/ownerMessages.js';

// WHAT THIS IS: one paid order exactly as GET /v1/orders/:id/detail sends it.
const ORDER = {
  orderId: '3f6c9b2e-1d4a-4c7b-9e2f-5a8d1c0b7e11',
  status: 'paid',
  totalCents: 150000,
  deliveryFeeCents: null,
  deliveryNote: null,
  deliveryPhone: null,
  createdAt: '2026-12-02T07:00:00.000Z',
  mpesaReceipt: 'QGH7XYZ123',
  courierName: null,
  courierRef: null,
  messagesSent: [],
  customer: { name: 'Wanjiru Kamau', phone: '254712345678' },
  items: [{ name: 'Floral dress', quantity: 1 }],
};
const SHOP = { name: 'Amina Dresses', payTo: '254711222333' };
const withOrder = (patch) => ({ ...ORDER, ...patch });

// REAL LIFE: the web, the API and the database must all know the same six steps.
test('there are six steps, each with a label', () => {
  assert.deepEqual(MESSAGE_STEPS, ['ask_place', 'fee', 'packed', 'sent', 'delivered', 'cancelled']);
  for (const k of MESSAGE_STEPS) assert.ok(STEP_LABELS[k], k);
});

// REAL LIFE: which message does the owner send next for each order?
test('currentStep follows the status, and keeps the fee until it is sent', () => {
  assert.equal(currentStep(withOrder({ status: 'paid' })), 'fee');
  assert.equal(currentStep(withOrder({ status: 'packed' })), 'fee');
  assert.equal(currentStep(withOrder({ status: 'packed', messagesSent: ['fee'] })), 'packed');
  assert.equal(currentStep(withOrder({ status: 'sent' })), 'sent');
  assert.equal(currentStep(withOrder({ status: 'delivered' })), 'delivered');
  assert.equal(currentStep(withOrder({ status: 'cancelled' })), 'cancelled');
  assert.equal(currentStep(withOrder({ status: 'created' })), null);
  assert.equal(currentStep(null), null);
});

// REAL LIFE: the small note under each order card: orange when a message is waiting, green when it is done.
test('cardNote is todo until the step is sent, then done; it reads list rows (snake_case) too', () => {
  assert.deepEqual(cardNote({ status: 'paid', messages_sent: [] }), { kind: 'todo', text: 'Fee message not sent' });
  assert.deepEqual(cardNote({ status: 'paid', messages_sent: ['fee'] }), { kind: 'done', text: 'Fee message sent' });
  assert.deepEqual(cardNote({ status: 'packed', messages_sent: ['fee'] }), { kind: 'todo', text: 'Packed message not sent' });
  assert.deepEqual(cardNote({ status: 'sent', messagesSent: ['sent'] }), { kind: 'done', text: 'On its way message sent' });
  assert.deepEqual(cardNote({ status: 'delivered', messages_sent: ['delivered'] }), { kind: 'done', text: 'All messages sent' });
  assert.equal(cardNote({ status: 'created' }), null);
});

// REAL LIFE: junk from the server must not crash the card.
test('cardNote ignores junk in the sent list', () => {
  assert.deepEqual(cardNote({ status: 'paid', messages_sent: 'fee' }), { kind: 'todo', text: 'Fee message not sent' });
  assert.deepEqual(cardNote({ status: 'paid', messages_sent: ['nonsense'] }), { kind: 'todo', text: 'Fee message not sent' });
});

// REAL LIFE: a paid order shows five rows; the first two are "send now", the rest wait.
test('stepStates on a paid order: ask place and fee now, the rest later', () => {
  const rows = stepStates(withOrder({ status: 'paid', deliveryFeeCents: 20000 }));
  assert.deepEqual(rows.map((r) => [r.key, r.state]), [
    ['ask_place', 'now'],
    ['fee', 'now'],
    ['packed', 'later'],
    ['sent', 'later'],
    ['delivered', 'later'],
  ]);
  assert.equal(rows[0].enabled, true);
  assert.equal(rows[2].enabled, false);
  assert.equal(rows[2].why, 'later');
});

// REAL LIFE: the owner must never send "the delivery fee is KES null".
test('the fee step cannot be sent until a fee is saved', () => {
  const rows = stepStates(withOrder({ status: 'paid', deliveryFeeCents: null }));
  const fee = rows.find((r) => r.key === 'fee');
  assert.equal(fee.enabled, false);
  assert.equal(fee.why, 'save the fee first');
  const withFee = stepStates(withOrder({ status: 'paid', deliveryFeeCents: 0 })).find((r) => r.key === 'fee');
  assert.equal(withFee.enabled, true);
});

// REAL LIFE: a step that was never sent and whose time has passed stays visible and still sendable.
test('stepStates marks passed-but-unsent steps as missed and ticked steps as done', () => {
  const rows = stepStates(withOrder({ status: 'sent', deliveryFeeCents: 20000, messagesSent: ['fee', 'packed'] }));
  assert.deepEqual(rows.map((r) => [r.key, r.state]), [
    ['ask_place', 'missed'],
    ['fee', 'done'],
    ['packed', 'done'],
    ['sent', 'now'],
    ['delivered', 'later'],
  ]);
  assert.equal(rows.find((r) => r.key === 'ask_place').enabled, true);
});

// REAL LIFE: unpaid orders get no messages; cancelled orders get only the cancelled one.
test('created has no rows and cancelled has one', () => {
  assert.deepEqual(stepStates(withOrder({ status: 'created' })), []);
  const rows = stepStates(withOrder({ status: 'cancelled' }));
  assert.deepEqual(rows.map((r) => [r.key, r.state]), [['cancelled', 'now']]);
});

// REAL LIFE: no valid number means WhatsApp cannot open, so Send is switched off with a reason.
test('every Send is off when the order has no valid number', () => {
  const rows = stepStates(withOrder({ status: 'paid', deliveryFeeCents: 20000, customer: { name: 'X', phone: 'bad' } }));
  assert.equal(rows[0].enabled, false);
  assert.equal(rows[0].why, 'no valid number');
});

// REAL LIFE: message 1 from the plan: asks where to deliver, with the order, items and M-Pesa code.
test('ask_place names the order, the items, the code and asks for a place', () => {
  const m = buildOwnerMessage('ask_place', ORDER, SHOP);
  assert.match(m, /^Hi Wanjiru, we received your order 3F6C9B \(Floral dress x1\), paid with M-Pesa code QGH7XYZ123 on 2 Dec\./);
  assert.match(m, /Where should we deliver it\?/);
  assert.match(m, /confirm the delivery fee/);
});

// REAL LIFE: an order with no receipt on file must not say "code null".
test('ask_place works without an M-Pesa code', () => {
  const m = buildOwnerMessage('ask_place', withOrder({ mpesaReceipt: null }), SHOP);
  assert.match(m, /, paid on 2 Dec\./);
  assert.doesNotMatch(m, /null|undefined/);
});

// REAL LIFE: message 2: the fee, the place the shopper gave and where to send it.
test('fee message shows the fee in whole shillings, the place and the shop number', () => {
  const m = buildOwnerMessage('fee', withOrder({ deliveryFeeCents: 20000, deliveryNote: 'Wanjiru Kamau, Umoja, near the market' }), SHOP);
  assert.equal(
    m,
    'Hi Wanjiru, delivery to Wanjiru Kamau, Umoja, near the market for order 3F6C9B is KES 200. Please send the delivery fee to us on 0711 222 333 and we will dispatch right away.'
  );
});

// REAL LIFE: no place given and no shop number saved: the message still reads well.
test('fee message adapts when there is no place and no shop number', () => {
  const m = buildOwnerMessage('fee', withOrder({ deliveryFeeCents: 25050 }), { name: 'Amina Dresses' });
  assert.equal(m, 'Hi Wanjiru, delivery for order 3F6C9B is KES 250.50. Please send the delivery fee to us on M-Pesa and we will dispatch right away.');
});

// REAL LIFE: messages 3 to 6.
test('packed, sent, delivered and cancelled messages', () => {
  assert.match(buildOwnerMessage('packed', ORDER, SHOP), /^Hi Wanjiru, your order 3F6C9B is packed and ready\./);
  assert.match(buildOwnerMessage('sent', ORDER, SHOP), /is on its way with our rider\. They will call you on delivery\./);
  assert.match(
    buildOwnerMessage('sent', withOrder({ courierName: 'G4S', courierRef: '0700 111 222' }), SHOP),
    /is on its way via G4S \(ref 0700 111 222\)\./
  );
  assert.match(buildOwnerMessage('sent', withOrder({ courierName: 'G4S' }), SHOP), /via G4S\. They will call/);
  assert.match(buildOwnerMessage('delivered', ORDER, SHOP), /thank you for shopping with Amina Dresses!/);
  assert.match(buildOwnerMessage('delivered', ORDER, {}), /thank you for shopping with us!/);
  assert.match(buildOwnerMessage('cancelled', ORDER, SHOP), /we are sorry, we could not complete order 3F6C9B\./);
  assert.equal(buildOwnerMessage('nonsense', ORDER, SHOP), '');
});

// REAL LIFE: the wa.me link opens the customer's chat with the text typed, using the delivery number when there is one.
test('messageLink builds the wa.me address with the typed text', () => {
  const link = messageLink('packed', ORDER, SHOP);
  assert.equal(link.number, '254712345678');
  assert.ok(link.href.startsWith('https://wa.me/254712345678?text='));
  assert.equal(decodeURIComponent(link.href.split('?text=')[1]), link.message);
  const other = messageLink('packed', withOrder({ deliveryPhone: '254733000111' }), SHOP);
  assert.equal(other.number, '254733000111');
});

// REAL LIFE: no valid number means no link at all, so the button can never open an empty chat.
test('messageLink is empty for a bad number or an unknown step', () => {
  assert.equal(messageLink('packed', withOrder({ customer: { name: 'X', phone: 'bad' } }), SHOP).href, '');
  assert.equal(messageLink('nonsense', ORDER, SHOP).href, '');
  assert.doesNotThrow(() => messageLink('fee', null, null));
});
