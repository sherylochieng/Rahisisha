// =============================================================================
// FILE: apps/api/src/controllers/variants.controller.js   (Week 30 Day 3, Batch 4c-1: sizes and stock)
// =============================================================================
//
// WHY THIS FILE EXISTS
//   The two web doors for a product's options and stock:
//     GET /v1/products/:productId/variants   show the table
//     PUT /v1/products/:productId/variants   save the whole table
//   It checks what the owner sent, asks the service to do the database work, and turns
//   the result (or a labelled error) into a clean HTTP answer.
//
// WHY IMPORTANT
//   This is the gate. Whatever the owner's screen sends, nothing wrong gets past here:
//   no negative stock, no unknown boxes, no two rows for the same choice, no options on
//   a product that says it has none.
//
// DANGER
//   1. The shop comes from the login (req.tenantId), never from the request body. The
//      form is strict, so an extra field such as "tenantId" is refused.
//   2. Stock is the exact number here (the OWNER sees it). Shoppers must never get this
//      answer. The public shop answer gives labels only (a later step).
//   3. Errors keep one shape: { data: null, error: { code, message, details? } }.
//
// WHAT IT SOLVES
//   Clear, per-box error messages for the form, and one atomic save for the table.
//
// SYSTEM DESIGN PRINCIPLE
//   Validate at the edge, once. Zod describes the shape and the cross-field rules in one
//   place; the database repeats the important limits as a second wall.
//
// RULES
//   1. At most 2 option names, at most 30 rows, names and choices 1 to 30 characters.
//   2. No option names -> zero rows, or ONE row with no choices (the plain "how many do I
//      have" number for a product with nothing to choose).
//   3. Option names -> every row has choice 1; it has choice 2 only if option 2 exists.
//   4. stock is a whole number 0 to 100000; priceCents (optional) a whole number >= 0.
//   5. A row that already exists must send back its id and updatedAt (the stale check).
//   6. Status codes: 200 saved/shown, 400 bad form, 404 not found, 409 stale or duplicate.
//
// PRACTICAL EXAMPLE
//   PUT { "option1Name":"Size","option2Name":"Pattern","variants":[
//          {"option1Value":"S","option2Value":"Floral","stock":3},
//          {"option1Value":"M","option2Value":"Floral","stock":5}]}
//   -> 200 { data: { option1_name:"Size", option2_name:"Pattern", stock_label:"in_stock",
//                    variants:[ {id, option1_value:"S", stock:3, stock_label:"low", ...}, ...] } }
//
// DECISIONS
//   - Bad-form details are keyed by path, for example "variants.2.stock", so the web form
//     can put the red message beside row 3's stock box.
//   - 404 for an unknown product AND for a malformed id, so nobody learns anything by
//     guessing ids.
//
// WHERE USED
//   routes/variants.routes.js (mounted in app.js behind login + shop lock)
//
// TRADEOFFS
//   + One call saves everything. - The owner's browser sends the whole table each time.
//
// HOW TO USE
//   curl.exe -X PUT http://localhost:3000/v1/products/<id>/variants `
//     -H "Content-Type: application/json" -b cookie.txt `
//     -d '{"option1Name":"Size","variants":[{"option1Value":"M","stock":5}]}'
//
// =============================================================================
//
// UPDATE (Week 30 Day 7, Batch C2): each row may carry costCents (whole cents >= 0, or null to clear; left out = keep the stored cost). It is passed
// to the service as is (NOT turned into null) so "left out" and "clear" stay different. Tests: tests/variants.cost.test.js.

// PIECE BY PIECE
//   word / valueText / Row / Body = THE CHECKLIST for the form (Zod).
//   Body.superRefine              = THE RULES THAT COMPARE BOXES with each other.
//   isUuid / notFound             = THE SAME PLAIN "NOT FOUND" for a wrong or unknown id.
//   getVariants / putVariants     = THE TWO DOORS.
//   sendServiceError              = TURN A LABELLED SLIP INTO AN HTTP ANSWER.

import { z } from 'zod';
import {
  readVariantSet,
  replaceVariants,
  VariantsError,
} from '../services/variants.service.js';
import { validationError } from '../utils/validationError.js';

// An option name such as "Size": spaces trimmed, 1 to 30 characters. Can be null/missing
// (= "this product has no such option").
const word = z.string().trim().min(1).max(30).nullable().optional();

// A choice such as "M" or "Floral": trimmed, at most 30, and an empty box becomes null.
const valueText = z
  .string()
  .trim()
  .max(30)
  .nullable()
  .optional()
  .transform((v) => (v === undefined || v === null || v === '' ? null : v));

