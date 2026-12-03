// =============================================================================
// FILE: apps/api/src/services/productFilters.js   (Week 30 Day 3, Products page, step 1)
// =============================================================================
//
// RELATED FILES
//   Guide:        apps/api/docs/src/services/productFilters.md
//   Used by:      apps/api/src/controllers/products.controller.js (the list, and the counts)
//   Shares rules: apps/api/src/services/productCounts.service.js (same stock words and SQL)
//   Stock line:   apps/api/src/services/stockSummary.service.js (the per-product stock label)
//   Stock limit:  apps/api/src/utils/stockLabel.js (LOW_STOCK_AT, the "running low" line)
//   Tested by:    apps/api/tests/productFilters.test.js (rules),
//                 apps/api/tests/products.listing.test.js (with the database),
//                 apps/api/tests/isolation/products.listing.cross-tenant.test.js (two shops)
//   Database:     sql/migrations/037_product_marketplace_flag.sql (list_in_marketplace)
//
// WHY THIS FILE EXISTS
//   The owner's Products page can now be narrowed down: only what buyers can see, only
//   what is hidden, only what is on the marketplace, only what is low or sold out or not
//   counted, and a search by name or code. This file is the ONE place that decides what
//   those words mean: it checks what the browser sent and holds the SQL pieces.
//
// WHY IMPORTANT
//   The filter pills on the page show a number ("Low stock 3"), and the list behind each
//   pill must show exactly 3. That only stays true if the counts and the list use the very
//   same rules, so both import them from here.
//
// DANGER
//   1. Every value goes into the query as a PARAMETER ($4, $5 ...), never glued into the
//      SQL text. A search word like  '; DROP TABLE products; --  must stay plain text.
//   2. The search word has % and _ escaped. Without that, a search for "50%" would match
//      everything and a search for "_" would match every name.
//   3. Change the meaning of "low" or "sold out" here, in ONE place, and the list and the
//      counts agree. If you copy the rule somewhere else, they will drift apart.
//
// WHAT IT SOLVES
//   "Show me what I need to restock" and "find the blouse" without opening each product.
//   Real life: Wanjiru has 60 products. She taps "Sold out" and sees only those 2.
//
// SYSTEM DESIGN
//   Layer: service (pure rules + SQL pieces; no database calls in this file). Flow:
//     Phone -> Products page -> GET /v1/products?show=hidden&stock=low&q=blouse
//       -> products.controller.js -> parseProductFilters()   <- THIS FILE
//       -> SQL built from FILTER_SQL + STOCK_TOTALS_JOIN     <- THIS FILE
//       -> Postgres (row level security keeps it to ONE shop)
//   Goes in: the query string (all text). Comes out: { ok:true, filters } or
//   { ok:false, details }. Must never: touch the database, or decide who may see which
//   shop (row level security does that). Layers depending on it: the list and the counts
//   handlers; a change in the words would also change what the web page sends.
//   Scale: the stock join is computed per shop (row level security limits it), so 10,000
//   shops cost the same per request as 1. Bad input gets a 400 with the field named.
//   Two requests at once: reads only, no conflict.
//
// SYSTEM DESIGN PRINCIPLE
//   Functional core, imperative shell: parseProductFilters is a pure function (same input,
//   same output, no side effects) so it is tested without a database. DRY and single source
//   of truth: the words and the SQL live here once. Defence in depth: the parser narrows
//   the words, the SQL uses parameters, and row level security isolates shops.
//
// RULES
//   1. show:        'visible' (status active) or 'hidden' (draft or archived).
//   2. marketplace: 'yes' or 'no'.
//   3. stock:       'low' (1 to LOW_STOCK_AT in total), 'out' (0 in total, rows exist) or
//                   'none' (no stock rows at all, meaning "stock not counted").
//   4. q:           trimmed, at most 60 letters, empty means no search.
//   5. A word that is not in the list is a 400 naming the field, never ignored silently.
//
// WHY IT IS USED
//   products.controller.js calls it in listProducts and getProductCounts.
//
// PRACTICAL EXAMPLE
//   GET /v1/products?show=visible&stock=low  ->  { ok:true, filters:{ show:'visible',
//   marketplace:null, stock:'low', q:null } }.   GET ...?stock=empty  ->  { ok:false,
//   details:{ stock:'Use low, out or none' } }.
//
// DECISIONS
//   - Hidden = draft OR archived. Rejected: separate pills for each; the owner only needs
//     "buyers can see it" or "buyers cannot".
//   - low/out/none are judged on the TOTAL across sizes, the same as countStockAttention
//     and the public "Only N left" label. Rejected: "any one size is low", it would make
//     the pill disagree with the dashboard card.
//   - Unknown words are refused (400), not ignored, so a typo in the web app shows up in
//     testing instead of silently showing everything.
//
// WHERE USED
//   products.controller.js (list + counts), tests.
//
// TRADEOFFS
//   + One rule, tested alone. - ILIKE '%word%' cannot use an index; fine for one shop's
//     few hundred products. For a marketplace-wide search a trigram index would be needed.
//
// HOW TO USE
//   const r = parseProductFilters(req.query);
//   if (!r.ok) return res.status(400).json({ data:null, error:{ code:'validation',
//     message:'Request validation failed', details:r.details } });
//   const f = r.filters;
//   db.query(`SELECT ... FROM products p ${STOCK_TOTALS_JOIN} WHERE ... ${FILTER_SQL}`,
//     [ ...yourOwn, f.show, f.marketplace, f.stock, likePattern(f.q), LOW_STOCK_AT ]);
//   (Parameters $4 to $8 are reserved for this file's SQL. Yours must be $1 to $3.)
//
// REUSE IN FUTURE PROJECTS
//   (a) A salon app: filter services by "online booking on/off", "needs a deposit" and a
//       name search. Copy parseProductFilters, rename the three words and the table.
//   (b) A farm produce marketplace: filter crops by "in season", "sold out", "organic".
//       Same shape: a tiny allowed-words table per filter.
//   Checklist: copy this file and its test, rename the fields, keep the escaping and the
//   parameters; first test to run: node --experimental-vm-modules ... productFilters.
//   Rahisisha-specific: LOW_STOCK_AT and the hidden = not active rule. General: the rest.
//
// WHEN SOMETHING GOES WRONG
//   - The page shows "Low stock 3" but the list has 2: someone copied the low rule into
//     another query. Make it import from here.
//   - A search for "50%" returns everything: likePattern lost its escaping.
//   - Everything comes back 400 after a web change: the web sends a word not in the lists
//     below. Compare with SHOW_WORDS / MARKETPLACE_WORDS / STOCK_WORDS.
//   - A SQL error about "$6": the controller passed fewer than 8 parameters.
// =============================================================================

