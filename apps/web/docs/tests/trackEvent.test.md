# trackEvent.test.mjs

**FILE: apps/web/tests/trackEvent.test.mjs** 

This guide is generated from the file's own header and the comment above every piece of code, so the two always agree. If you change the code, change its comments and re-read this guide.

## RELATED FILES

- [tests/trackEvent.test.mjs](../../tests/trackEvent.test.mjs) : the code itself.
- [apps/web/docs/tests/trackEvent.test.md](trackEvent.test.md) : .. its own guide
- [apps/web/src/lib/trackEvent.js](../../src/lib/trackEvent.js) : .. the file under test
- [apps/web/src/hooks/useTrackEvent.js](../../src/hooks/useTrackEvent.js) : .. the hook that uses these rules

## WHY THIS FILE EXISTS

Pins every rule that decides whether a visit or tap is counted, so the report cannot be inflated or silent.

## WHY IMPORTANT

Real life: a shopper refreshing ten times would show as ten visitors; a bad kind word would leave the report at zero.

## DANGER

If this test is deleted or weakened, a broken counting or report rule can reach an owner unnoticed. a shopper refreshing ten times would show as ten visitors; a bad kind word would leave the report at zero.

## WHAT IT SOLVES

Real life: a shopper refreshing ten times would show as ten visitors; a bad kind word would leave the report at zero.

## SYSTEM DESIGN PRINCIPLE

Functional core tests (pure functions need no browser); source-text wiring checks with comments removed so a comment cannot fake a pass.

## SYSTEM DESIGN

Layer: test. Flow: node --test -> [this file] -> pure lib functions or source text. In: nothing. Out: pass or fail. Must never: call the network, a database or the real clock.

## RULES

Plain node:test, imports end in .js, one REAL LIFE comment above every test, a WHAT THIS IS comment above every helper.

## WHY IT IS USED

Runs in the web suite (node --test "tests/*.test.mjs") before every commit.

## PRACTICAL EXAMPLE

cd apps/web ; node --test tests/trackEvent.test.mjs

## DECISIONS

Text checks for wiring instead of a browser test: fast, no installs, and they fail with a clear name.

## WHERE USED

Web test suite.

## TRADEOFFS

Gain: fast and exact. Cost: wiring checks read source text, so renaming a symbol means updating the test.

## HOW TO USE

cd apps/web ; node --test tests/trackEvent.test.mjs

THIS WHEN A TEST FAILS
  Read the test name as a sentence, find the REAL LIFE comment above it to see who is hurt, then fix the code (not the test) unless the rule really changed. Urgent when it is about wrong numbers or a lost button; calm when it is about wording.

## REUSE IN FUTURE PROJECTS

1. Salon booking app: copy the structure to test its page-view counting. 2. School fee tracker: same for its Fees report. Change the imports and the expected words. First test to run: cd apps/web ; node --test tests/trackEvent.test.mjs

## WHEN SOMETHING GOES WRONG

Read the failing name: it says which rule broke. Fix the code, or if the rule truly changed, change the test and its REAL LIFE line together.

## EXPLAINED PIECE BY PIECE

A small helper (if any), then one test per rule, each with a REAL LIFE comment.

## LINE BY LINE

Each block below is the real code. The plain-words explanation is the comment that sits above it in the file.

```js
import test from 'node:test';
import assert from 'node:assert/strict';
```

Plain words: this block is explained by the comments written inside it (see the code above).

```js
import { EVENT_KINDS, kindForButton, nairobiDay, eventKey, shouldSend, markSent, eventPath, eventBody, sendEvent } from '../src/lib/trackEvent.js';
```

Plain words: this block is explained by the comments written inside it (see the code above).

```js
const T0 = Date.parse('2026-12-10T06:00:00Z');
const MIN = 60 * 1000;
```

WHAT THIS IS: a fixed moment (10 Dec 2026, 09:00 Nairobi) so no test depends on the real clock.

```js
test('1. the four kind words match the API list exactly', () => {
  assert.deepEqual([...EVENT_KINDS], ['visit', 'whatsapp_tap', 'call_tap', 'product_view']);
  assert.ok(Object.isFrozen(EVENT_KINDS));
});
```

REAL LIFE: if a kind word drifts from the API's list, every tap answers 400 and nothing is counted.

```js
test('2. kindForButton maps inquiry and call, and ignores everything else', () => {
  assert.equal(kindForButton('inquiry'), 'whatsapp_tap');
  assert.equal(kindForButton('call'), 'call_tap');
  assert.equal(kindForButton('checkout'), null);
  assert.equal(kindForButton('toString'), null);
  assert.equal(kindForButton(undefined), null);
});
```

REAL LIFE: Ask on WhatsApp counts as a WhatsApp tap, Call shop as a call, and an unknown button as nothing.

```js
test('3. nairobiDay uses Nairobi time (UTC+3)', () => {
  assert.equal(nairobiDay(Date.parse('2026-12-09T22:30:00Z')), '2026-12-10');
  assert.equal(nairobiDay(Date.parse('2026-12-09T20:59:00Z')), '2026-12-09');
});
```

REAL LIFE: 22:30 UTC on 9 December is already 10 December in Nairobi, so a late visit lands on the right day.

```js
test('4. eventKey separates kind and product', () => {
  assert.equal(eventKey('bree', 'visit'), 'bree|visit|');
  assert.notEqual(eventKey('bree', 'whatsapp_tap', 'p1'), eventKey('bree', 'whatsapp_tap', 'p2'));
});
```

