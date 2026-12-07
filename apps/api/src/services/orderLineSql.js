/**
 * FILE: apps/api/src/services/orderLineSql.js   (Week 31 Day 1, Sales page: shared SQL pieces)
 *
 * RELATED FILES:
 *  - apps/api/docs/src/services/orderLineSql.md : the guide for this file.
 *  - apps/api/src/services/today.service.js : uses all four pieces (moved here from that file, nothing changed in how they work).
 *  - apps/api/src/services/salesProducts.service.js : uses them for the Sales products table.
 *  - apps/api/tests/orderLineSql.test.js : checks the pieces.
 *
 * WHY THIS FILE EXISTS: the Today page and the Sales products table both need "the Nairobi day of a time", "a bag of bound query
 *      values" and "the category of an order line". Before, these lived inside today.service.js. Two copies would drift apart.
 * WHY IMPORTANT: DRY and safety. The category rule decides which products an owner sees when she filters by category; the bag
 *      keeps every typed word out of the SQL text.
 * DANGER: change a piece here and BOTH Today and Sales change. If bag() hands out wrong $n numbers, a query fails or, worse, binds
 *      the wrong value. Never put a visitor's text into LINE_CATEGORY or categoryCondition: only bound values (bag.add) go in.
 * WHAT IT SOLVES: "Kitenge dress" sold from the phone has no size, but the shop has a product with that name, so its category is
 *      still found, the same way on Today and on Sales.
 *
 * SYSTEM DESIGN: layer = service helper (pure strings and a tiny counter, no database call). Flow: today.service / salesProducts.service
 *      -> [orderLineSql pieces] -> SQL text + bound values -> Postgres (RLS). In: a column name, a value or a slug. Out: SQL text.
 *      Never: runs a query, reads the clock, or knows about HTTP. One shop or 10,000: no cost, they are plain strings.
 * SYSTEM DESIGN PRINCIPLE: DRY (one place for the rule), single source of truth, parameterised queries (bag), functional core.
 * RULES: 1) bag().add returns $1, $2... in the order values were added. 2) LINE_CATEGORY needs the order line aliased oi and
 *      defines lv, lp, lc. 3) categoryCondition('none') means no category or an unknown product.
 * DECISIONS: a size's product wins; otherwise the oldest live product with the same saved name. Orders store the product NAME,
 *      not an id, so the name fallback is the only way to find a category for phone sales.
 * WHERE USED: today.service.js and salesProducts.service.js. TRADEOFFS: two products with the same name are treated as one (the
 *      oldest). Change when order lines get a product id.
 *
 * HOW TO USE:
 *   const b = bag();
 *   const sql = `SELECT ... FROM order_items oi ${LINE_CATEGORY} WHERE ${categoryCondition(b, 'shoes')}`;
 *   await db.query(sql, b.list);
 * REUSE IN FUTURE PROJECTS: a salon app reporting by service category: copy bag and the join, rename the tables.
 *      A school fee app: "fee line -> fee category" is the same shape. Checklist: this file, its test, the callers.
 * WHEN SOMETHING GOES WRONG: "bind message supplies N parameters" -> a bag was reused for two queries (make one bag per query).
 *      A product shows under No category although it has one -> its name on the order line differs from the product name.
 *
 * EXPLAINED PIECE BY PIECE: localDate (Nairobi day), bag (numbered values), LINE_CATEGORY (the join), categoryCondition (the test).
 */

// localDate(column): the Nairobi calendar day of a time. Real life: "today" means today in Nairobi, not in UTC.
export const localDate = (column) => `(${column} AT TIME ZONE 'Africa/Nairobi')::date`;

// bag(): collects the bound values of ONE query and hands out their $n names in order.
// Real life: const b = bag(); b.add('%mary%') returns '$1'; b.list is ['%mary%'] and goes to db.query as the values.
export function bag() {
  const list = [];
  return { list, add(value) { list.push(value); return `$${list.length}`; } };
}

// LINE_CATEGORY: joins an order line (alias oi) to its category (alias lc): through its size's product when the size is known,
// otherwise through the product with the same saved name. Real life: "Kitenge dress" sold from the phone has no size, but the
// shop has a product called Kitenge dress, so its category is found.
export const LINE_CATEGORY = `
         LEFT JOIN product_variants lv ON lv.id = oi.variant_id
         LEFT JOIN products lp ON lp.id = COALESCE(
                  lv.product_id,
                  (SELECT px.id FROM products px
                    WHERE px.name = oi.product_name AND px.deleted_at IS NULL
                    ORDER BY px.created_at LIMIT 1))
         LEFT JOIN categories lc ON lc.id = lp.category_id`;

// categoryCondition(b, slug): "none" = no category; otherwise the category's slug (bound).
export const categoryCondition = (b, slug) => (slug === 'none' ? 'lc.id IS NULL' : `lc.slug = ${b.add(slug)}`);
