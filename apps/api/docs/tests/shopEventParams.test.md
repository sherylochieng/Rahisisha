# shopEventParams.test.js

**FILE: apps/api/tests/shopEventParams.test.js** 

This guide is generated from the file's own header and the comment above every piece of code, so the two always agree. If you change the code, change its comments and re-read this guide.

## RELATED FILES

- [tests/shopEventParams.test.js](../../tests/shopEventParams.test.js) : the code itself.
- [apps/api/docs/tests/shopEventParams.test.md](shopEventParams.test.md) : its own guide
- [apps/api/src/services/shopEventParams.js](../../src/services/shopEventParams.js) : tested
- [apps/web/src/lib/trackEvent.js](../../../web/src/lib/trackEvent.js) : its web twin (same kind words)

## WHY THIS FILE EXISTS

Pins what the public tracking door accepts.

## WHY IMPORTANT

Real life: if a junk kind got through, the table would fill with rubbish or the database would answer 500.

## DANGER

If these tests are weakened, a wrong count, a leak between shops or an open public door can reach owners unnoticed.

## WHAT IT SOLVES

Real life: if a junk kind got through, the table would fill with rubbish or the database would answer 500.

## SYSTEM DESIGN PRINCIPLE

Test through the public door the way a shopper uses it; two shops to prove isolation.

## SYSTEM DESIGN

Layer: test. Flow: jest -> [this file] -> the real API and database (row level security on). Must never: touch real shops.

## RULES

Every test has a REAL LIFE comment; shops are created fresh per run.

## WHY IT IS USED

Runs in the API suite before every commit.

## PRACTICAL EXAMPLE

cd apps/api ; node --experimental-vm-modules node_modules/jest-cli/bin/jest.js tests/shopEventParams.test.js

## DECISIONS

Real database instead of mocks, because row level security is the point.

## WHERE USED

API test suite.

## TRADEOFFS

Gain: real proof. Cost: slower than pure tests.

## HOW TO USE

cd apps/api ; node --experimental-vm-modules node_modules/jest-cli/bin/jest.js tests/shopEventParams.test.js

THIS WHEN A TEST FAILS
  Read the test name as a sentence, find its REAL LIFE comment to see who is hurt, then fix the code (not the test) unless the rule really changed.

## REUSE IN FUTURE PROJECTS

1. A salon booking app: copy the structure to test tap and booking counts. 2. A farm marketplace: same for Contact farmer taps and orders. Change the kinds and the slugs.

## WHEN SOMETHING GOES WRONG

A failing test names the rule: read parseEventBody for that rule.

## EXPLAINED PIECE BY PIECE

Helpers first, then one test per rule.

## LINE BY LINE

Each block below is the real code. The plain-words explanation is the comment that sits above it in the file.

```js
import { EVENT_KINDS, parseEventBody } from '../src/services/shopEventParams.js';
```

Plain words: this block is explained by the comments written inside it (see the code above).

```js
const PRODUCT = '3f2c1a9e-0b7d-4c1e-9a55-1d2e3f4a5b6c';
```

Plain words: this block is explained by the comments written inside it (see the code above).

```js
describe('parseEventBody', () => {
  // REAL LIFE: the four moments the shop window reports must all be accepted.
  test('1. the four known kinds are accepted', () => {
    expect(EVENT_KINDS).toEqual(['visit', 'whatsapp_tap', 'call_tap', 'product_view']);
    for (const kind of EVENT_KINDS) expect(parseEventBody({ kind }).ok).toBe(true);
  });

  // REAL LIFE: a stranger sends nonsense to the public door; it must be a kind 400, not a database error.
  test('2. unknown kinds and non-objects are refused', () => {
    for (const body of [null, undefined, 'visit', 5, [], {}, { kind: 'hack' }, { kind: 5 }, { kind: 'VISIT' }]) {
      expect(parseEventBody(body).ok).toBe(false);
    }
  });

  // REAL LIFE: a tap on a product carries the product so the owner learns which one people ask about.
  test('3. a product id is kept for taps and views and lower-cased', () => {
    expect(parseEventBody({ kind: 'whatsapp_tap', productId: PRODUCT.toUpperCase() })).toEqual({ ok: true, value: { kind: 'whatsapp_tap', productId: PRODUCT } });
    expect(parseEventBody({ kind: 'product_view', productId: PRODUCT }).value.productId).toBe(PRODUCT);
  });

  // REAL LIFE: a tap on the shop's Contact tab has no product; that is fine.
  test('4. a missing product is fine', () => {
    expect(parseEventBody({ kind: 'call_tap' }).value.productId).toBeNull();
    expect(parseEventBody({ kind: 'call_tap', productId: '' }).value.productId).toBeNull();
  });

  // REAL LIFE: a visit is about the whole shop, so a product on it is ignored.
  test('5. a visit drops any product', () => {
    expect(parseEventBody({ kind: 'visit', productId: PRODUCT }).value.productId).toBeNull();
  });

  // REAL LIFE: text that is not an id must never reach the database.
  test('6. a bad product id is refused', () => {
    for (const productId of ['abc', 123, {}, "1' OR '1'='1", PRODUCT + 'x']) {
      expect(parseEventBody({ kind: 'whatsapp_tap', productId }).ok).toBe(false);
    }
  });

  // REAL LIFE: nothing personal can ride along: only kind and productId come out.
  test('7. extra fields are ignored', () => {
    const r = parseEventBody({ kind: 'visit', phone: '0712345678', name: 'Wanjiru' });
    expect(Object.keys(r.value).sort()).toEqual(['kind', 'productId']);
  });
});
```

Plain words: this block is explained by the comments written inside it (see the code above).

## WHEN SOMETHING GOES WRONG / WHEN A TEST FAILS

A failing test names the rule: read parseEventBody for that rule.

## If you only read this part

- **Why This File Exists:**   Pins what the public tracking door accepts.
- **What It Solves:**   Real life: if a junk kind got through, the table would fill with rubbish or the database would answer 500.
- **How To Use:**   cd apps/api ; node --experimental-vm-modules node_modules/jest-cli/bin/jest.js tests/shopEventParams.test.js THIS WHEN A TEST FAILS   Read the test name as a sentence, find its REAL LIFE comment to see who is hurt, then fix the code (not the test) unless the rule really changed.
