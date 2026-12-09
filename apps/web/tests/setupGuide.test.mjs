/**
 * FILE: apps/web/tests/setupGuide.test.mjs   (Week 31 Day 4, setup tracker, next step, Automatic M-Pesa help)
 *
 * RELATED FILES:
 *  - apps/web/docs/tests/setupGuide.test.md : the guide for this file.
 *  - apps/web/src/lib/setupGuide.js : the code under test.
 *  - apps/web/src/lib/setupView.js : STEPS and setupStepsView, which setupGuide reads.
 *
 * WHY THIS FILE EXISTS: the tracker and the "next" button decide where a new owner goes. These tests pin every rule with plain node.
 * WHY IMPORTANT: a wrong tick or a wrong next link strands a new owner; a wrong support number sends help requests to a stranger.
 * DANGER: if the "never ticks by itself" test is removed, a later change could tick steps the API still sees as open.
 * HOW TO USE: node --test tests/setupGuide.test.mjs
 * HOW TO USE THIS WHEN A TEST FAILS: read the test name as a sentence, find its REAL LIFE line, see who is hurt, fix the code, not the test.
 *      Failing 1-3: the tracker lies about progress. 4-6: the next-step button points wrong. 7-8: support contact or secrets safety.
 * REUSE IN FUTURE PROJECTS: copy the file with setupGuide.js; change the STEPS keys in `setup()` below.
 *
 * WHAT IT SOLVES:
 *      Real life: Amina has finished contact and product and is on How customers buy. These tests prove the strip says done, done, current, todo and the banner offers the share step.
 *
 * SYSTEM DESIGN:
 *      Layer: test (plain node --test, no browser). Flow: test -> setupGuide.js pure functions -> setupView.js (STEPS, setupStepsView). Nothing is mocked because the code under test is pure.
 *
 * SYSTEM DESIGN PRINCIPLE:
 *      Functional core tested without any framework; one behaviour per test; the done flags come from a fake API answer built by the setup() helper, mirroring GET /v1/setup.
 *
 * RULES:
 *      1. Each test has a REAL LIFE line. 2. Tests describe behaviour a person would notice, not internals. 3. Imports end in .js. 4. Never edit a test to make it pass: read what it protects first.
 *
 * WHY IT IS USED:
 *      Run with the whole web suite (node --test "tests/*.test.mjs") before every push, so a change to the steps list cannot silently break the tracker or the next-step button.
 *
 * PRACTICAL EXAMPLE:
 *      Test 5: only the Share step and the saved Payment step are open; the banner must skip the saved step and, if nothing else is open, say nothing instead of pointing back.
 *
 * DECISIONS:
 *      A tiny setup(done) helper instead of full API fixtures keeps each test to a few lines. The support number is asserted literally so a typo is caught.
 *
 * WHERE USED:
 *      Runs under apps/web/package.json test script together with the other tests in apps/web/tests.
 *
 * TRADEOFFS:
 *      Gain: fast (milliseconds) and precise. Cost: it cannot catch a wiring mistake in a component; setupLayout2.test.mjs covers that.
 *
 * WHEN SOMETHING GOES WRONG:
 *      A test fails after you edit STEPS in setupView.js -> the tracker labels (SHORT_LABELS) or the expected next step changed: update the test only if the new behaviour is intended.
 *      Test 7 fails -> the support number or message wording changed; check every owner can still reach you before updating.
 *
 * EXPLAINED PIECE BY PIECE:
 *      KEYS and setup(done) build a fake setup answer. Tests 1-3 cover the tracker, 4-6 the next-step banner, 7 the support link, 8 the Automatic M-Pesa help words.
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import { trackerView, nextStepView, supportHref, SUPPORT, AUTO_MPESA } from '../src/lib/setupGuide.js';

// WHAT THIS IS: builds the answer GET /v1/setup gives, from a list of done keys.
const KEYS = ['profile', 'product', 'payment', 'share'];
const setup = (done) => ({ steps: KEYS.map((key) => ({ key, done: done.includes(key) })) });

// REAL LIFE: the owner finished contact and product and is on How customers buy.
test('1. the tracker shows done, done, current, todo', () => {
  const t = trackerView(setup(['profile', 'product']), { current: 'payment' });
  assert.deepEqual(t.steps.map((s) => s.state), ['done', 'done', 'current', 'todo']);
  assert.equal(t.doneText, '2 of 4 done');
  assert.equal(t.steps[2].label, 'How customers buy');
});

// REAL LIFE: the tick comes only from the API. A page claiming to be on a finished step must not un-tick it.
test('2. a step the API says is done is never shown as current', () => {
  const t = trackerView(setup(['profile', 'product', 'payment']), { current: 'payment' });
  assert.deepEqual(t.steps.map((s) => s.state), ['done', 'done', 'done', 'current'], 'current moves to the first open step');
});

// REAL LIFE: a finished shop, or a failed read, must show no strip.
test('3. a complete shop or an unreadable answer gives no tracker', () => {
  assert.equal(trackerView(setup(KEYS)), null);
  assert.equal(trackerView(null), null);
  assert.equal(trackerView({ steps: [{ key: 'mystery', done: false }] }), null);
});

// REAL LIFE: after saving How customers buy, the owner is offered the share step.
test('4. after saving the payment step the banner offers the next open step', () => {
  const n = nextStepView(setup(['profile', 'product', 'payment']), { saved: 'payment' });
  assert.equal(n.kind, 'next');
  assert.match(n.title, /Share your shop link/);
  assert.equal(n.href, '/setup#share');
});

// REAL LIFE: the banner must never send the owner back to the page they just saved, even if the API has not ticked it.
test('5. the banner skips the step just saved', () => {
  const n = nextStepView(setup(['profile', 'product']), { saved: 'payment' });
  assert.match(n.title, /Share your shop link/);
  assert.equal(nextStepView(setup(['profile', 'product', 'share']), { saved: 'payment' }), null, 'only the saved step is open: say nothing');
});

// REAL LIFE: all four done, the banner celebrates and points to the Overview.
test('6. a ready shop points to the overview', () => {
  const n = nextStepView(setup(KEYS), { saved: 'share' });
  assert.equal(n.kind, 'ready');
  assert.equal(n.href, '/dashboard');
  assert.equal(nextStepView(null), null);
});

// REAL LIFE: help requests go to Rahisisha's WhatsApp, with the shop named so support knows who is asking.
test('7. the support link opens WhatsApp to the support number with a typed message', () => {
  assert.equal(SUPPORT.whatsapp, '254729940486');
  const href = supportHref('automatic M-Pesa', "Amina's Boutique");
  assert.match(href, /^https:\/\/wa\.me\/254729940486\?text=/);
  const text = decodeURIComponent(href.split('?text=')[1]);
  assert.equal(text, "Hello Rahisisha, I need help with automatic M-Pesa for my shop (Amina's Boutique).");
  assert.match(decodeURIComponent(supportHref().split('?text=')[1]), /my shop/);
});

// REAL LIFE: the panel must never ask owners to hand over keys in chat, and must name the four things to prepare.
test('8. the Automatic M-Pesa help asks for no secrets and lists what is needed', () => {
  assert.match(AUTO_MPESA.safety, /Never send your keys/);
  assert.equal(AUTO_MPESA.needs.length, 3);
  assert.match(AUTO_MPESA.needs.join(' '), /till or paybill/);
  assert.match(AUTO_MPESA.needs.join(' '), /consumer key/);
  assert.match(AUTO_MPESA.needs.join(' '), /passkey/);
  assert.equal(AUTO_MPESA.contactLabel, 'Contact Rahisisha for help');
});
