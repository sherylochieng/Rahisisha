/**
 * FILE: apps/api/tests/customers.shape.test.js   (Week 31 Day 2, Customers page)
 *
 * RELATED FILES:
 *  - apps/api/docs/tests/customers.shape.test.md : the guide for this file.
 *  - apps/api/src/services/customers.service.js : shapeCustomers and shapeCustomer, the code under test.
 *
 * WHY THIS FILE EXISTS: proves with no database that rows become the plain objects the page expects.
 * HOW TO USE: node --experimental-vm-modules node_modules/jest-cli/bin/jest.js tests/customers.shape.test.js --runInBand
 * WHEN A TEST FAILS: read the test name as a sentence, its REAL LIFE line, then the shape function.
 */
import { shapeCustomers, shapeCustomer, withLastOrders } from '../src/services/customers.service.js';

// WHAT THIS IS: a database-like row. The database sends big numbers as text.
const row = (o = {}) => ({
  id: 'c1', name: 'Wanjiru Kamau', phone: '254712345678', channel: 'whatsapp', orders: 9, spent: '3840000',
  first_order: '2026-03-01T08:00:00Z', last_order: '2026-12-05T08:00:00Z', is_new: false, is_repeat: true, is_quiet: false, ...o,
});

// REAL LIFE: money and counts must be real numbers, or the page shows text and sorts wrongly.
test('1. numbers become numbers and dates become ISO text', () => {
  const [c] = shapeCustomers([row()]);
  expect(c).toEqual({
    id: 'c1', name: 'Wanjiru Kamau', phone: '254712345678', channel: 'whatsapp', orders: 9, spentCents: 3840000,
    firstOrderAt: '2026-03-01T08:00:00.000Z', lastOrderAt: '2026-12-05T08:00:00.000Z', isNew: false, isRepeat: true, isQuiet: false,
  });
});

// REAL LIFE: a customer with no name yet must still show (by phone), not crash.
test('2. a missing name stays null', () => {
  expect(shapeCustomers([row({ name: null })])[0].name).toBeNull();
  expect(shapeCustomers([row({ name: '' })])[0].name).toBeNull();
});

// REAL LIFE: an empty shop and odd rows must not crash the page.
test('3. empty and odd input', () => {
  expect(shapeCustomers([])).toEqual([]);
  expect(shapeCustomers(undefined)).toEqual([]);
  const odd = shapeCustomers([row({ orders: null, spent: null, first_order: null, last_order: null, is_new: null })])[0];
  expect(odd.orders).toBe(0);
  expect(odd.spentCents).toBe(0);
  expect(odd.lastOrderAt).toBeNull();
  expect(odd.isNew).toBe(false);
});

// REAL LIFE: the customer page shows who they are, their numbers, and their newest orders.
test('4. one customer with stats and orders', () => {
  const r = shapeCustomer(
    { id: 'c1', name: 'Wanjiru', phone: '254712345678', channel: 'web', created_at: '2026-03-01T08:00:00Z' },
    { orders: 2, spent: '650000', first_order: '2026-03-01T08:00:00Z', last_order: '2026-12-05T08:00:00Z', is_new: false, is_repeat: true, is_quiet: false },
    [{ id: 'o1', status: 'paid', total_cents: 200000, created_at: '2026-12-05T08:00:00Z', items: 'Floral dress (M)' }],
  );
  expect(r.customer).toEqual({ id: 'c1', name: 'Wanjiru', phone: '254712345678', channel: 'web', since: '2026-03-01T08:00:00.000Z' });
  expect(r.stats).toMatchObject({ orders: 2, spentCents: 650000, isRepeat: true });
  expect(r.orders).toEqual([{ id: 'o1', status: 'paid', totalCents: 200000, createdAt: '2026-12-05T08:00:00.000Z', items: 'Floral dress (M)' }]);
});

// REAL LIFE: someone who chatted but never paid has a page with zeros, not an error.
test('5. a customer who never paid has zero stats', () => {
  const r = shapeCustomer({ id: 'c2', name: null, phone: '254700000000', channel: 'ussd', created_at: '2026-12-01T00:00:00Z' }, undefined, undefined);
  expect(r.stats).toEqual({ orders: 0, spentCents: 0, firstOrderAt: null, lastOrderAt: null, isNew: false, isRepeat: false, isQuiet: false });
  expect(r.orders).toEqual([]);
});

// REAL LIFE: (WhatsApp message) the list button needs each customer's last order; a customer without one must still show.
test('6. each customer gets their last order, or null', () => {
  const items = shapeCustomers([row({ id: 'c1' }), row({ id: 'c2', name: 'Mercy' })]);
  const out = withLastOrders(items, [{ customer_id: 'c1', id: 'o9', created_at: '2026-12-05T08:00:00Z', items: 'Floral dress (M)' }]);
  expect(out[0].lastOrder).toEqual({ id: 'o9', createdAt: '2026-12-05T08:00:00.000Z', items: 'Floral dress (M)' });
  expect(out[1].lastOrder).toBeNull();
  expect(out[0].name).toBe('Wanjiru Kamau');
  expect(withLastOrders(undefined, undefined)).toEqual([]);
  expect(withLastOrders(items, [])[0].lastOrder).toBeNull();
});
