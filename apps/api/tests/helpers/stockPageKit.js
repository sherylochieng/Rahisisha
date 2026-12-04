// =============================================================================
// FILE: apps/api/tests/helpers/stockPageKit.js   (Week 30 Day 5, Batch C1: the Stock page)
// =============================================================================
//
// RELATED FILES
//   Guide:    apps/api/docs/tests/helpers/stockPageKit.md
//   Used by:  apps/api/tests/stock.routes.test.js, apps/api/tests/variants.movements.test.js,
//             apps/api/tests/isolation/stock.cross-tenant.test.js
//   Calls:    POST /v1/products and PUT /v1/products/:id/variants (the real owner endpoints)
//
// WHAT THIS IS: small helpers that build a product with sizes and stock the same way the owner's product form does (through
//   the real API), so the tests exercise the real code path.
// WHY IT EXISTS: three test files need "a product with these sizes". Writing it once keeps them short (DRY).
// WHEN SOMETHING GOES WRONG: a 201/200 expectation failing here means the product or variants endpoint changed shape.
// =============================================================================

import request from 'supertest';
import app from '../../src/app.js';

// makeShopProduct(cookie, name, sizes): create a product and give it sizes with stock.
//   sizes = [{ label: 'M', stock: 3 }, ...]; use [{ label: null, stock: 2 }] for "one stock number, no sizes".
//   Returns { productId, variants } where variants are the rows the API sent back (id, option1_value, stock, updated_at ...).
// Real life: the owner adds "Kitenge dress" and types M 3, L 5 in the sizes table.
export async function makeShopProduct(cookie, name, sizes) {
  const created = await request(app).post('/v1/products').set('Cookie', cookie).send({ name, priceCents: 250000 });
  expect(created.status).toBe(201);
  const productId = created.body.data.id;
  const named = sizes.some((s) => s.label);
  const saved = await request(app)
    .put(`/v1/products/${productId}/variants`)
    .set('Cookie', cookie)
    .send({
      option1Name: named ? 'Size' : null,
      variants: sizes.map((s) => ({ option1Value: s.label ?? null, stock: s.stock })),
    });
  expect(saved.status).toBe(200);
  return { productId, variants: saved.body.data.variants };
}

// historyOf(cookie, productId): GET the product's stock history as the owner. Returns the response.
// Real life: opening the stock book on that product's page.
export const historyOf = (cookie, productId) =>
  request(app).get(`/v1/stock/products/${productId}/history`).set('Cookie', cookie);

// makeBareProduct(cookie, name, extra): create a product with NO sizes at all, so it is "not counted".
//   extra = optional { sku, categoryId } added to the create call. Returns the new product id.
// Real life: the owner added "Cooking oil" and never typed a stock number (Batch C1b: 14 of her 17 products are like this).
export async function makeBareProduct(cookie, name, extra = {}) {
  const created = await request(app).post('/v1/products').set('Cookie', cookie).send({ name, priceCents: 32000, ...extra });
  expect(created.status).toBe(201);
  return created.body.data.id;
}
