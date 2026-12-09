# setupGuide.test.mjs

**FILE: apps/web/tests/setupGuide.test.mjs** 

This guide is generated from the file's own header and the comment above every piece of code, so the two always agree. If you change the code, change its comments and re-read this guide.

## RELATED FILES

- [tests/setupGuide.test.mjs](../../tests/setupGuide.test.mjs) : the code itself.
- [apps/web/docs/tests/setupGuide.test.md](setupGuide.test.md) : the guide for this file.
- [apps/web/src/lib/setupGuide.js](../../src/lib/setupGuide.js) : the code under test.
- [apps/web/src/lib/setupView.js](../../src/lib/setupView.js) : STEPS and setupStepsView, which setupGuide reads.

## WHY THIS FILE EXISTS

the tracker and the "next" button decide where a new owner goes. These tests pin every rule with plain node.

## WHY IMPORTANT

a wrong tick or a wrong next link strands a new owner; a wrong support number sends help requests to a stranger.

## DANGER

if the "never ticks by itself" test is removed, a later change could tick steps the API still sees as open.

## HOW TO USE

node --test tests/setupGuide.test.mjs
THIS WHEN A TEST FAILS: read the test name as a sentence, find its REAL LIFE line, see who is hurt, fix the code, not the test.
     Failing 1-3: the tracker lies about progress. 4-6: the next-step button points wrong. 7-8: support contact or secrets safety.

## REUSE IN FUTURE PROJECTS

copy the file with setupGuide.js; change the STEPS keys in `setup()` below.

## LINE BY LINE

Each block below is the real code. The plain-words explanation is the comment that sits above it in the file.

```js
import test from 'node:test';
import assert from 'node:assert/strict';
import { trackerView, nextStepView, supportHref, SUPPORT, AUTO_MPESA } from '../src/lib/setupGuide.js';
```

Plain words: this block is explained by the comments written inside it (see the code above).

```js
const KEYS = ['profile', 'product', 'payment', 'share'];
const setup = (done) => ({ steps: KEYS.map((key) => ({ key, done: done.includes(key) })) });
```

WHAT THIS IS: builds the answer GET /v1/setup gives, from a list of done keys.

```js
test('1. the tracker shows done, done, current, todo', () => {
  const t = trackerView(setup(['profile', 'product']), { current: 'payment' });
  assert.deepEqual(t.steps.map((s) => s.state), ['done', 'done', 'current', 'todo']);
  assert.equal(t.doneText, '2 of 4 done');
  assert.equal(t.steps[2].label, 'How customers buy');
});
```

REAL LIFE: the owner finished contact and product and is on How customers buy.

```js
test('2. a step the API says is done is never shown as current', () => {
  const t = trackerView(setup(['profile', 'product', 'payment']), { current: 'payment' });
  assert.deepEqual(t.steps.map((s) => s.state), ['done', 'done', 'done', 'current'], 'current moves to the first open step');
});
```

REAL LIFE: the tick comes only from the API. A page claiming to be on a finished step must not un-tick it.

```js
test('3. a complete shop or an unreadable answer gives no tracker', () => {
  assert.equal(trackerView(setup(KEYS)), null);
  assert.equal(trackerView(null), null);
  assert.equal(trackerView({ steps: [{ key: 'mystery', done: false }] }), null);
});
```

REAL LIFE: a finished shop, or a failed read, must show no strip.

```js
test('4. after saving the payment step the banner offers the next open step', () => {
  const n = nextStepView(setup(['profile', 'product', 'payment']), { saved: 'payment' });
  assert.equal(n.kind, 'next');
  assert.match(n.title, /Share your shop link/);
  assert.equal(n.href, '/setup#share');
});
```

REAL LIFE: after saving How customers buy, the owner is offered the share step.

```js
test('5. the banner skips the step just saved', () => {
  const n = nextStepView(setup(['profile', 'product']), { saved: 'payment' });
  assert.match(n.title, /Share your shop link/);
  assert.equal(nextStepView(setup(['profile', 'product', 'share']), { saved: 'payment' }), null, 'only the saved step is open: say nothing');
});
```

REAL LIFE: the banner must never send the owner back to the page they just saved, even if the API has not ticked it.

```js
test('6. a ready shop points to the overview', () => {
  const n = nextStepView(setup(KEYS), { saved: 'share' });
  assert.equal(n.kind, 'ready');
  assert.equal(n.href, '/dashboard');
  assert.equal(nextStepView(null), null);
});
```

REAL LIFE: all four done, the banner celebrates and points to the Overview.

```js
test('7. the support link opens WhatsApp to the support number with a typed message', () => {
  assert.equal(SUPPORT.whatsapp, '254729940486');
  const href = supportHref('automatic M-Pesa', "Amina's Boutique");
  assert.match(href, /^https:\/\/wa\.me\/254729940486\?text=/);
  const text = decodeURIComponent(href.split('?text=')[1]);
  assert.equal(text, "Hello Rahisisha, I need help with automatic M-Pesa for my shop (Amina's Boutique).");
  assert.match(decodeURIComponent(supportHref().split('?text=')[1]), /my shop/);
});
```

REAL LIFE: help requests go to Rahisisha's WhatsApp, with the shop named so support knows who is asking.

```js
test('8. the Automatic M-Pesa help asks for no secrets and lists what is needed', () => {
  assert.match(AUTO_MPESA.safety, /Never send your keys/);
  assert.equal(AUTO_MPESA.needs.length, 3);
  assert.match(AUTO_MPESA.needs.join(' '), /till or paybill/);
  assert.match(AUTO_MPESA.needs.join(' '), /consumer key/);
  assert.match(AUTO_MPESA.needs.join(' '), /passkey/);
  assert.equal(AUTO_MPESA.contactLabel, 'Contact Rahisisha for help');
});
```

REAL LIFE: the panel must never ask owners to hand over keys in chat, and must name the four things to prepare.

## WHEN SOMETHING GOES WRONG / WHEN A TEST FAILS

See the header of the code file.

## If you only read this part

- **Why This File Exists:** the tracker and the "next" button decide where a new owner goes. These tests pin every rule with plain node.
- **How To Use:** node --test tests/setupGuide.test.mjs THIS WHEN A TEST FAILS: read the test name as a sentence, find its REAL LIFE line, see who is hurt, fix the code, not the test.      Failing 1-3: the tracker lies about progress. 4-6: the next-step button points wrong. 7-8: support contact or secrets safety.

## Week 31 Day 4 update

Header completion (Week 31 Day 4): this file's header was topped up with the missing sections (WHY IT IS USED, PRACTICAL EXAMPLE, DECISIONS, WHERE USED, TRADEOFFS, EXPLAINED PIECE BY PIECE); nothing was removed.
