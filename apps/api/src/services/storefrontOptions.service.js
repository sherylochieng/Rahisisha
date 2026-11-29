// =============================================================================
// FILE: apps/api/src/services/storefrontOptions.service.js   (Week 30 Day 3, Batch 4c-2a)
// =============================================================================
//
// WHY THIS FILE EXISTS
//   The PUBLIC side of sizes and stock. When a shopper opens a shop page, each product
//   needs to say "I come in S, M, L" and whether each one is "In stock", "Only 2 left" or
//   "Sold out". This file builds exactly that answer, and nothing more.
//
//   Why not reuse variants.service.js (the owner's one)? Because the two answers are for
//   different people. The OWNER may see exact numbers (stock: 5). A STRANGER must not.
//   Keeping them in two files means a stranger's answer can never "accidentally" include
//   the owner's numbers: the stock number is simply not copied into the public answer.
//
// WHY IMPORTANT
//   1. Privacy: "how many of each size a shop has" tells a competitor how well the shop
//      sells. We only reveal the number when it is 3 or fewer ("Only 2 left"), because
//      that helps the sale; above that we say "In stock" and stop.
//   2. Speed: a shop page shows up to dozens of products. We read ALL their sizes with
//      ONE database question, not one question per product.
//
// DANGER
//   1. NEVER add `stock` (the raw number) to the object returned for a stranger. The
//      only number allowed out is `left`, and only when the label is "low". The unit test
//      "no raw stock key" fails the build if someone does.
//   2. Do not loop and query inside the loop (the "N+1 problem"). One query, always.
//   3. This reads through the shop-locked connection (req.db), so row level security
//      keeps one shop's products out of another shop's page even if an id is wrong.
//   4. Sold-out sizes are INCLUDED on purpose: the shop page shows them crossed out
//      ("Large: sold out"). Removed (soft-deleted) sizes are never included.
//
// WHAT IT SOLVES
//   "Give me, for these products, their option names, each size with its label, and one
//   overall label per product", in a shape a shop page can draw directly.
//
// SYSTEM DESIGN PRINCIPLE
//   Two ideas.
//   (a) "Functional core, imperative shell": shapePublicOptions() is a PURE function (rows
//       in, answer out, no database). readPublicOptions() is the thin shell that fetches
//       the rows and calls it. Pure functions are easy to test and impossible to break
//       with a slow or empty database.
//   (b) "Expose labels, hide facts": the public contract is the label, the facts stay
//       private. The label rule itself lives in utils/stockLabel.js, so it is defined
//       once for the whole system.
//
// RULES
//   1. A product with NO size rows is "not tracked": options names null, variants [],
//      overall label "in_stock" (so every product that exists today keeps working).
//   2. Each variant carries: id, option1_value, option2_value, price_cents (null = use the
//      product's own price), stock_label, and left (a number only when stock_label is
//      "low", otherwise null).
//   3. The overall product label comes from productStockLabel (sold out only when every
//      size is sold out; "low" when 3 or fewer are left in total).
//   4. Order of sizes = the order the owner saved them (oldest first).
//   5. Ask about many products in ONE call: readPublicOptions(db, [id1, id2, ...]).
//
// PRACTICAL EXAMPLE
//   Mama Njeri's wrap dress has S+Floral=3, S+Kitenge=0, M+Floral=5. The shopper's page
//   receives:
//     { option1_name:'Size', option2_name:'Pattern', stock_label:'in_stock',
//       variants:[
//         { id:'..', option1_value:'S', option2_value:'Floral',  price_cents:null, stock_label:'low',      left:3 },
//         { id:'..', option1_value:'S', option2_value:'Kitenge', price_cents:null, stock_label:'sold_out', left:null },
//         { id:'..', option1_value:'M', option2_value:'Floral',  price_cents:null, stock_label:'in_stock', left:null } ] }
//   The shopper sees "S Floral: Only 3 left", "S Kitenge: Sold out", "M Floral: In stock".
//   She never learns that M Floral actually has 5.
//
// DECISIONS (and what we rejected)
//   - Rejected: returning `stock` and letting the web hide it. Anything sent to the
//     browser is public, whatever the web app does with it.
//   - Rejected: one query per product (slow under load) and a query for sizes inside the
//     products query as JSON (harder to read, harder to test). A LEFT JOIN returns flat
//     rows and a small pure function groups them: simple, and fast.
//   - `left` is shown only when "low": the sales nudge without giving away the stock.
//   - The variant id is public. It is a random UUID (not guessable, not secret) and
//     Batch 5 needs it so the shopper can say which size she is buying.
//
// WHERE USED
//   Next step (4c-2b): controllers/storefront.controller.js attaches the result to each
//   product in the public shop answer. Later: the marketplace read function reuses
//   shapePublicOptions so the same rule applies there.
//
// TRADEOFFS
//   + Fast (one query), private (labels only), easy to test (pure core).
//   - A shop page gets slightly more data per product. Worth it: no second request.
//   - A stranger can still guess "at most 3 left" from "Only 3 left". That is the
//     intended nudge, not a leak.
//
// HOW TO USE
//   import { readPublicOptions } from '../services/storefrontOptions.service.js';
//   const options = await readPublicOptions(req.db, products.map((p) => p.id));
//   const mine = options.get(product.id);   // undefined when the product is not this shop's
//
// =============================================================================

// PIECE BY PIECE (read the code below with this map)
//   shapePublicOptions = THE PACKER: takes the flat rows from the database and packs one
//                        tidy parcel per product. No database inside.
//   readPublicOptions  = THE SHOPPER WITH A LIST: asks the database for everything on the
//                        list in one trip, then hands the rows to the packer.

