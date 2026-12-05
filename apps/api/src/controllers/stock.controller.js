// =============================================================================
// FILE: apps/api/src/controllers/stock.controller.js   (Week 30 Day 5, Batch C1: the Stock page)
// =============================================================================
//
// RELATED FILES
//   Guide:    apps/api/docs/src/controllers/stock.controller.md
//   Routes:   apps/api/src/routes/stock.routes.js (the three addresses), mounted in apps/api/src/app.js at /v1/stock
//   Calls:    apps/api/src/services/stockList.service.js (the list), apps/api/src/services/stockMovements.service.js (Add stock, history)
//   Uses:     apps/api/src/utils/validationError.js (the shared 400 answer)
//   Tested:   apps/api/tests/stock.routes.test.js, apps/api/tests/isolation/stock.cross-tenant.test.js
//   Web:      apps/web/src/app/(authed)/stock/page.js (the page that calls these three addresses)
//
// WHY THIS FILE EXISTS: it answers the three questions the Stock page asks: "what do I have" (GET /v1/stock), "I received
//   stock" (POST /v1/stock/variants/:variantId/add) and "what happened to this product's stock" (GET /v1/stock/products/:productId/history).
// WHY IMPORTANT / DANGER: Add stock changes real stock numbers. A wrong quantity (0, negative, 1e9, text) must be refused here,
//   before it reaches the database. The shop is never taken from the request: req.db is already this shop's connection.
// WHAT IT SOLVES: Amina taps Add stock, types 10 and the handbag count goes from 2 to 12 with a line in its history.
// SYSTEM DESIGN: controller layer. Flow:
//   Browser -> requireAuth -> withTenant (req.db) -> blockWritesWhenSuspended -> stock.routes -> THIS FILE -> services -> Postgres RLS.
//   In: req (query, params, body). Out: { data, error } JSON, like every other controller.
//   Never: write SQL, or accept a shop id from the caller.
// SYSTEM DESIGN PRINCIPLE: separation of concerns (checking here, rules and SQL in services), validate at the edge (zod),
//   defence in depth (the database CHECKs the same limits again).
// RULES
//   1. filter is all, low or out. Anything else is a 400 naming "filter".
//   2. quantity is a whole number from 1 to 100000; note is up to 200 characters. Unknown boxes are refused (strict).
//   3. A size or product id that is not a uuid, or not this shop's, gives 404 (other shops' rows look like "not found").
//   4. Adding past 100,000 gives 409 with the code too_much.
// PRACTICAL EXAMPLE: POST /v1/stock/variants/<id>/add { "quantity": 10, "note": "From Gikomba" } -> 201 { data: { stock: 12, movement } }.
// DECISIONS: Add stock is a POST that adds, not a PUT that sets a total, because "10 arrived" is what the owner knows; setting
//   a total is still done in the product form (and is written to the history as an adjustment).
// UPDATE (Week 30 Day 5, Batch C1c): added postReduceStock and postRecountStock (Reduce stock and Count stock tabs); their bodies are checked with zod like Add stock.
// WHERE USED: stock.routes.js only.
// TRADEOFFS: no pagination on the list (cut at 200 products); history is the latest 50 lines.
// HOW TO USE: see the three examples in the guide. In code: router.get('/', asyncHandler(getStock)).
// REUSE IN FUTURE PROJECTS: (a) pharmacy: same three endpoints with batches and expiry. (b) farm marketplace: kilos instead of items.
//   Copy this file, the routes and the two services; change the words.
// WHEN SOMETHING GOES WRONG
//   - 400 on Add stock: the quantity is not a whole number between 1 and 100000.
//   - 404 on Add stock: wrong size id, or the size belongs to another shop, or was removed.
//   - 409 too_much: the size would pass 100,000 items.
//   - 401: not signed in. 403 on POST: the shop is suspended (blockWritesWhenSuspended).
// =============================================================================

// EXPLAINED PIECE BY PIECE
//   ListQuery      = checks ?filter= and ?q=.
//   AddBody        = checks the quantity and the note.
//   getStock       = the Stock list and the pill numbers.
//   postAddStock   = add received stock.
//   getHistory     = one product's stock changes.

