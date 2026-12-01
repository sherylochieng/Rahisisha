**FILE: apps/api/tests/deliveryRules.test.js**

## RELATED FILES

- [apps/api/tests/deliveryRules.test.js](../../tests/deliveryRules.test.js) the file itself
- apps/api/docs/tests/deliveryRules.test.md its guide
- [apps/api/src/utils/deliveryRules.js](../../src/utils/deliveryRules.js) the file under test
- [apps/api/src/controllers/orderDelivery.controller.js](../../src/controllers/orderDelivery.controller.js) uses the fee rule
- [apps/api/src/controllers/orderTracking.controller.js](../../src/controllers/orderTracking.controller.js) uses the phone and id rules

## WHY THIS FILE EXISTS

proves the delivery rules (fee, delivery number, list of order ids) with no database and no server, in a few milliseconds.

## WHY IMPORTANT

the rules decide what money amount and what phone number reach the database. A mistake here is the cheapest to catch and the most expensive to miss.

## DANGER

treat a failure as important. A rule that lets a negative fee or a bad number through writes it into a real order.

## WHAT IT SOLVES

catches a fee in shillings instead of cents, a number that is not Kenyan, a list of ids that is too long, and ids that are not UUIDs.

## SYSTEM DESIGN PRINCIPLE

test the pure core on its own (functional core), then test the doors separately.

## HOW TO USE (worked example)

```js
npm test -- tests/deliveryRules.test.js
```

## LINE BY LINE

```js
import {
  parseDeliveryFee,
  cleanDeliveryPhone,
  parseOrderIds,
  isUuid,
  MAX_DELIVERY_FEE_CENTS,
  MAX_LOOKUP_IDS,
  OPEN_FOR_DELIVERY,
} from '../src/utils/deliveryRules.js';
```
Plain code: the lines above do the work described by the nearest comment; see the header sections of this guide for the reasons.

```js
const ID_A = '3f6c9b2e-1d4a-4c7b-9e2f-5a8d1c0b7e11';
const ID_B = '9a1e7d34-6b52-4f08-a3c9-2e5d8f7b1c22';
```
WHAT THIS IS: a real-looking UUID used as a sample order id.

```js
describe('parseDeliveryFee', () => {
  test('1. accepts a whole number of cents', () => {
    expect(parseDeliveryFee(20000)).toEqual({ ok: true, value: 20000 });
  });
```
REAL LIFE: the owner types 200 shillings; the web sends 20000 cents. If this refused it, no fee could ever be saved.

```js
  test('2. accepts zero (free delivery)', () => {
    expect(parseDeliveryFee(0)).toEqual({ ok: true, value: 0 });
  });
```
REAL LIFE: a free delivery is a real answer, not a missing one.

```js
  test('3. accepts null, which clears the fee', () => {
    expect(parseDeliveryFee(null)).toEqual({ ok: true, value: null });
  });
```
REAL LIFE: the owner made a mistake and wants the fee removed.

```js
  test('4. refuses a negative fee', () => {
    expect(parseDeliveryFee(-1).ok).toBe(false);
  });
```
REAL LIFE: a fee of minus 200 would pay the shopper. It must never be stored.

```js
  test('5. refuses a fee above the limit and accepts the limit itself', () => {
    expect(parseDeliveryFee(MAX_DELIVERY_FEE_CENTS + 1).ok).toBe(false);
    expect(parseDeliveryFee(MAX_DELIVERY_FEE_CENTS).ok).toBe(true);
  });
```
REAL LIFE: an extra zero typed by accident (KES 2,000,000 delivery) must be stopped.

```js
  test('6. refuses text, decimals, NaN and a missing value', () => {
    for (const bad of ['200', 20.5, Number.NaN, undefined, {}, []]) {
      expect(parseDeliveryFee(bad).ok).toBe(false);
    }
  });
});
```
REAL LIFE: "200" typed as text, 20.5 and "abc" are not whole cents. A missing value (undefined) is not null either.

