// =============================================================================
// FILE: apps/api/tests/checkout.cost.test.js   (Week 30 Day 7, Batch C2: cost price per size)
// =============================================================================
//
// RELATED FILES
//   apps/api/docs/tests/checkout.cost.test.md   its guide (read it first)
//   apps/api/src/controllers/checkout.controller.js   writes order_items.cost_cents
//   apps/api/src/utils/orderLines.js   costForLine copies the size cost onto the line
//   apps/api/src/services/variants.service.js   where the owner sets the cost
//   sql/migrations/043_cost_price.sql   adds the columns
//   apps/api/tests/checkout.stock.test.js   the older checkout tests (same shape)
//
// WHY THIS FILE EXISTS: Proves that when a buyer orders, each order line remembers what that size cost the shop AT THAT MOMENT, and that changing the cost later does not rewrite old orders.
//
// WHY IMPORTANT: This snapshot is what makes profit reports honest. Without it, a cost change next month would change last month's profit.
//
// DANGER: If the snapshot were read live instead of copied, every old profit figure would move whenever a cost is edited. If it were not saved, profit could only be guessed.
//
// WHAT IT SOLVES: Real life: a dress cost KES 700 in May and KES 800 in June. May's orders must still say 700.
//
// SYSTEM DESIGN: API test layer (Jest + supertest) against the real Postgres. Flow: buyer HTTP -> checkout controller -> resolveOrderLines -> INSERT order_items(cost_cents). The test reads order_items back through a connection with this shop's id set (the database only shows a shop its own rows).
//
// SYSTEM DESIGN PRINCIPLE: Snapshot at the moment of the event; test the stored row, not just the HTTP answer.
//
// RULES: A line copies the cost of its own size; no cost set means NULL (never 0); a later cost change affects only later orders.
//
// WHY IT IS USED: Runs with npm test and in CI.
//
// PRACTICAL EXAMPLE: cd apps/api && node --experimental-vm-modules node_modules/jest-cli/bin/jest.js --runInBand tests/checkout.cost.test.js
//
// DECISIONS: Why read order_items directly: the buyer answer does not (and must not) include the cost.
//
// WHERE USED: npm test -- checkout.cost
//
// TRADEOFFS: Gain: proves the stored fact. Cost: reads the table directly with the shop id set.
//
// HOW TO USE: Postgres running with the schema from sql/SCHEMA.sql; run the command above; 4 tests pass.
//
// REUSE IN FUTURE PROJECTS: 1) Salon app: snapshot the cost of the products used when a booking is made. 2) School shop: snapshot the uniform cost at sale. Copy the file and the helper; change the route and table.
//
// WHEN SOMETHING GOES WRONG: Symptom: cost_cents is null although you set a cost. Cause: the checkout SELECT of sizes does not include cost_cents, or the INSERT does not write it. Where: checkout.controller.js. Symptom: an old order shows the new cost: something reads product_variants.cost_cents when displaying, instead of order_items.cost_cents.
//
// EXPLAINED PIECE BY PIECE: Setup creates a shop with a plain product and a sized product. A buy helper places an order. A reader gets the stored cost of an order. Four tests follow.
// =============================================================================

import request from 'supertest';
import dotenv from 'dotenv';

import app from '../src/app.js';
import { pool } from '../src/db/pool.js';
import { signupTestShop, readShopSlug } from './helpers/categoryKit.js';

dotenv.config();

let counter = 0;
// WHAT THIS IS: a fresh phone number for every order, so the buyer-rate rules never get in the way.
const newPhone = () => `07${String(Date.now() + (counter += 1)).slice(-8)}`;

let cookie;
let slug;
let tenantId;

beforeAll(async () => {
  const shop = await signupTestShop('CostBuy');
  cookie = shop.cookie;
  tenantId = shop.tenantId;
  slug = await readShopSlug(shop.tenantId);
});

afterAll(async () => {
  await pool.end();
});

