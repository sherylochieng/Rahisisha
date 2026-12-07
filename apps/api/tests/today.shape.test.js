// =============================================================================
// FILE: apps/api/tests/today.shape.test.js   (Week 31 Day 1, the "Needs you today" page, API part)
// =============================================================================
//
// RELATED FILES
//   - apps/api/docs/tests/today.shape.test.md ... this file's guide
//   - apps/api/src/services/today.service.js .... shapeToday, the pure function tested here
//   - apps/api/tests/today.happy-path.test.js ... the same feature against a real database
//
// WHY THIS FILE EXISTS   shapeToday is pure (no database), so every rule about counts, order, caps and
//   privacy can be tested instantly with made-up rows.
// WHY IMPORTANT          A wrong count or a leaked phone number is seen by every owner on every visit.
// DANGER                 These rows are made up. The real SQL is checked in today.happy-path.test.js.
// HOW TO USE             cd apps/api && node --experimental-vm-modules node_modules/jest-cli/bin/jest.js tests/today.shape.test.js
// WHEN SOMETHING GOES WRONG   See the guide: read the test name as a sentence, find who is hurt, fix the service.
// =============================================================================

import { shapeToday, LIMIT_PER_KIND, MESSAGE_PREVIEW_CHARS, KINDS } from '../src/services/today.service.js';

// WHAT THIS IS: one fake database row per kind, shaped like the real SQL result (numbers may arrive as text).
const packRow = (over = {}) => ({ id: 'o1', customer_name: 'Mary', total_cents: '320000', item_count: 2, created_at: '2026-12-06T08:00:00Z', total: '1', ...over });
const replyRow = (over = {}) => ({ id: 'c1', customer_name: 'Brian', body: 'Is the red dress still there?', at: '2026-12-07T06:00:00Z', total: 1, ...over });
const lowRow = (over = {}) => ({ id: 'p1', name: 'Floral dress', stock: '2', total: 1, ...over });
const costRow = (over = {}) => ({ name: 'Linen set', units: '4', total: 1, ...over });

describe('shapeToday', () => {
  // REAL LIFE: a brand new shop opens the page; it must say "nothing needs you", not crash.
  test('1. empty input gives zero counts and no items', () => {
    expect(shapeToday()).toEqual({ counts: { all: 0, pack: 0, reply: 0, low: 0, cost: 0 }, items: [] });
    expect(shapeToday({ counts: {}, pack: [], reply: [], low: [], cost: [] }).counts.all).toBe(0);
  });

  // REAL LIFE: the owner sees "9" on the All tile; it must equal the four kinds added up.
  // (Week 31 Day 1) The exact counts now come in as raw.counts (separate count queries), not from the rows.
  test('2. counts.all is the sum of the four kinds, and counts are numbers even when the database sends text', () => {
    const out = shapeToday({ counts: { pack: '3', reply: 2, low: '3', cost: 1 }, pack: [packRow()] });
    expect(out.counts).toEqual({ all: 9, pack: 3, reply: 2, low: 3, cost: 1 });
  });

  // REAL LIFE: 50 paid orders, one page of rows sent: the tile must still say 50 (the true number).
  test('3. the count is the exact total even when fewer rows are sent', () => {
    const out = shapeToday({ counts: { pack: 50 }, pack: [packRow()] });
    expect(out.items).toHaveLength(1);
    expect(out.counts.pack).toBe(50);
  });

  // REAL LIFE: the page shows packing jobs first, then replies, then stock, then costs.
  test('4. items come in the page order: pack, reply, low, cost', () => {
    const out = shapeToday({ counts: { pack: 1, reply: 1, low: 1, cost: 1 }, cost: [costRow()], low: [lowRow()], reply: [replyRow()], pack: [packRow()] });
    expect(out.items.map((i) => i.kind)).toEqual(['pack', 'reply', 'low', 'cost']);
    expect(KINDS).toEqual(['pack', 'reply', 'low', 'cost']);
  });

  // REAL LIFE: "Mary, 2 items, KES 3,200" needs the numbers as numbers to add up and format.
  test('5. a pack row keeps its id, name, money in cents and item count', () => {
    expect(shapeToday({ pack: [packRow()] }).items[0]).toEqual({
      kind: 'pack', id: 'o1', customerName: 'Mary', totalCents: 320000, itemCount: 2, createdAt: '2026-12-06T08:00:00Z',
    });
  });

  // REAL LIFE: a customer with no saved name must not show "undefined".
  test('6. a missing customer name becomes null', () => {
    expect(shapeToday({ pack: [packRow({ customer_name: undefined })] }).items[0].customerName).toBeNull();
    expect(shapeToday({ reply: [replyRow({ customer_name: null })] }).items[0].customerName).toBeNull();
  });

  // REAL LIFE: a customer pastes a very long message; the answer must stay small.
  test('7. a long message is cut to the preview length', () => {
    const long = 'x'.repeat(MESSAGE_PREVIEW_CHARS + 50);
    expect(shapeToday({ reply: [replyRow({ body: long })] }).items[0].lastMessage).toHaveLength(MESSAGE_PREVIEW_CHARS);
  });

  // REAL LIFE: customer phone numbers are private; the answer must not carry them even if a row did.
  test('8. phone numbers are never copied into the answer', () => {
    const out = shapeToday({ pack: [packRow({ phone: '254712345678' })], reply: [replyRow({ phone: '254712345678' })] });
    expect(JSON.stringify(out)).not.toContain('254712345678');
  });

  // REAL LIFE: 0 left must read "sold out" and 2 left "running low".
  test('9. a product with nothing left is out, otherwise low', () => {
    const items = shapeToday({ low: [lowRow({ stock: 0, name: 'A' }), lowRow({ id: 'p2', stock: 2, name: 'B' })] }).items;
    expect(items.map((i) => i.state)).toEqual(['out', 'low']);
  });

  // REAL LIFE: sales are saved by name only, so the cost row has no product id and carries the units sold.
  test('10. a cost row has no id and the units as a number', () => {
    expect(shapeToday({ cost: [costRow()] }).items[0]).toEqual({ kind: 'cost', id: null, name: 'Linen set', units: 4 });
  });

  // REAL LIFE: the cap is a promise to the phone (small answers); changing it is a decision, not an accident.
  test('11. the cap is 20 rows per kind', () => {
    expect(LIMIT_PER_KIND).toBe(20);
  });
});