```js
describe('cleanDeliveryPhone', () => {
  test('7. turns 07, 7, +254 and spaced styles into 2547XXXXXXXX', () => {
    expect(cleanDeliveryPhone('0712 345 678')).toEqual({ ok: true, value: '254712345678' });
    expect(cleanDeliveryPhone('712345678').value).toBe('254712345678');
    expect(cleanDeliveryPhone('+254 712-345678').value).toBe('254712345678');
  });
```
REAL LIFE: shoppers type their number in many ways; the shop and the rider need one shape.

```js
  test('8. empty, spaces or null clear the number', () => {
    for (const empty of ['', '   ', null, undefined]) {
      expect(cleanDeliveryPhone(empty)).toEqual({ ok: true, value: null });
    }
  });
```
REAL LIFE: the shopper changes their mind and removes the number.

```js
  test('9. refuses a number that is not a Kenyan mobile and does not echo it', () => {
    const r = cleanDeliveryPhone('0612345678');
    expect(r.ok).toBe(false);
    expect(r.message).not.toContain('0612345678');
    expect(cleanDeliveryPhone('hello').ok).toBe(false);
  });
```
REAL LIFE: a landline or a typo would send the owner calling a wrong person. The message must not echo the number.

```js
  test('10. refuses a value that is not text', () => {
    expect(cleanDeliveryPhone(712345678).ok).toBe(false);
    expect(cleanDeliveryPhone({}).ok).toBe(false);
  });
});
```
REAL LIFE: a request that sends a number instead of text must be refused, not crash the server.

```js
describe('parseOrderIds', () => {
  test('11. keeps real ids once each and in lowercase', () => {
    const r = parseOrderIds([ID_A, ID_A.toUpperCase(), ID_B]);
    expect(r).toEqual({ ok: true, ids: [ID_A, ID_B] });
  });
```
REAL LIFE: the Orders page sends the ids it remembers; duplicates must not make duplicate rows.

```js
  test('12. drops anything that is not a UUID', () => {
    expect(parseOrderIds(['hello', 5, null, ID_A])).toEqual({ ok: true, ids: [ID_A] });
  });
```
REAL LIFE: junk in the list must never reach the database (a bad uuid would make Postgres throw).

```js
  test('13. refuses more than the limit and accepts exactly the limit', () => {
    const many = Array.from({ length: MAX_LOOKUP_IDS + 1 }, (_, i) =>
      `00000000-0000-4000-8000-${String(i).padStart(12, '0')}`);
    expect(parseOrderIds(many).ok).toBe(false);
    expect(parseOrderIds(many.slice(0, MAX_LOOKUP_IDS)).ok).toBe(true);
  });
```
REAL LIFE: nobody should ask for a thousand orders in one call.

```js
  test('14. refuses a value that is not a list', () => {
    expect(parseOrderIds('abc').ok).toBe(false);
    expect(parseOrderIds(undefined).ok).toBe(false);
    expect(parseOrderIds({}).ok).toBe(false);
  });
});
```
REAL LIFE: a request with the wrong shape (an object, text) is refused with a clear message.

```js
describe('isUuid and OPEN_FOR_DELIVERY', () => {
  test('15. isUuid says yes only to UUID-shaped text', () => {
    expect(isUuid(ID_A)).toBe(true);
    expect(isUuid('not-a-uuid')).toBe(false);
    expect(isUuid(null)).toBe(false);
  });
```
REAL LIFE: the order id in the web address is checked before the database is asked.

```js
  test('16. only paid, packed and sent orders are open for delivery details', () => {
    expect(OPEN_FOR_DELIVERY).toEqual(['paid', 'packed', 'sent']);
  });
});
```
REAL LIFE: you do not quote a fee on an unpaid order or one that already arrived.

## IF YOU ONLY READ THIS PART

the rules decide what money amount and what phone number reach the database. A mistake here is the cheapest to catch and the most expensive to miss.

Use it like this: `npm test -- tests/deliveryRules.test.js`
