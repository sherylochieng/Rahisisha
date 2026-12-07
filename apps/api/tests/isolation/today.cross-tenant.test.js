// =============================================================================
// FILE: apps/api/tests/isolation/today.cross-tenant.test.js   (Week 31 Day 1, the "Needs you today" page, API part)
// =============================================================================
//
// RELATED FILES
//   - apps/api/docs/tests/isolation/today.cross-tenant.test.md ... this file's guide
//   - apps/api/src/services/today.service.js ...................... the reads that must stay inside one shop
//   - apps/api/tests/isolation/profit.cross-tenant.test.js ......... the sibling test this one is modelled on
//   - apps/api/tests/helpers/orderKit.js, categoryKit.js ........... the shop builders
//
// WHY THIS FILE EXISTS   The Today page lists customer names, messages, products and sales. If one shop ever saw another
//   shop's rows, that would be a privacy breach. Runs in the pre-push hook with the other isolation tests.
// WHY IMPORTANT          Multi-tenant privacy is the product's core promise.
// DANGER                 If this fails, STOP and do not push: a shop can see another shop's customers.
// HOW TO USE             cd apps/api && node --experimental-vm-modules node_modules/jest-cli/bin/jest.js tests/isolation/today.cross-tenant.test.js --runInBand
// WHEN SOMETHING GOES WRONG   See the guide: check the route still has withTenant in app.js and the service still uses req.db.
// =============================================================================

import request from 'supertest';
import dotenv from 'dotenv';
import app from '../../src/app.js';
import { signupTestShop } from '../helpers/categoryKit.js';
import { makeOrder, asShop } from '../helpers/orderKit.js';

dotenv.config();

let shopA;
let shopB;

beforeAll(async () => {
  shopA = await signupTestShop('IsoTodayA');
  shopB = await signupTestShop('IsoTodayB');
  const t = shopA.tenantId;

  // Shop A has one of each kind, all with easy-to-spot secret words.
  await makeOrder(t, { status: 'paid', name: 'Secret Sally', items: [{ name: 'Secret dress', price: 100000, qty: 1 }] });
  const cust = await asShop(t, `INSERT INTO customers (tenant_id, phone, name, channel) VALUES ($1, '254711111111', 'Secret Sam', 'whatsapp') RETURNING id`, [t]);
  const conv = await asShop(t, `INSERT INTO conversations (tenant_id, customer_id, status) VALUES ($1, $2, 'open') RETURNING id`, [t, cust.rows[0].id]);
  await asShop(t, `INSERT INTO messages (tenant_id, conversation_id, direction, body, sender) VALUES ($1, $2, 'inbound', 'Secret message', 'customer')`, [t, conv.rows[0].id]);
  const p = await asShop(t, `INSERT INTO products (tenant_id, name, price_cents, status) VALUES ($1, 'Secret product', 100000, 'active') RETURNING id`, [t]);
  await asShop(t, `INSERT INTO product_variants (tenant_id, product_id, stock) VALUES ($1, $2, 1)`, [t, p.rows[0].id]);
}, 60000);

describe('the Today page is private to each shop', () => {
  // REAL LIFE: shop B opens its Today page and must see nothing of shop A.
  test('1. shop B sees none of shop A\'s orders, chats, products or sales', async () => {
    const res = await request(app).get('/v1/today').set('Cookie', shopB.cookie);
    expect(res.status).toBe(200);
    expect(res.body.data.counts).toEqual({ all: 0, pack: 0, reply: 0, low: 0, cost: 0 });
    expect(res.body.data.items).toEqual([]);
    const text = JSON.stringify(res.body);
    for (const secret of ['Secret Sally', 'Secret Sam', 'Secret message', 'Secret product', 'Secret dress']) {
      expect(text).not.toContain(secret);
    }
  });

  // REAL LIFE: shop A still sees its own rows, so test 1 is not passing just because the endpoint is empty.
  test('2. shop A still sees its own four kinds', async () => {
    const res = await request(app).get('/v1/today').set('Cookie', shopA.cookie);
    expect(res.body.data.counts).toEqual({ all: 4, pack: 1, reply: 1, low: 1, cost: 1 });
    const text = JSON.stringify(res.body);
    for (const own of ['Secret Sally', 'Secret Sam', 'Secret message', 'Secret product', 'Secret dress']) {
      expect(text).toContain(own);
    }
  });

  // (Week 31 Day 1) REAL LIFE: shop B types shop A's secret words into the search and must still get nothing.
  test('3. shop B searching for shop A\'s words finds nothing, on every tile', async () => {
    for (const filter of ['all', 'pack', 'reply', 'low', 'cost']) {
      const res = await request(app).get(`/v1/today?filter=${filter}&q=Secret`).set('Cookie', shopB.cookie);
      expect(res.status).toBe(200);
      expect(res.body.data.items).toEqual([]);
      expect(JSON.stringify(res.body)).not.toContain('Secret');
    }
  });

  // (Week 31 Day 1) REAL LIFE: the category menu and the pages are built from shop A's data only.
  test('4. shop B gets no categories, and page 2 of an empty list is just an empty page 1', async () => {
    const res = await request(app).get('/v1/today?filter=low&page=2').set('Cookie', shopB.cookie);
    expect(res.body.data.categories).toEqual([]);
    expect(res.body.data.list).toEqual({ filter: 'low', total: 0, page: 1, pages: 1, pageSize: 20 });
  });
});
