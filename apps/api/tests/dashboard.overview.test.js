// =============================================================================
// FILE: apps/api/tests/dashboard.overview.test.js   (Week 30 Day 5, Overview page)
// =============================================================================
//
// RELATED FILES
//   Guide:    apps/api/docs/tests/dashboard.overview.test.md
//   Tests:    apps/api/src/controllers/dashboard.controller.js (the new fields), apps/api/src/services/salesStats.service.js
//   Helpers:  apps/api/tests/helpers/salesKit.js
//   Siblings: apps/api/tests/dashboard.happy-path.test.js (the old fields, unchanged), apps/api/tests/sales.happy-path.test.js
//
// WHY THIS FILE EXISTS: the Overview page reads new fields from GET /v1/dashboard (sales today, customers, orders waiting,
//   chats waiting, best sellers). This file proves each number against the known world.
// WHY IMPORTANT / DANGER: wrong cards mislead the owner at a glance; the old fields must still be there (nothing broke).
// WHERE USED: cd apps/api && npm test -- dashboard.overview      Expect: 6 passed.
// WHEN SOMETHING GOES WRONG: see the guide; each test is one card of the Overview page.
// =============================================================================

import request from 'supertest';
import dotenv from 'dotenv';
import app from '../src/app.js';
import { buildSalesWorld } from './helpers/salesKit.js';

dotenv.config();

let body;

beforeAll(async () => {
  const { cookie } = await buildSalesWorld('Overview');
  const res = await request(app).get('/v1/dashboard').set('Cookie', cookie);
  expect(res.status).toBe(200);
  body = res.body.data;
});

describe('Overview numbers on GET /v1/dashboard', () => {
  // REAL LIFE: the "Sales today" card, with "more than yesterday" (yesterday = 140000).
  test('1. sales today and yesterday', () => {
    expect(body.salesToday).toEqual({ salesCents: 640000, orders: 3, yesterdayCents: 140000 });
  });

  // REAL LIFE: the "Orders waiting for you" card: paid orders not packed yet (A today and E yesterday).
  test('2. orders waiting are the paid, not yet packed ones', () => {
    expect(body.ordersWaiting).toBe(2);
  });

  // REAL LIFE: the "Customers" card: 4 buyers in total, 3 new this week (not the 40 day old one), 1 bought again.
  test('3. customers: total, new this week, bought again', () => {
    expect(body.customers).toEqual({ total: 4, newThisWeek: 3, boughtAgain: 1 });
  });

  // REAL LIFE: the "Messages" card: one open chat where the customer spoke last; the answered and resolved ones do not count.
  test('4. chats waiting for a reply', () => {
    expect(body.waitingReplies).toBe(1);
  });

  // REAL LIFE: the weekly bars and the best sellers list on the Overview.
  test('5. the week bars and best sellers are there', () => {
    expect(body.week.days).toHaveLength(7);
    expect(body.week.salesCents).toBe(780000);
    expect(body.bestSellers.map((b) => b.name)).toEqual(['Kitenge dress', 'Handbag', 'Socks']);
  });

  // REAL LIFE: the page that only reads the old four fields must keep working, and the shop flag must be a yes or no.
  test('6. the old fields are still there, and the shop flag is a boolean', () => {
    expect(typeof body.ordersToday).toBe('number');
    expect(typeof body.balanceCents).toBe('number');
    expect(Array.isArray(body.latestProducts)).toBe(true);
    expect(body.stockAttention).toBeDefined();
    expect(typeof body.shop.onMarketplace).toBe('boolean');
  });
});
