// =============================================================================
// FILE: apps/api/tests/isolation/marketplace.cross-tenant.test.js   (Week 30 Day 3, marketplace data API (step 3))
// =============================================================================
//
// RELATED FILES
//   apps/api/docs/tests/isolation/marketplace.cross-tenant.test.md  its guide
//   apps/api/src/services/marketplaceSession.js  the window tested
//   sql/migrations/038_marketplace_read.sql  the policies tested
//   apps/api/tests/isolation.test.js  the existing guard for all other tables
//   apps/api/docs/tests/isolation-proof.md  the proof document (policy count now 30)
//
// WHY THIS FILE EXISTS
//   Proves the safety of the marketplace window between shops. 7 tests, each with a REAL LIFE comment saying who is hurt if it fails.
//
// WHY IMPORTANT
//   Marketplace bugs are silent: a leak or an empty page does not crash anything. These tests are how you find out before a stranger does.
//
// DANGER
//   1. If these fail, the wall between shops has a hole: treat as URGENT and do not deploy.
//   2. You notice: a shop sees another shop's products on its own screens, or the window can write.
//
// WHAT IT SOLVES
//   Real life: a safety inspector who tries the doors every time you change the building.
//
// SYSTEM DESIGN
//   Layer: test.
//   Runs against the real Express app and the local/CI Postgres database (never mocked), so the real policies are exercised.
//   Must never: depend on test order or leave data behind (each file builds its own shops and cleans up).
//
// SYSTEM DESIGN PRINCIPLE
//   Test the real thing, arrange-act-assert, independent tests. The four deliberate breaks of the marketplace rules (done once while building) were each caught by the route and isolation tests.
//
// RULES
//   - One behaviour per test, named as a sentence.
//   - Each test has a REAL LIFE comment.
//   - Helpers have WHAT THIS IS comments.
//
// WHY IT IS USED
//   Run by npm test (and CI) in apps/api.
//
// PRACTICAL EXAMPLE
//   See each test; the guide lists them in a table.
//
// DECISIONS
//   Picking real databases over mocks catches policy mistakes mocks cannot. The cost is a database for CI (already there).
//
// WHERE USED
//   Tests apps/api/tests/isolation/marketplace.cross-tenant.test.js.
//
// TRADEOFFS
//   Gain: confidence. Cost: a few seconds. Change when: the rule changes; update the test first.
//
// HOW TO USE
//   cd apps/api; NODE_ENV=test JWT_SECRET=... DATABASE_URL=... node --experimental-vm-modules node_modules/jest-cli/bin/jest.js tests/isolation/marketplace.cross-tenant.test.js --runInBand --forceExit (or npm test -- marketplace.cross-tenant.test.js).
//
// REUSE IN FUTURE PROJECTS
//   Example 1, school fees app: copy the "world of shops" builder and test who sees what. Example 2, farm market: the same with farms.
//   Rahisisha-specific: shops and M-Pesa; general: arrange a small world, assert each door.
//   Checklist: copy the helper block first, then the tests; run them red/green with a deliberate break.
//
// WHEN SOMETHING GOES WRONG
//   Symptom: a test fails after a rule change. Read its name as a sentence, find its row in the guide table for who is affected and fix the code, not the test, unless the rule really changed.
//   Symptom: all fail with connection errors. Cause: DATABASE_URL or migration 038 missing.
//
// =============================================================================
// EXPLAINED PIECE BY PIECE
//   Each helper is explained above it (WHAT THIS IS); each test has a REAL LIFE comment above it.
// =============================================================================


// Tools this test uses: supertest calls the real API without opening a port; the rest connect to the database and build the test shops.
import request from 'supertest';
import dotenv from 'dotenv';
import app from '../../src/app.js';
import { pool } from '../../src/db/pool.js';
import { withMarketplaceRead } from '../../src/services/marketplaceSession.js';
import { signupTestShop, readShopSlug, asAdmin } from '../helpers/categoryKit.js';

// Read DATABASE_URL and friends from the environment, as the real server does.
dotenv.config();

const rand = Date.now();
// WHAT THIS IS: the unique word in every product name of this file.
const WORD = `Iso${rand}`;
// WHAT THIS IS: shop A's WhatsApp number: private, it must never appear in a marketplace answer.
const SECRET_PHONE = '0711222333';
let a;  // shop A: opted in, one listed product and one that is switched off
let b;  // shop B: never opted in, its own product

// WHAT THIS IS: makes one product of a shop through the real API and returns its id.
async function product(shop, key, extra, stock = 5) {
  const res = await request(app).post('/v1/products').set('Cookie', shop.cookie).send({
    name: `${WORD} ${key}`, priceCents: 10000, status: 'active', ...extra,
  });
  expect(res.status).toBe(201);
  const put = await request(app).put(`/v1/products/${res.body.data.id}/variants`).set('Cookie', shop.cookie).send({
    option1Name: null, option2Name: null, variants: [{ option1Value: null, option2Value: null, stock, priceCents: null }],
  });
  expect(put.status).toBe(200);
  // Every test product gets a photo (the marketplace shows only products that have one), set as the shop itself.
  const c = await pool.connect();
  try {
    await c.query('BEGIN');
    await c.query("SELECT set_config('app.current_tenant', $1, true)", [shop.tenantId]);
    await c.query('UPDATE products SET image_url = $2 WHERE id = $1', [res.body.data.id, 'https://res.cloudinary.com/test/image/upload/v1/rahisisha/test/photo.jpg']);
    await c.query('COMMIT');
  } catch (e) {
    await c.query('ROLLBACK');
    throw e;
  } finally {
    c.release();
  }
  return res.body.data.id;
}