// WHAT THIS IS: makes an active product with the given sizes. sizes = [{ label, stock, costCents? }]; one entry without a label = a plain product.
async function makeProduct(name, sizes) {
  const created = await request(app).post('/v1/products').set('Cookie', cookie)
    .send({ name, priceCents: 250000, status: 'active' });
  expect(created.status).toBe(201);
  const id = created.body.data.id;
  const named = sizes[0].label !== undefined;
  const put = await request(app).put(`/v1/products/${id}/variants`).set('Cookie', cookie).send({
    ...(named ? { option1Name: 'Size' } : {}),
    variants: sizes.map((s) => ({ option1Value: s.label ?? null, option2Value: null, stock: s.stock, costCents: s.costCents })),
  });
  expect(put.status).toBe(200);
  return { id, variants: put.body.data.variants };
}

// WHAT THIS IS: the buyer places an order of the given lines and we return its id.
async function buy(items) {
  const res = await request(app).post(`/v1/storefront/${slug}/checkout`)
    .send({ name: 'Amina', phone: newPhone(), items });
  expect(res.status).toBe(201);
  return res.body.data.orderId;
}

// WHAT THIS IS: what the order lines really stored. The buyer answer never shows costs, so we read the table itself, as THIS shop
// (the database only shows a shop its own rows, so the shop id must be set first, exactly like a real request does).
const storedCosts = async (orderId) => {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    await client.query("SELECT set_config('app.current_tenant', $1, true)", [tenantId]);
    const { rows } = await client.query(
      'SELECT variant_label, unit_price_cents, cost_cents FROM order_items WHERE order_id = $1 ORDER BY variant_label',
      [orderId]
    );
    await client.query('COMMIT');
    return rows;
  } finally {
    client.release();
  }
};

describe('the cost is copied onto each order line (Batch C2)', () => {
  // REAL LIFE: the dress costs the shop KES 1,800; the sale line must remember that.
  test('1. a plain product line stores the cost of its one stock row', async () => {
    const p = await makeProduct('Cost plain dress', [{ stock: 10, costCents: 180000 }]);
    const orderId = await buy([{ productId: p.id, quantity: 2 }]);
    const rows = await storedCosts(orderId);
    expect(rows).toHaveLength(1);
    expect(rows[0].cost_cents).toBe(180000);
    expect(rows[0].unit_price_cents).toBe(250000);
  });

  // REAL LIFE: the owner never typed a cost. The line must say "not set" (null), never a made-up 0 that would show fake 100% profit.
  test('2. no cost set means null on the line, not zero', async () => {
    const p = await makeProduct('Cost unset dress', [{ stock: 10 }]);
    const orderId = await buy([{ productId: p.id, quantity: 1 }]);
    expect((await storedCosts(orderId))[0].cost_cents).toBeNull();
  });

  // REAL LIFE: S costs 600 and M costs 900. One basket with both: each line carries its OWN size cost.
  test('3. each size line takes the cost of its own size', async () => {
    const p = await makeProduct('Cost sized dress', [
      { label: 'S', stock: 5, costCents: 60000 },
      { label: 'M', stock: 5, costCents: 90000 },
    ]);
    const [s, mm] = p.variants;
    const orderId = await buy([
      { productId: p.id, variantId: s.id, quantity: 1 },
      { productId: p.id, variantId: mm.id, quantity: 1 },
    ]);
    const rows = await storedCosts(orderId);
    expect(rows.map((r) => [r.variant_label, r.cost_cents])).toEqual([['M', 90000], ['S', 60000]]);
  });

  // REAL LIFE: May's order must still say 700 after the cost changes to 800 in June. This is the whole point of the snapshot.
  test('4. changing the cost later does not change old orders, only new ones', async () => {
    const p = await makeProduct('Cost changing dress', [{ stock: 10, costCents: 70000 }]);
    const first = await buy([{ productId: p.id, quantity: 1 }]);

    const cur = (await request(app).get(`/v1/products/${p.id}/variants`).set('Cookie', cookie)).body.data.variants[0];
    const change = await request(app).put(`/v1/products/${p.id}/variants`).set('Cookie', cookie).send({
      variants: [{ id: cur.id, updatedAt: cur.updated_at, option1Value: null, option2Value: null, stock: cur.stock, costCents: 80000 }],
    });
    expect(change.status).toBe(200);

    const second = await buy([{ productId: p.id, quantity: 1 }]);
    expect((await storedCosts(first))[0].cost_cents).toBe(70000);
    expect((await storedCosts(second))[0].cost_cents).toBe(80000);
  });
});
