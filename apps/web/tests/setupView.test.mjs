/**
 * FILE: apps/web/tests/setupView.test.mjs   (Week 31 Day 2, Setup checklist: rules of the web side)
 *
 * RELATED FILES:
 *  - apps/web/docs/tests/setupView.test.md : the guide for this file.
 *  - apps/web/src/lib/setupView.js : the file under test.
 *  - apps/api/src/services/setupParams.js : the API word lists test 9 compares with.
 *
 * WHY THIS FILE EXISTS: the card, the line and the payment preview are pure rules; plain node proves them.
 * HOW TO USE: node --test tests/setupView.test.mjs
 * WHEN A TEST FAILS: see the guide; tests 1 (progress), 5 (number rules) and 9 (words equal the API) matter most.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import {
  setupCardView, setupStepsView, setupLineView, hideSetupLine, paymentDraft, paymentProblems, paymentBody, apiProblems, payPreview, toLocal,
  PAY_METHODS, PAY_KINDS, PAY_CHOICES,
} from '../src/lib/setupView.js';

// WHAT THIS IS: builds an API-shaped setup answer from four true/false values.
const setup = (p, d, y, s) => ({
  steps: [{ key: 'profile', done: p }, { key: 'product', done: d }, { key: 'payment', done: y }, { key: 'share', done: s }],
  complete: p && d && y && s,
});

// REAL LIFE: the owner must see an honest count and the right next step.
test('1. card: 2 of 4 done is 50% and the first open step is next', () => {
  const c = setupCardView(setup(true, true, false, false));
  assert.equal(c.doneText, '2 of 4 done');
  assert.equal(c.percent, 50);
  assert.deepEqual(c.steps.filter((s) => s.isNext).map((s) => s.key), ['payment']);
  assert.equal(c.steps[2].href, '/setup/payment');
  assert.equal(c.steps[0].title, 'Add how customers reach you'); // WhatsApp OR a call number (changed after feedback)
});

// REAL LIFE: a finished shop must not see the card for ever; a broken answer must not crash Overview.
test('2. no card when complete, missing or broken', () => {
  assert.equal(setupCardView(setup(true, true, true, true)), null);
  assert.equal(setupCardView(null), null);
  assert.equal(setupCardView({}), null);
  assert.equal(setupCardView({ steps: 'x' }), null);
});

// REAL LIFE: a ready shop must still be able to open its four steps and change them.
test('2b. the setup page view stays when everything is done', () => {
  const v = setupStepsView(setup(true, true, true, true));
  assert.equal(v.complete, true);
  assert.equal(v.title, 'Your shop is ready');
  assert.equal(v.doneText, '4 of 4 done');
  assert.equal(v.percent, 100);
  assert.equal(v.steps.length, 4);
  assert.ok(v.steps.every((s) => s.done && !s.isNext));
  assert.equal(setupStepsView(setup(true, false, false, false)).title, 'Get your shop ready');
  assert.equal(setupStepsView(null), null);
});

// REAL LIFE: a newer API with a fifth step must not break this page.
test('3. unknown steps are ignored', () => {
  const c = setupCardView({ steps: [{ key: 'logo', done: false }, { key: 'profile', done: false }], complete: false });
  assert.equal(c.steps.length, 1);
  assert.equal(c.doneText, '0 of 1 done');
});

// REAL LIFE: the thin line must point at the next step in one tap.
test('4. line opens the setup page and hides only on the setup pages', () => {
  const l = setupLineView(setup(true, false, false, false));
  assert.equal(l.text, 'Finish setting up your shop (1 of 4)');
  assert.equal(l.href, '/setup'); // the line opens the Set up my shop page, not one step
  assert.equal(l.linkText, 'Set up my shop');
  assert.equal(setupLineView(setup(true, true, true, true)), null);
  for (const p of ['/setup', '/setup/payment']) assert.equal(hideSetupLine(p), true);
  // Overview shows the line too (only the Set up my shop pages hide it)
  for (const p of ['/dashboard', '/orders', '/customers', '/settings-setup', '']) assert.equal(hideSetupLine(p), false);
});

// REAL LIFE: a wrong till must be told at once, with the same rules as the API.
test('5. quick number checks match the API rules', () => {
  const m = (kind, number, account = '') => paymentProblems({ choice: 'manual', kind, number, account });
  assert.deepEqual(m('till', '5123456'), {});
  assert.deepEqual(m('till', '5 123 456'), {});
  assert.match(m('till', '123').number, /5 to 7 digits/);
  assert.match(m('till', '1234').number, /5 to 7 digits/); // one digit under the limit (catches a loosened rule)
  assert.deepEqual(m('till', '1234567'), {}); // exactly 7 is fine
  assert.match(m('till', '12345678').number, /5 to 7 digits/);
  assert.match(m('paybill', 'abc', 'X').number, /paybill/);
  assert.match(m('paybill', '123456', '').account, /account name/);
  assert.match(m('paybill', '123456', 'x'.repeat(31)).account, /account name/);
  assert.deepEqual(m('paybill', '123456', 'ZAWADI'), {});
  assert.deepEqual(m('send', '0712 345 678'), {});
  assert.deepEqual(m('send', '254712345678'), {});
  assert.match(m('send', '12345').number, /mobile/);
  assert.deepEqual(paymentProblems({ choice: 'whatsapp', kind: 'till', number: 'junk' }), {});
});

// REAL LIFE: the API refuses unknown fields, so the body must hold only what the choice needs.
test('6. the body has only the fields the choice needs', () => {
  assert.deepEqual(paymentBody({ choice: 'whatsapp', kind: 'till', number: '5123456' }), { method: 'whatsapp' });
  assert.deepEqual(paymentBody({ choice: 'manual', kind: 'till', number: ' 5123456 ', account: 'x' }), { method: 'manual', kind: 'till', number: '5123456' });
  assert.deepEqual(paymentBody({ choice: 'manual', kind: 'paybill', number: '123456', account: ' ZAWADI ' }), { method: 'manual', kind: 'paybill', number: '123456', account: 'ZAWADI' });
  assert.deepEqual(paymentBody({ choice: 'manual', kind: 'send', number: '0712 345 678' }), { method: 'manual', kind: 'send', number: '0712 345 678' });
});

// REAL LIFE: reopening the page shows what was saved, a phone in the form the owner types.
test('7. the form starts from what is saved, WhatsApp when nothing is', () => {
  assert.deepEqual(paymentDraft(null), { choice: 'whatsapp', kind: 'till', number: '', account: '' });
  assert.deepEqual(paymentDraft({ method: 'manual', kind: 'send', number: '254712345678', account: null }), { choice: 'manual', kind: 'send', number: '0712 345 678', account: '' });
  assert.equal(paymentDraft({ method: 'manual', kind: 'bogus' }).choice, 'whatsapp');
  assert.equal(toLocal('254712345678'), '0712 345 678');
  assert.equal(toLocal('abc'), 'abc');
});

// REAL LIFE: the preview must say what customers will really see, and mark the example amounts.
test('8. the preview wording', () => {
  const t = payPreview({ choice: 'manual', kind: 'till', number: '5123456' }, 'Zawadi Fashions');
  assert.equal(t.title, 'Pay to');
  assert.deepEqual(t.rows[0], { label: 'Till number', value: '5123456' });
  assert.ok(t.rows.some((r) => r.label === 'Name' && r.value === 'Zawadi Fashions'));
  assert.ok(t.rows.filter((r) => /example/.test(r.value)).length === 2);
  const p = payPreview({ choice: 'manual', kind: 'paybill', number: '123456', account: 'ZAWADI' }, 'Z');
  assert.ok(p.rows.some((r) => r.label === 'Account' && r.value === 'ZAWADI'));
  const s = payPreview({ choice: 'manual', kind: 'send', number: '254712345678' }, 'Z');
  assert.deepEqual(s.rows[0], { label: 'Send money to', value: '0712 345 678' });
  assert.match(payPreview({ choice: 'whatsapp' }, 'Zawadi').note, /Zawadi on WhatsApp/);
  assert.match(payPreview({ choice: 'manual', kind: 'till', number: '' }, '').rows[0].value, /your number/);
});

// REAL LIFE: web and API must agree on the allowed words, or a valid choice is refused. Skipped if the API folder is not next to the web app.
test('9. word lists equal the API word lists; automatic M-Pesa cannot be chosen', () => {
  const apiPath = new URL('../../api/src/services/setupParams.js', import.meta.url);
  if (existsSync(apiPath)) {
    const src = readFileSync(apiPath, 'utf8');
    const grab = (name) => [...src.match(new RegExp(`${name}\\s*=\\s*\\[([^\\]]*)\\]`))[1].matchAll(/'([^']+)'/g)].map((m) => m[1]);
    assert.deepEqual(grab('PAY_METHODS'), PAY_METHODS);
    assert.deepEqual(grab('PAY_KINDS'), PAY_KINDS);
  }
  assert.equal(PAY_CHOICES.find((c) => c.id === 'auto').disabled, true);
});

// REAL LIFE: a red box must appear under the box the API named, and nothing else.
test('10. API problems keep only known boxes', () => {
  assert.deepEqual(apiProblems({ number: 'bad', evil: 'x', account: 'a' }), { number: 'bad', account: 'a' });
  assert.deepEqual(apiProblems(null), {});
});