REAL LIFE: a visit and a tap on the same product need different labels in the phone's memory.

```js
test('5. a visit is counted once per Nairobi day', () => {
  const key = eventKey('bree', 'visit');
  assert.equal(shouldSend({}, key, 'visit', T0), true);
  const seen = markSent({}, key, T0);
  assert.equal(shouldSend(seen, key, 'visit', T0 + 60 * MIN), false);
  assert.equal(shouldSend(seen, key, 'visit', T0 + 20 * 60 * MIN), true);
});
```

REAL LIFE: a shopper pressing refresh all morning is ONE visit; tomorrow they count again.

```js
test('6. a tap is counted at most once a minute', () => {
  const key = eventKey('bree', 'whatsapp_tap', 'p1');
  const seen = markSent({}, key, T0);
  assert.equal(shouldSend(seen, key, 'whatsapp_tap', T0 + 59 * 1000), false);
  assert.equal(shouldSend(seen, eventKey('bree', 'call_tap', 'p1'), 'call_tap', T0 + 1000), true, 'a different kind is its own count');
  assert.equal(shouldSend(seen, key, 'whatsapp_tap', T0 + MIN), true);
});
```

REAL LIFE: an accidental double tap is one WhatsApp tap; a real second tap later counts.

```js
test('7. a product view is counted at most once every 30 minutes per product', () => {
  const key = eventKey('bree', 'product_view', 'p1');
  const seen = markSent({}, key, T0);
  assert.equal(shouldSend(seen, key, 'product_view', T0 + 29 * MIN), false);
  assert.equal(shouldSend(seen, key, 'product_view', T0 + 30 * MIN), true);
  assert.equal(shouldSend(seen, eventKey('bree', 'product_view', 'p2'), 'product_view', T0 + MIN), true);
});
```

REAL LIFE: going back and forth between two products must not inflate "views".

```js
test('8. unknown kinds are never sent and damaged memory counts as empty', () => {
  assert.equal(shouldSend({}, 'k', 'hack', T0), false);
  assert.equal(shouldSend(null, 'k', 'visit', T0), true);
  assert.equal(shouldSend({ k: 'abc' }, 'k', 'visit', T0), true);
});
```

REAL LIFE: an unknown kind or damaged memory must never send junk or crash the page.

```js
test('9. markSent returns a new object and forgets entries older than two days', () => {
  const old = { a: T0 - 3 * 24 * 60 * MIN, b: T0 - 60 * MIN };
  const next = markSent(old, 'c', T0);
  assert.deepEqual(Object.keys(next).sort(), ['b', 'c']);
  assert.equal(Object.keys(old).length, 2);
  assert.equal(next.c, T0);
});
```

REAL LIFE: the phone's memory must not grow forever, and the old object is not changed (safe for React).

```js
test('10. eventPath and eventBody build the message and never include personal data', () => {
  assert.equal(eventPath('bree-shoes'), '/storefront/bree-shoes/events');
  assert.equal(eventPath('a/b'), '/storefront/a%2Fb/events');
  assert.deepEqual(JSON.parse(eventBody('whatsapp_tap', 'p1')), { kind: 'whatsapp_tap', productId: 'p1' });
  assert.deepEqual(JSON.parse(eventBody('visit', 'p1')), { kind: 'visit' });
  assert.deepEqual(JSON.parse(eventBody('call_tap')), { kind: 'call_tap' });
});
```

REAL LIFE: the address must be the public door and the shop word must be safe to put in an address.

```js
test('11. sendEvent posts to the right address and never throws', () => {
  const calls = [];
  const ok = (url, init) => { calls.push([url, init]); return Promise.resolve({}); };
  sendEvent('bree', 'visit', undefined, ok, 'https://api.test/v1');
  assert.equal(calls[0][0], 'https://api.test/v1/storefront/bree/events');
  assert.equal(calls[0][1].method, 'POST');
  assert.equal(calls[0][1].keepalive, true);
  assert.equal(calls[0][1].headers['Content-Type'], 'application/json');
  assert.doesNotThrow(() => sendEvent('bree', 'visit', undefined, () => { throw new Error('offline'); }, 'x'));
  assert.doesNotThrow(() => sendEvent('bree', 'visit', undefined, () => Promise.reject(new Error('offline')), 'x'));
  assert.doesNotThrow(() => sendEvent('', 'visit', undefined, ok, 'x'));
  assert.equal(calls.length, 1, 'no shop word means nothing is sent');
});
```

REAL LIFE: a dead network must never break the shop page for the shopper.

## WHEN SOMETHING GOES WRONG / WHEN A TEST FAILS

Read the failing name: it says which rule broke. Fix the code, or if the rule truly changed, change the test and its REAL LIFE line together.

## If you only read this part

- **Why This File Exists:**   Pins every rule that decides whether a visit or tap is counted, so the report cannot be inflated or silent.
- **What It Solves:**   Real life: a shopper refreshing ten times would show as ten visitors; a bad kind word would leave the report at zero.
- **How To Use:**   cd apps/web ; node --test tests/trackEvent.test.mjs THIS WHEN A TEST FAILS   Read the test name as a sentence, find the REAL LIFE comment above it to see who is hurt, then fix the code (not the test) unless the rule really changed. Urgent when it is about wrong numbers or a lost button; calm when it is about wording.