// EXPLAINED PIECE BY PIECE
//   1. The three word lists = the allowed answers, like the choices on a menu.
//   2. parseProductFilters = a clerk checking the order slip: right words, tidy search.
//   3. likePattern = wrapping the search word so it matches "anywhere in the name".
//   4. STOCK_TOTALS_JOIN = a small table "total stock per product" glued to each product.
//   5. FILTER_SQL = the conditions, each one "skip me unless asked".

// The words the browser may send. One list per filter, so a new word is one edit here.
// Real life: the choices printed on the order slip. Anything else is not a valid order.
export const SHOW_WORDS = ['visible', 'hidden'];
export const MARKETPLACE_WORDS = ['yes', 'no'];
export const STOCK_WORDS = ['low', 'out', 'none'];

// (Day 5) The order of the owner's list. Newest first is the default, so a product you just added is on top.
// Real life: the same stack of product cards, turned upside down.
export const SORT_WORDS = ['newest', 'oldest'];
export const DEFAULT_SORT = 'newest';

// SORT_SQL: for each allowed sort word, the two SQL pieces that must change together.
//   cursor = "start after the last product seen". The cursor stays the last product's id (a plain uuid, as
//            before). The subquery looks up that product's date, so (date, id) is compared as a PAIR. The id breaks
//            ties when two products share a second, so Load more never skips or repeats a product.
//   order  = the matching ORDER BY (same direction as the comparison).
// Only these fixed strings are ever put into the query. The caller's word picks a key, it is never pasted in,
// so there is no SQL injection. If the cursor product does not exist the page is empty (a bad bookmark).
// Real life: "continue the pile from the card you marked", in either direction.
export const SORT_SQL = {
  newest: {
    cursor: `AND ($1::uuid IS NULL OR (p.created_at, p.id) < (SELECT cp.created_at, cp.id FROM products cp WHERE cp.id = $1::uuid))`,
    order:  `ORDER BY p.created_at DESC, p.id DESC`,
  },
  oldest: {
    cursor: `AND ($1::uuid IS NULL OR (p.created_at, p.id) > (SELECT cp.created_at, cp.id FROM products cp WHERE cp.id = $1::uuid))`,
    order:  `ORDER BY p.created_at ASC, p.id ASC`,
  },
};