import { z } from 'zod';
import { readStockList, STOCK_FILTERS, STOCK_SORTS } from '../services/stockList.service.js';
import {
  addStock, countStock, readRecentChanges, readStockHistory, reduceStock, recountStock, REDUCE_REASONS, StockError,
} from '../services/stockMovements.service.js';
import { validationError } from '../utils/validationError.js';

// A uuid check that does not throw: used so a malformed id is a 404, not a database error.
const isUuid = (value) => z.string().uuid().safeParse(value).success;

// ListQuery: the two optional words in the address. q is cut at 100 characters (the Products search uses the same).
//   Batch C1b adds: category ('none' or a category slug), sort (one of the five sort words) and page (a whole number from 1).
const ListQuery = z.object({
  filter: z.enum(STOCK_FILTERS).default('all'),
  q: z.string().trim().max(100).optional(),
  category: z.string().trim().max(60).regex(/^(none|[a-z0-9]+(-[a-z0-9]+)*)$/, 'Invalid category').optional(),
  sort: z.enum(STOCK_SORTS).default('lowest'),
  page: z.coerce.number().int().min(1).max(100000).default(1),
});

// RecentQuery: how many recent changes to send (1 to 20, default 3).
const RecentQuery = z.object({ limit: z.coerce.number().int().min(1).max(20).default(3) });

// CountBody: the first count of a product with no stock number. 0 is allowed (counted, none left). strict() refuses extra boxes.
const CountBody = z.object({ quantity: z.number().int().min(0).max(100000) }).strict();

// AddBody: what Add stock may send. strict() refuses extra boxes, so a typo is noticed.
//   note: empty text becomes null (nothing to say).
const AddBody = z
  .object({
    quantity: z.number().int().min(1).max(100000),
    note: z.string().trim().max(200).nullable().optional()
      .transform((v) => (v === undefined || v === null || v === '' ? null : v)),
  })
  .strict();

// getStock: GET /v1/stock?filter=low&q=dress&category=womens-fashion&sort=name&page=2
//   -> { data: { counts, categories, items, page, pageSize, total, pages }, error: null }
// Real life: opening the stock book.
// (Week 30 Day 5, Batch C1c) The two new bodies. strict() refuses unknown fields; note is trimmed, at most 200, empty becomes null.
//   Reduce: quantity 1 to 100,000 and a reason from the five on the Why? box.   Recount: the counted total, 0 to 100,000.
const NoteField = z.string().trim().max(200).nullable().optional()
  .transform((v) => (v === undefined || v === null || v === '' ? null : v));
const ReduceBody = z.object({ quantity: z.number().int().min(1).max(100000), reason: z.enum(REDUCE_REASONS), note: NoteField }).strict();
const RecountBody = z.object({ quantity: z.number().int().min(0).max(100000), note: NoteField }).strict();

export async function getStock(req, res) {
  const parsed = ListQuery.safeParse(req.query);
  if (!parsed.success) return validationError(res, parsed.error);
  const data = await readStockList(req.db, parsed.data);
  res.json({ data, error: null });
}

// postAddStock: POST /v1/stock/variants/:variantId/add { quantity, note }
// Real life: "10 handbags arrived".
export async function postAddStock(req, res) {
  // A malformed id can not be a real size: 404, the same as an unknown one.
  if (!isUuid(req.params.variantId)) {
    return res.status(404).json({ data: null, error: { code: 'not_found', message: 'That size was not found' } });
  }
  const parsed = AddBody.safeParse(req.body);
  if (!parsed.success) return validationError(res, parsed.error);

  try {
    const result = await addStock(req.db, req.params.variantId, parsed.data.quantity, parsed.data.note);
    res.status(201).json({ data: result, error: null });
  } catch (err) {
    // The service's named errors become clear answers; anything else is a real bug and goes to the error handler.
    if (err instanceof StockError) {
      const status = err.code === 'not_found' ? 404 : 409;
      return res.status(status).json({ data: null, error: { code: err.code, message: err.message } });
    }
    throw err;
  }
}

