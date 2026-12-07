/**
 * FILE: apps/api/tests/isolation/customers.cross-tenant.test.js   (Week 31 Day 2, Customers page)
 *
 * RELATED FILES:
 *  - apps/api/docs/tests/isolation/customers.cross-tenant.test.md : the guide for this file.
 *  - apps/api/src/services/customers.service.js : the code under test.
 *  - apps/api/src/routes/customers.routes.js : the routes; app.js mounts them behind requireAuth and withTenant.
 *
 * WHY THIS FILE EXISTS: proves one shop can never see another shop's customers or open their page, and that signed-out visitors get 401.
 * HOW TO USE: node --experimental-vm-modules node_modules/jest-cli/bin/jest.js tests/isolation/customers.cross-tenant.test.js --runInBand
 * WHEN A TEST FAILS: any failure here is a data leak; check the /v1/customers mount in app.js, then that the service uses req.db.
 */
import request from 'supertest';
import dotenv from 'dotenv';
import app from '../../src/app.js';
import { signupTestShop } from '../helpers/categoryKit.js';
import { asShop } from '../helpers/orderKit.js';

dotenv.config();

let a;
let b;
let aCustomerId;

// WHAT THIS IS: gives a shop a customer called "Secret Buyer" with one paid order of `cents`.
async function buyer(shop, phone, cents) {
  const c = await asShop(shop.tenantId, `INSERT INTO customers (tenant_id, phone, name) VALUES ($1, $2, 'Secret Buyer') RETURNING id`, [shop.tenantId, phone]);
  await asShop(shop.tenantId, `INSERT INTO orders (tenant_id, customer_id, status, total_cents) VALUES ($1, $2, 'paid', $3)`, [shop.tenantId, c.rows[0].id, cents]);
  return c.rows[0].id;
}

beforeAll(async () => {
  a = await signupTestShop('CustomersIsoA');
  b = await signupTestShop('CustomersIsoB');
  aCustomerId = await buyer(a, '254711000001', 400000);
  await buyer(b, '254711000002', 3000);
});

// REAL LIFE: a competitor must never learn who buys from you or how much they spend.
test('1. each shop sees only its own customers', async () => {
  const resB = await request(app).get('/v1/customers').set('Cookie', b.cookie);
  expect(resB.body.data.items.map((i) => i.spentCents)).toEqual([3000]);
  const resA = await request(app).get('/v1/customers').set('Cookie', a.cookie);
  expect(resA.body.data.items.map((i) => i.spentCents)).toEqual([400000]);
});

// REAL LIFE: knowing another shop's customer id must not open their page.
test('2. another shop cannot open this customer page', async () => {
  const other = await request(app).get(`/v1/customers/${aCustomerId}`).set('Cookie', b.cookie);
  expect(other.status).toBe(404);
  const own = await request(app).get(`/v1/customers/${aCustomerId}`).set('Cookie', a.cookie);
  expect(own.status).toBe(200);
});

// REAL LIFE: the phone of a customer must not be searchable from another shop.
test('3. another shop cannot find this customer by phone', async () => {
  const res = await request(app).get('/v1/customers?q=254711000001').set('Cookie', b.cookie);
  expect(res.body.data.items).toEqual([]);
});

// REAL LIFE: a signed-out visitor gets nothing.
test('4. no cookie gives 401', async () => {
  expect((await request(app).get('/v1/customers')).status).toBe(401);
  expect((await request(app).get(`/v1/customers/${aCustomerId}`)).status).toBe(401);
});