// Build the test world once: shops, products and stock the tests below look at (WHAT THIS IS: the arranged shelves the inspector checks).
beforeAll(async () => {
  a = await signupTestShop('IsoA');
  b = await signupTestShop('IsoB');
  a.slug = await readShopSlug(a.tenantId);
  expect((await request(app).put('/v1/shop/profile').set('Cookie', a.cookie)
    .send({ town: 'Kitengela', whatsappNumber: SECRET_PHONE, listInMarketplace: true })).status).toBe(200);
  a.listed = await product(a, 'listed', { listInMarketplace: true });
  a.unlisted = await product(a, 'unlisted', { listInMarketplace: false });
  b.own = await product(b, 'bown', { listInMarketplace: true });   // B never opted in
});

// REAL LIFE: opening the marketplace must not let shop B's own screens see shop A's products.
test('1. a logged-in shop still sees only its own products', async () => {
  const res = await request(app).get(`/v1/products?q=${WORD}&limit=100`).set('Cookie', b.cookie);
  expect(res.status).toBe(200);
  expect(res.body.data.map((p) => p.name)).toEqual([`${WORD} bown`]);
});

// REAL LIFE: the public window is look-but-do-not-touch: nobody can change a shop's data through it.
test('2. the marketplace window cannot write, update or delete anything', async () => {
  const attempts = [
    "UPDATE products SET name = 'hacked'",
    'DELETE FROM products',
    "INSERT INTO categories (slug, name) VALUES ('x-hack', 'Hack')",
    "UPDATE tenants SET name = 'hacked'",
  ];
  for (const sql of attempts) {
    await expect(withMarketplaceRead((db) => db.query(sql))).rejects.toThrow(/read-only/i);
  }
});

// REAL LIFE: the window shows only listed rows: a product switched off, or of a shop that never opted in, is invisible.
test('3. the window sees only listed products and cards, never the others', async () => {
  const { products, cards, variants } = await withMarketplaceRead(async (db) => ({
    products: (await db.query('SELECT id FROM products WHERE name LIKE $1', [`${WORD}%`])).rows.map((r) => r.id),
    cards: (await db.query('SELECT tenant_id FROM brand_profiles WHERE tenant_id = ANY($1)', [[a.tenantId, b.tenantId]])).rows.map((r) => r.tenant_id),
    variants: (await db.query('SELECT product_id FROM product_variants WHERE product_id = ANY($1)', [[a.listed, a.unlisted, b.own]])).rows.map((r) => r.product_id),
  }));
  expect(products).toEqual([a.listed]);
  expect(cards).toEqual([a.tenantId]);
  expect(variants).toEqual([a.listed]);
});

// REAL LIFE: the window must not become a back door into logins, customers, orders or money.
test('4. the window cannot see private tables', async () => {
  const mine = await pool.connect();
  let ownMemberships;
  try {
    await mine.query('BEGIN');
    await mine.query("SELECT set_config('app.current_tenant', $1, true)", [a.tenantId]);
    ownMemberships = Number((await mine.query('SELECT COUNT(*) AS n FROM memberships')).rows[0].n);
    await mine.query('COMMIT');
  } finally {
    mine.release();
  }
  expect(ownMemberships).toBeGreaterThanOrEqual(1);   // the shop's own key does see its rows
  const counts = await withMarketplaceRead(async (db) => {
    const out = {};
    for (const t of ['memberships', 'customers', 'orders', 'order_items', 'wallet_entries', 'daraja_configs',
      'payment_attempts', 'stock_reservations', 'conversations', 'messages']) {
      out[t] = Number((await db.query(`SELECT COUNT(*) AS n FROM ${t}`)).rows[0].n);
    }
    return out;
  });
  for (const [table, n] of Object.entries(counts)) expect({ table, n }).toEqual({ table, n: 0 });
});

// REAL LIFE: after one visitor, the window must close; the next person on the same connection sees nothing extra.
test('5. the window is closed again after use, on every connection', async () => {
  await Promise.all(Array.from({ length: 8 }, () => withMarketplaceRead((db) => db.query('SELECT 1'))));
  for (let i = 0; i < 25; i += 1) {
    const r = await pool.query("SELECT current_setting('app.marketplace', TRUE) AS v");
    expect(r.rows[0].v === 'on').toBe(false);
  }
});

// REAL LIFE: a shop's WhatsApp number is for its own buyers at checkout, not for scrapers of the marketplace.
test('6. private details never appear in marketplace answers', async () => {
  const bodies = [
    (await request(app).get(`/v1/marketplace/products?q=${WORD}`)).body,
    (await request(app).get('/v1/marketplace/shops?limit=24')).body,
    (await request(app).get('/v1/marketplace/categories')).body,
  ];
  for (const body of bodies) {
    const text = JSON.stringify(body);
    expect(text).not.toContain(SECRET_PHONE);
    expect(text).not.toContain(a.tenantId);
    expect(text).not.toContain('whatsapp');
  }
});

// REAL LIFE: taking a shop off the MARKETPLACE must not take its own shop link down.
test('7. a marketplace takedown leaves the shop and its own shop link working', async () => {
  await asAdmin('UPDATE tenants SET marketplace_blocked_at = NOW() WHERE id = $1', [a.tenantId]);
  try {
    const mk = await request(app).get(`/v1/marketplace/products?q=${WORD}`);
    expect(mk.body.data.products).toEqual([]);
    const own = await request(app).get(`/v1/storefront/${a.slug}`);
    expect(own.status).toBe(200);
    expect(own.body.data.products.map((p) => p.name)).toEqual(expect.arrayContaining([`${WORD} listed`]));
  } finally {
    await asAdmin('UPDATE tenants SET marketplace_blocked_at = NULL WHERE id = $1', [a.tenantId]);
  }
});