// The longest search the owner may type. A cap stops a huge string reaching the database.
export const MAX_SEARCH_LENGTH = 60;

// pick(value, allowed): turns one query value into null (not asked), the word (valid) or
// undefined (asked, but not an allowed word).
// Real life: a clerk who sees a blank line (skip), a valid choice (use it) or nonsense (refuse).
function pick(value, allowed) {
  // Missing or empty means "no filter on this one".
  if (value === undefined || value === '') return null;
  // Express gives an array when ?show=a&show=b is sent. Treat that as nonsense, not as a word.
  if (typeof value !== 'string') return undefined;
  return allowed.includes(value) ? value : undefined;
}

// parseProductFilters(query): checks the four filter words of the owner's list.
//   query = req.query (an object of strings).
//   Returns { ok:true, filters:{ show, marketplace, stock, q } } with null for "not asked",
//        or { ok:false, details:{ field: message } } naming every bad field.
// Real life: ?show=hidden&q=blouse  ->  show 'hidden', q 'blouse', the rest null.
export function parseProductFilters(query = {}) {
  const details = {};

  const show = pick(query.show, SHOW_WORDS);
  if (show === undefined) details.show = 'Use visible or hidden';

  const marketplace = pick(query.marketplace, MARKETPLACE_WORDS);
  if (marketplace === undefined) details.marketplace = 'Use yes or no';

  const stock = pick(query.stock, STOCK_WORDS);
  if (stock === undefined) details.stock = 'Use low, out or none';

  // (Day 5) sort: missing or empty = newest first. Any other word is a 400.
  const sortWord = pick(query.sort, SORT_WORDS);
  if (sortWord === undefined) details.sort = 'Use newest or oldest';
  const sort = sortWord ?? DEFAULT_SORT;

  // The search word: a string, trimmed, not too long. Empty after trimming = no search.
  let q = null;
  if (query.q !== undefined) {
    if (typeof query.q !== 'string') {
      details.q = 'Search must be text';
    } else {
      const word = query.q.trim();
      if (word.length > MAX_SEARCH_LENGTH) details.q = `Search is at most ${MAX_SEARCH_LENGTH} letters`;
      else if (word !== '') q = word;
    }
  }

  if (Object.keys(details).length > 0) return { ok: false, details };
  return { ok: true, filters: { show, marketplace, stock, q, sort } };
}

// likePattern(q): the text handed to ILIKE. null stays null (no search).
//   Escapes backslash, % and _ first, then wraps with % on both sides.
// Real life: the owner types  50%  and means the three letters "50%", not "anything".
export function likePattern(q) {
  if (q === null || q === undefined) return null;
  return `%${q.replace(/[\\%_]/g, (ch) => `\\${ch}`)}%`;
}

// STOCK_TOTALS_JOIN: glues "how many in total" to each product (alias s).
//   A product with no stock rows gets no match, so s.product_id is NULL ("not counted").
//   Negative numbers count as 0, the same as stockSummary.service.js.
// Real life: a stocktake sheet with one total line per product, stapled to the product card.
export const STOCK_TOTALS_JOIN = `
  LEFT JOIN (
    SELECT product_id, SUM(GREATEST(stock, 0)) AS total
      FROM product_variants
     WHERE deleted_at IS NULL
     GROUP BY product_id
  ) s ON s.product_id = p.id`;

// FILTER_SQL: the four conditions. Each one is "true unless that filter was asked".
//   $4 show  $5 marketplace  $6 stock  $7 search pattern  $8 the low line (LOW_STOCK_AT)
// Real life: four optional sieves; a null parameter lets everything through.
export const FILTER_SQL = `
       AND ($4::text IS NULL
            OR ($4 = 'visible' AND p.status = 'active')
            OR ($4 = 'hidden'  AND p.status <> 'active'))
       AND ($5::text IS NULL
            OR ($5 = 'yes' AND p.list_in_marketplace)
            OR ($5 = 'no'  AND NOT p.list_in_marketplace))
       AND ($6::text IS NULL
            OR ($6 = 'none' AND s.product_id IS NULL)
            OR ($6 = 'out'  AND s.total <= 0)
            OR ($6 = 'low'  AND s.total > 0 AND s.total <= $8::int))
       AND ($7::text IS NULL OR p.name ILIKE $7 OR p.sku ILIKE $7)`;