// One row of the table. .strict() = an unknown box (for example "tenantId") is refused.
const Row = z
  .object({
    id: z.string().uuid().optional(),            // present for a row that already exists
    updatedAt: z.string().datetime().optional(), // proves the owner saw its latest version
    option1Value: valueText,
    option2Value: valueText,
    stock: z.number().int().min(0).max(100000),
    priceCents: z.number().int().min(0).max(2147483647).nullable().optional(),
    // (Week 30 Day 7, C2) what ONE of this size costs the shop, whole cents. Same limits as the price. Left out = keep the stored cost,
    // null = clear it. Real life: typing 1,200 in the Cost price box sends 120000.
    costCents: z.number().int().min(0).max(2147483647).nullable().optional(),
  })
  .strict();

// The whole save. At most 30 rows keeps the table (and the shopper's page) manageable.
const Body = z
  .object({
    option1Name: word,
    option2Name: word,
    variants: z.array(Row).max(30),
  })
  .strict()
  // superRefine = rules that need to look at several boxes at once.
  .superRefine((b, ctx) => {
    // Small helper: report a problem against one box (path = where it is).
    const bad = (path, message) => ctx.addIssue({ code: 'custom', path, message });

    const name1 = b.option1Name ?? null;
    const name2 = b.option2Name ?? null;

    // Option 2 can not exist without option 1.
    if (name2 && !name1) bad(['option2Name'], 'Name option 1 first');

    // Rows already saved must say which version they are (for the stale check).
    b.variants.forEach((v, i) => {
      if (v.id && !v.updatedAt) bad(['variants', i, 'updatedAt'], 'Missing updatedAt');
    });

    if (!name1) {
      // No options: nothing to choose, so at most ONE row (the plain stock number).
      if (b.variants.length > 1) bad(['variants'], 'A product with no options has one stock number only');
      b.variants.forEach((v, i) => {
        if (v.option1Value || v.option2Value) {
          bad(['variants', i, 'option1Value'], 'Name the option first, or leave the choice empty');
        }
      });
    } else {
      // Options: every row needs choice 1; choice 2 only when option 2 exists.
      b.variants.forEach((v, i) => {
        if (!v.option1Value) bad(['variants', i, 'option1Value'], `Enter the ${name1}`);
        if (name2 && !v.option2Value) bad(['variants', i, 'option2Value'], `Enter the ${name2}`);
        if (!name2 && v.option2Value) bad(['variants', i, 'option2Value'], 'This product has no second option');
      });
    }

    // The same choice twice (capitals do not matter), or the same id twice.
    const seen = new Set();
    const ids = new Set();
    b.variants.forEach((v, i) => {
      const key = `${(v.option1Value ?? '').toLowerCase()}|${(v.option2Value ?? '').toLowerCase()}`;
      if (seen.has(key)) bad(['variants', i, 'option1Value'], 'This choice is already in the list');
      seen.add(key);
      if (v.id) {
        if (ids.has(v.id)) bad(['variants', i, 'id'], 'Repeated row');
        ids.add(v.id);
      }
    });
  });

// A UUID looks like 8-4-4-4-12 letters/numbers. A made-up id gets the same 404 as an
// unknown one.
const isUuid = (s) => /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(s);

// The one "not found" answer, in our usual envelope.
function notFound(res) {
  return res.status(404).json({ data: null, error: { code: 'not_found', message: 'Not found' } });
}

// sendServiceError: the service threw a labelled slip; pick the right HTTP answer.
function sendServiceError(res, err) {
  if (!(err instanceof VariantsError)) throw err; // a real bug: let the error handler deal with it
  const status = { not_found: 404, unknown_variant: 400, stale: 409, duplicate: 409 }[err.code] ?? 400;
  return res.status(status).json({ data: null, error: { code: err.code, message: err.message } });
}

// GET /v1/products/:productId/variants: show the owner their options and stock.
export async function getVariants(req, res) {
  const { productId } = req.params;
  if (!isUuid(productId)) return notFound(res);

  const data = await readVariantSet(req.db, productId);
  if (!data) return notFound(res);

  res.json({ data, error: null });
}

// PUT /v1/products/:productId/variants: save the whole table.
export async function putVariants(req, res) {
  const { productId } = req.params;
  if (!isUuid(productId)) return notFound(res);

  // 1. Check the form. safeParse never throws; it says success or lists the problems.
  const parsed = Body.safeParse(req.body ?? {});
  if (!parsed.success) return validationError(res, parsed.error);
  const f = parsed.data;

  // 2. Hand over to the service, with the shop id from the LOGIN (never from the form).
  try {
    const data = await replaceVariants(req.db, req.tenantId, productId, {
      option1Name: f.option1Name ?? null,
      option2Name: f.option2Name ?? null,
      variants: f.variants.map((v) => ({
        id: v.id,
        updatedAt: v.updatedAt,
        option1Value: v.option1Value,
        option2Value: v.option2Value,
        stock: v.stock,
        priceCents: v.priceCents ?? null,
        // NOT ?? null: undefined (left out) must stay undefined so the service keeps the stored cost.
        costCents: v.costCents,
      })),
    });
    res.json({ data, error: null });
  } catch (err) {
    return sendServiceError(res, err);
  }
}
