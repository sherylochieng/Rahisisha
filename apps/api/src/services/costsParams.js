/**
 * FILE: apps/api/src/services/costsParams.js   (Week 31 Day 2, "Add costs" quick list: safe words in)
 *
 * RELATED FILES:
 *  - apps/api/docs/src/services/costsParams.md : the guide for this file.
 *  - apps/api/src/controllers/costs.controller.js : calls parseCostsQuery and parseSaveCostsBody.
 *  - apps/api/src/services/costs.service.js : receives the safe options this file produces.
 *  - apps/api/tests/costsParams.test.js : the checks for every rule below.
 *  - apps/web/src/lib/costPrice.js : the web twin of the limit (MAX_COST_CENTS); both must stay equal.
 *
 * WHY THIS FILE EXISTS: the Add costs page sends a list of "product name + cost" to the API. Anything that comes from the outside
 *      is checked here once, in plain code with no database, so the service only ever receives clean values.
 * WHY IMPORTANT: the cost price decides every profit number the owner sees. A negative or silly cost would make profit lie.
 * DANGER: if a rule is loosened, a bad number can reach order_items.cost_cents (the Sales profit then shows nonsense and nobody
 *      notices until the owner asks why profit is huge). If the product limit is removed, one request could lock the database.
 * WHAT IT SOLVES: you type "Floral dress 1200" -> { name: 'Floral dress', costCents: 120000 } is accepted; "-5" or "abc" gets a clear message.
 *
 * SYSTEM DESIGN: layer = lib/params (pure functional core). Flow: Owner phone -> /costs page -> POST /v1/costs -> controller ->
 *      [parseSaveCostsBody] -> costs.service -> Postgres. In: req.body / req.query. Out: { ok, items, backfill } or { ok:false, details }.
 *      Must never: read the database, throw, or trust a shop id from the request. One shop or 10,000: constant work, at most 50 items.
 * SYSTEM DESIGN PRINCIPLE: validate at the edge, functional core (pure, easy to test), allow-lists and limits, single source of truth for limits.
 * RULES: 1) 1 to 50 items per save. 2) name is text, 1 to 200 characters after trimming. 3) costCents is a whole number from 0 to 2147483647.
 *      4) the same name twice in one save is refused (which cost would win?). 5) backfill must be true or false when given; missing means false.
 *      6) page is a whole number 1 to 1000, otherwise 1.
 * DECISIONS: money travels as whole cents (no decimals, no rounding surprises). The list size 50 matches one screen of 20 plus slack
 *      for "Save costs" after several pages; raise it only with a test.
 * WHERE USED: costs.controller.js only. TRADEOFFS: strict and a little unforgiving (a stray decimal is refused, not rounded);
 *      the web page turns text into cents first so the owner never sees this.
 *
 * HOW TO USE:
 *   const parsed = parseSaveCostsBody(req.body);
 *   if (!parsed.ok) return res.status(400).json({ data: null, error: { code: 'validation', message: 'Request validation failed', details: parsed.details } });
 *   await saveCosts(req.db, parsed.items, parsed.backfill);
 * REUSE IN FUTURE PROJECTS: 1) Salon app: "service name + supply cost" list, copy the file and rename name->service.
 *      2) School fee tracker: "student + fee" bulk update, same shape. Checklist: this file, controller, test; change MAX_* only.
 * WHEN SOMETHING GOES WRONG: 400 on a good-looking list -> read details (it names the item, e.g. "items.2.costCents"); a duplicate name is the
 *      usual cause. A valid cost refused -> it is above 2147483647 cents (about KES 21 million), the INTEGER column limit.
 *
 * EXPLAINED PIECE BY PIECE: limits (the numbers), first/text (safe reading of address words), parseCostsQuery (page), parseSaveCostsBody (the list).
 */

// The biggest whole number a Postgres INTEGER holds. cost_cents is an INTEGER column, so this is the hard ceiling.
// Real life: someone types 99999999999 by mistake; it is refused here instead of crashing the database with a 500.
export const MAX_COST_CENTS = 2147483647;

// Rows per page on the Add costs list (the web page shows 20 at a time).
export const COSTS_PAGE_SIZE = 20;

// Most products one save may carry. Real life: the owner fills 20 boxes, goes to page 2, fills 20 more, then saves once.
export const MAX_SAVE_ITEMS = 50;

// Longest product name accepted (names are saved on order lines as text).
export const MAX_NAME = 200;

// Highest page number accepted (a guard against absurd numbers in the address).
export const MAX_PAGE = 1000;

// first(value): Express turns ?page=1&page=2 into an array; we only ever want the first word.
const first = (value) => (Array.isArray(value) ? value[0] : value);

// text(value): a trimmed string, or '' for anything that is not text.
const text = (value) => (typeof first(value) === 'string' ? first(value).trim() : '');

// parseCostsQuery(query): ?page=2 -> { page: 2 }. Anything odd -> page 1. Never throws.
export function parseCostsQuery(query = {}) {
  const n = Number(text((query ?? {}).page));
  return { page: Number.isInteger(n) && n >= 1 && n <= MAX_PAGE ? n : 1 };
}

// parseSaveCostsBody(body): checks the whole save request. Returns { ok:true, items, backfill } or { ok:false, details }.
// details is { "items.0.costCents": "message" } so the web page (and you, reading the 400) can see exactly which row is wrong.
export function parseSaveCostsBody(body) {
  const details = {};
  const raw = body && typeof body === 'object' ? body : {};

  // backfill: true means "also fill in my past sales". Only a real boolean is accepted (a string "true" is a bug on the caller's side).
  let backfill = false;
  if (raw.backfill !== undefined) {
    if (typeof raw.backfill === 'boolean') backfill = raw.backfill;
    else details.backfill = 'Use true or false';
  }

  const list = raw.items;
  if (!Array.isArray(list) || list.length < 1 || list.length > MAX_SAVE_ITEMS) {
    details.items = `Send between 1 and ${MAX_SAVE_ITEMS} products`;
    return { ok: false, details };
  }

  const items = [];
  const seen = new Set();
  list.forEach((entry, i) => {
    const name = entry && typeof entry.name === 'string' ? entry.name.trim() : '';
    if (name.length < 1 || name.length > MAX_NAME) {
      details[`items.${i}.name`] = `Name must be 1 to ${MAX_NAME} characters`;
      return;
    }
    const cost = entry.costCents;
    if (!Number.isInteger(cost) || cost < 0 || cost > MAX_COST_CENTS) {
      details[`items.${i}.costCents`] = `Cost must be a whole number of cents from 0 to ${MAX_COST_CENTS}`;
      return;
    }
    if (seen.has(name)) {
      details[`items.${i}.name`] = 'This product is listed twice';
      return;
    }
    seen.add(name);
    items.push({ name, costCents: cost });
  });

  if (Object.keys(details).length > 0) return { ok: false, details };
  return { ok: true, items, backfill };
}