// getHistory: GET /v1/stock/products/:productId/history -> { data: { product, items }, error: null }
// Real life: opening the page for one product in the stock book.
export async function getHistory(req, res) {
  if (!isUuid(req.params.productId)) {
    return res.status(404).json({ data: null, error: { code: 'not_found', message: 'Product not found' } });
  }
  const history = await readStockHistory(req.db, req.params.productId);
  if (history === null) {
    return res.status(404).json({ data: null, error: { code: 'not_found', message: 'Product not found' } });
  }
  res.json({ data: history, error: null });
}

// getRecent: GET /v1/stock/recent?limit=3 -> { data: { items }, error: null }
// Real life: the "Recent changes" strip at the top of the Stock page.
export async function getRecent(req, res) {
  const parsed = RecentQuery.safeParse(req.query);
  if (!parsed.success) return validationError(res, parsed.error);
  const items = await readRecentChanges(req.db, parsed.data.limit);
  res.json({ data: { items }, error: null });
}

// postCount: POST /v1/stock/products/:productId/count { quantity }
// Real life: "I counted 12 cooking oils" on a product that never had a stock number.
export async function postCount(req, res) {
  if (!isUuid(req.params.productId)) {
    return res.status(404).json({ data: null, error: { code: 'not_found', message: 'Product not found' } });
  }
  const parsed = CountBody.safeParse(req.body);
  if (!parsed.success) return validationError(res, parsed.error);

  try {
    const result = await countStock(req.db, req.params.productId, parsed.data.quantity);
    res.status(201).json({ data: result, error: null });
  } catch (err) {
    if (err instanceof StockError) {
      const status = err.code === 'not_found' ? 404 : 409;
      return res.status(status).json({ data: null, error: { code: err.code, message: err.message } });
    }
    throw err;
  }
}

// -----------------------------------------------------------------------------
// postReduceStock: POST /v1/stock/variants/:variantId/reduce   (Week 30 Day 5, Batch C1c)
//   Body { quantity, reason, note? }. 201 { data: { stock, movement } }. 400 bad body, 404 unknown size, 409 too_few.
// Real life: "Reduce 1, Damaged, strap broke while packing" from the Reduce stock tab.
// -----------------------------------------------------------------------------
export async function postReduceStock(req, res) {
  if (!isUuid(req.params.variantId)) {
    return res.status(404).json({ data: null, error: { code: 'not_found', message: 'That size was not found' } });
  }
  const parsed = ReduceBody.safeParse(req.body);
  if (!parsed.success) return validationError(res, parsed.error);

  try {
    const result = await reduceStock(req.db, req.params.variantId, parsed.data.quantity, parsed.data.reason, parsed.data.note);
    res.status(201).json({ data: result, error: null });
  } catch (err) {
    if (err instanceof StockError) {
      const status = err.code === 'not_found' ? 404 : 409;
      return res.status(status).json({ data: null, error: { code: err.code, message: err.message } });
    }
    throw err;
  }
}

// -----------------------------------------------------------------------------
// postRecountStock: POST /v1/stock/variants/:variantId/recount   (Week 30 Day 5, Batch C1c)
//   Body { quantity, note? } where quantity is what the owner counted. 201 { data: { stock, before, difference, movement } }.
//   400 bad body, 404 unknown size. A count equal to the page's number answers 201 with movement null.
// Real life: the shelf holds 9, the page says 12: "Count 9" sets the total to 9 and records -3.
// -----------------------------------------------------------------------------
export async function postRecountStock(req, res) {
  if (!isUuid(req.params.variantId)) {
    return res.status(404).json({ data: null, error: { code: 'not_found', message: 'That size was not found' } });
  }
  const parsed = RecountBody.safeParse(req.body);
  if (!parsed.success) return validationError(res, parsed.error);

  try {
    const result = await recountStock(req.db, req.params.variantId, parsed.data.quantity, parsed.data.note);
    res.status(201).json({ data: result, error: null });
  } catch (err) {
    if (err instanceof StockError) {
      const status = err.code === 'not_found' ? 404 : 409;
      return res.status(status).json({ data: null, error: { code: err.code, message: err.message } });
    }
    throw err;
  }
}