// The shared rule for "sold out", "low", "in stock". We import it instead of re-writing
// it, so a change to the rule (for example "low" becomes 5) applies here automatically.
import { stockLabel, productStockLabel } from '../utils/stockLabel.js';
// (Batch 2, Week 30 Day 3) HELD_QTY_SQL = "how many of this size are being held for shoppers who
// are paying right now". The public page shows stock MINUS that, so while Wanjiru is paying for the
// last dress, Achieng sees "Sold out". One definition, in the stock service, used here.
import { HELD_QTY_SQL } from './stockReservation.service.js';

// -----------------------------------------------------------------------------
// shapePublicOptions(rows)  (PURE: rows in, answer out)
//
//   rows = what the database returned, one row per (product, size). A product with no
//          sizes appears ONCE with variant_id = null (that is what a LEFT JOIN does).
//          Example rows for two products:
//            { product_id:'p1', option1_name:'Size', option2_name:null, variant_id:'v1',
//              option1_value:'M', option2_value:null, price_cents:null, stock:5 }
//            { product_id:'p2', option1_name:null,   option2_name:null, variant_id:null, ... }
//
//   returns a Map: product id -> that product's public answer.
// -----------------------------------------------------------------------------
export function shapePublicOptions(rows) {
  // A scratch pad, one entry per product, filled while we walk the rows.
  // Real life: a table with one tray per product; we drop each size into its tray.
  // `stocks` collects the raw numbers ONLY so we can work out the product's overall
  // label. They are thrown away before we return: they never leave this function.
  const trays = new Map();

  // Walk every row once.
  for (const row of rows) {
    // Find this product's tray, or start a new one the first time we meet the product.
    let tray = trays.get(row.product_id);
    if (!tray) {
      tray = {
        option1_name: row.option1_name,   // for example "Size" (null if no options)
        option2_name: row.option2_name,   // for example "Pattern" (null if only one option)
        stocks: [],                       // private: used for the overall label, then dropped
        variants: [],                     // the public list of sizes
      };
      trays.set(row.product_id, tray);
    }

    // variant_id null = the LEFT JOIN found NO sizes for this product (stock not
    // tracked). The tray stays empty and we move on to the next row.
    if (row.variant_id === null) continue;

    // Work out THIS size's label from its private number, using the shared rule.
    const label = stockLabel(row.stock);

    // Remember the number privately (for the overall label below).
    tray.stocks.push(row.stock);

    // Add the PUBLIC version of this size. Look closely: there is NO `stock` key here.
    // The only number that can leave is `left`, and only when the label is "low".
    tray.variants.push({
      id: row.variant_id,
      option1_value: row.option1_value,
      option2_value: row.option2_value,
      price_cents: row.price_cents,                     // null = "same as the product's price"
      stock_label: label,
      left: label === 'low' ? row.stock : null,         // "Only 2 left" needs the 2; nothing else does
    });
  }

  // Build the final answer: copy only the public parts of every tray.
  const result = new Map();
  for (const [productId, tray] of trays) {
    result.set(productId, {
      option1_name: tray.option1_name,
      option2_name: tray.option2_name,
      // One label for the whole product, from the shared rule. An empty list of stocks
      // (no sizes) gives "in_stock": the product is simply not tracked.
      stock_label: productStockLabel(tray.stocks),
      variants: tray.variants,
      // tray.stocks is deliberately NOT copied: the raw numbers stay behind.
    });
  }
  return result;
}

// -----------------------------------------------------------------------------
// readPublicOptions(db, productIds)  (the thin database shell)
//
//   db         = the shop-locked connection (req.db). Row level security keeps other
//                shops' products out, even if a wrong id is in the list.
//   productIds = a list of product ids, for example the products on this shop page.
//
//   returns the same Map as shapePublicOptions.
// -----------------------------------------------------------------------------
export async function readPublicOptions(db, productIds) {
  // An empty list means an empty shop page: answer straight away, with no database trip.
  if (productIds.length === 0) return new Map();

  // ONE question for ALL the products (this avoids the "N+1" slowdown: 1 query instead
  // of one per product).
  //   - FROM products p LEFT JOIN product_variants v: every product is listed even when it
  //     has no sizes (then the v.* columns are null).
  //   - the join condition "v.deleted_at IS NULL" leaves removed sizes out. It sits in the
  //     JOIN (not the WHERE) so a product whose sizes were all removed still appears.
  //   - p.id = ANY($1::uuid[]): "is the id in my list". $1 is the whole list as one value.
  //   - p.deleted_at IS NULL: a removed product is not shown.
  //   - ORDER BY p.id, v.created_at, v.id: sizes come back in the order the owner saved
  //     them, so every visit shows the same order.
  const { rows } = await db.query(
    `SELECT p.id AS product_id, p.option1_name, p.option2_name,
            v.id AS variant_id, v.option1_value, v.option2_value,
            v.price_cents,
            -- (Batch 2) what a shopper can still buy = stock minus other shoppers' live holds.
            -- GREATEST(..., 0) so it is never negative. Same column name, so nothing else changes.
            -- A product with NO sizes has v.* = NULL: keep NULL (stock not tracked). GREATEST would
            -- turn NULL into 0 and make every uncounted product look sold out.
            CASE WHEN v.id IS NULL THEN NULL
                 ELSE GREATEST(v.stock - ${HELD_QTY_SQL}, 0) END AS stock
       FROM products p
       LEFT JOIN product_variants v
              ON v.product_id = p.id AND v.deleted_at IS NULL
      WHERE p.id = ANY($1::uuid[]) AND p.deleted_at IS NULL
      ORDER BY p.id, v.created_at, v.id`,
    [productIds]
  );

  // Hand the flat rows to the packer.
  return shapePublicOptions(rows);
}
