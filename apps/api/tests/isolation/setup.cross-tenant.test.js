/**
 * FILE: apps/api/tests/isolation/setup.cross-tenant.test.js   (Week 31 Day 2, setup checklist: shop separation)
 *
 * RELATED FILES:
 *  - apps/api/docs/tests/isolation/setup.cross-tenant.test.md : the guide for this file.
 *  - apps/api/src/services/setup.service.js, src/routes/setup.routes.js, src/app.js : the code under test (the mount line is part of the safety).
 *  - apps/api/tests/helpers/categoryKit.js : signupTestShop.
 *
 * WHY THIS FILE EXISTS: a shop's payment details are shown to its own customers only; one shop must never see or change another's.
 * HOW TO USE: node --experimental-vm-modules node_modules/jest-cli/bin/jest.js tests/isolation/setup.cross-tenant.test.js --runInBand
 * WHEN A TEST FAILS: any failure is a data leak or an open door: check the /v1/setup mount line in app.js, then that the service uses req.db.
 */
import request from 'supertest';
import dotenv from 'dotenv';
import app from '../../src/app.js';
import { signupTestShop } from '../helpers/categoryKit.js';

dotenv.config();

let a;
let b;

beforeAll(async () => {
  a = await signupTestShop('SetupShopA');
  b = await signupTestShop('SetupShopB');
  await request(app).put('/v1/setup/payment').set('Cookie', a.cookie).send({ method: 'manual', kind: 'till', number: '5123456' });
  await request(app).post('/v1/setup/shared').set('Cookie', a.cookie);
});

// REAL LIFE: Shop B must not see where Shop A's customers are told to pay.
test('1. each shop sees only its own payment choice and steps', async () => {
  const mine = await request(app).get('/v1/setup').set('Cookie', a.cookie);
  expect(mine.body.data.payment).toEqual({ method: 'manual', kind: 'till', number: '5123456', account: null });
  const theirs = await request(app).get('/v1/setup').set('Cookie', b.cookie);
  expect(theirs.body.data.payment).toBeNull();
  expect(theirs.body.data.steps.find((s) => s.key === 'share').done).toBe(false);
});

// REAL LIFE: Shop B saving its own choice must never overwrite Shop A's till.
test('2. one shop saving does not change the other', async () => {
  await request(app).put('/v1/setup/payment').set('Cookie', b.cookie).send({ method: 'manual', kind: 'till', number: '7654321' });
  const mine = await request(app).get('/v1/setup').set('Cookie', a.cookie);
  expect(mine.body.data.payment.number).toBe('5123456');
  const theirs = await request(app).get('/v1/setup').set('Cookie', b.cookie);
  expect(theirs.body.data.payment.number).toBe('7654321');
});

// REAL LIFE: a request that names another shop in the body must not be able to write there.
test('3. a tenant id in the body is refused, never obeyed', async () => {
  const res = await request(app).put('/v1/setup/payment').set('Cookie', b.cookie).send({ method: 'whatsapp', tenantId: 'someone-else' });
  expect(res.status).toBe(400);
});

// REAL LIFE: signed-out people must not read or change anything.
test('4. no cookie is 401 on all three URLs', async () => {
  expect((await request(app).get('/v1/setup')).status).toBe(401);
  expect((await request(app).put('/v1/setup/payment').send({ method: 'whatsapp' })).status).toBe(401);
  expect((await request(app).post('/v1/setup/shared')).status).toBe(401);
});
