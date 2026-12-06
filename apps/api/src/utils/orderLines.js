// =============================================================================
// FILE: apps/api/src/utils/orderLines.js   (Week 30 Day 3, Batch 2: safe stock at payment)
// =============================================================================
//
// UPDATE (Week 30 Day 7, Batch C2): costForLine(variant) and the costCents field on every line: the size cost copied at the moment of the sale
// (null when not set; never 0). checkout.controller.js saves it in order_items.cost_cents. Tests: tests/orderLines.test.js (28 to 31).
//
// RELATED FILES
//   explained in : apps/api/docs/src/utils/orderLines.md
//   used by      : apps/api/src/controllers/checkout.controller.js (turns the basket into lines)
//                  apps/api/src/services/stockReservation.service.js (reads line.variantId)
//                  apps/api/src/services/checkoutStock.service.js (checkLinesStock)
//   mirrors      : apps/web/src/lib/cart.js (lineKey: the SAME key rule, so the website can
//                  match an error to the right basket row)
//   tested by    : apps/api/tests/orderLines.test.js
//   decision     : capstone/adr/ADR-0004-safe-stock-at-payment.md
//
// WHY THIS FILE EXISTS
//   The basket the shopper sends is only "which product, which size, how many". Before
//   any money or stock is touched, the server must turn that into trusted ORDER LINES:
//   the real size, the real price, the real name. This file is that translation, as
//   plain rules with no database in them.
//
// WHY IMPORTANT
//   This is where three rules of Batch 2 live in ONE place:
//   (1) a product with named sizes REQUIRES a size;
//   (2) the price is the size's own price, otherwise the product price;
//   (3) two entries for the same size are added together.
//   Checkout, the pay step and (later) the marketplace all use these rules.
//
// DANGER (what breaks without it)
//   Each caller would decide for itself. One would forget to require a size (an order
//   with no size to pack), another would use the product price for an XL that costs more,
//   and the shop would lose money or pack the wrong thing, with no error anywhere.
//
// WHAT IT SOLVES
//   resolveOrderLines(items, productsById, variants) ->
//     { lines: [{ key, productId, variantId, sized, name, variantLabel, quantity,
//                 unitPriceCents }],
//       problems: [{ key, productId, name, reason }] }
//   Example: the shopper sends [{ dress, M, 1 }, { dress, M, 1 }, { mug, qty 2 }].
//   Lines: dress M x2 at the M price, mug x2. No problems.
//
// SYSTEM DESIGN
//   Layer: utils (pure functional core; no database, no Express).
//     browser basket -> checkout.controller (shell: reads products and sizes)
//         -> resolveOrderLines (core: decides)  -> stock check -> hold -> order rows
//   Takes: the shopper's items, the products read from the database, the live size rows.
//   Returns: trusted lines, plus a list of problems to show the shopper.
//   Must never: query the database, read the price from the shopper, or throw on bad input.
//
// SYSTEM DESIGN PRINCIPLE
//   Functional core, imperative shell. Server-side authority (never trust the browser's
//   price or size name). Single source of truth for line keys and prices. DRY: one
//   place for "what is this line called and what does it cost".
//
// RULES
//   1. A product with at least one NAMED size (option1_value present) needs variantId.
//      Missing -> problem 'pick_size'. Not one of its sizes -> 'unknown_size'.
//   2. A product with NO size rows is "stock not tracked": it becomes a line with
//      variantId null (never treated as zero stock).
//   3. A product whose only size row has no name (just a stock number) is tracked but
//      not "sized": the shopper never chooses; the line uses that row automatically.
//   4. key = productId when the line is not sized, else productId:variantId. This is the
//      same rule as lineKey() in apps/web/src/lib/cart.js, so error messages can be
//      matched to basket rows on the website.
//   5. Lines with the same key are added together; more than 50 of one line is a problem
//      'too_many' (the same limit the server has always had).
//   6. unitPriceCents = the size's own price_cents when it has one, else the product's.
//
// WHY IT IS USED
//   Checkout calls it right after reading products and sizes from the database.
//   Without it the controller would carry all these rules inline and the marketplace
//   would have to copy them.
//
// PRACTICAL EXAMPLE
//   Dress: base KES 2,500; size XL has its own price KES 2,800.
//   Shopper sends { dress, variantId: XL, quantity: 1 }
//   -> line { key 'dress:XL-id', unitPriceCents: 280000, variantLabel: 'XL' }.
//   Shopper sends { dress } with no size -> problem { reason: 'pick_size' }.
//
// DECISIONS
//   - Rejected: letting the server pick a default size when none is sent. A guess means
//     the wrong size is packed. We refuse and ask the shopper to choose.
//   - Rejected: reading the price from the shopper. Only the server knows the price.
//   - Kept: old baskets without sizes still work for products that have no named sizes.
//
// WHERE USED
//   checkout.controller.js (createCheckout); later the marketplace checkout.
//
// TRADEOFFS
//   + Easy to test with plain objects; one place for the rules. - The controller still
//     has to read products and sizes first (that is the imperative shell's job).
//
// HOW TO USE
//   const { lines, problems } = resolveOrderLines(items, productsById, variants);
//   if (problems.length) return fail(res, 400, 'validation', '...', lineProblemDetails(problems));
//   const total = totalCents(lines);
//
// REUSE IN FUTURE PROJECTS
//   (a) A restaurant ordering app: a dish with "small/medium/large" sizes each with its
//       own price, same rules. (b) A farm produce marketplace: a product sold in "1 kg /
//       5 kg / sack" with different prices. Copy the file, rename "size" to your option
//       name, keep the key rule and the "price on the option, else the base" rule.
//   Specific to Rahisisha: cents as whole integers, the 50-per-line limit. General: the rest.
//   First test to run: tests/orderLines.test.js.
//
// WHEN SOMETHING GOES WRONG
//   - Symptom: shopper sees "choose a size" but the page had a size selected. Cause: the
//     website sent no variantId (old cached page). Look at: the request body in the
//     browser network tab. Fix: refresh the page; check cart.js toCheckoutItems.
//   - Symptom: an XL is charged the base price. Cause: the size row's price_cents is
//     NULL (the owner left it empty). That is by design: empty means "use the base price".
// =============================================================================

// EXPLAINED PIECE BY PIECE
//   MAX_LINE_QUANTITY   = the 50-per-line limit, named once.
//   lineKey             = the name tag of a line (product, or product:size).
//   hasNamedSize        = "does this size row have a name like M?".
//   variantLabel        = the words for a size: "M" or "M Floral".
//   priceForLine        = the size price, or else the product price.
//   displayName         = "Dress, M" for messages.
//   resolveOrderLines   = the main translation from basket to trusted lines.
//   totalCents          = add the lines up.
//   lineProblemDetails  = turn problems into one short sentence per line.

// The most of one line a shopper may buy at once. Same limit as before; named here once.
export const MAX_LINE_QUANTITY = 50;

// lineKey(productId, variantId)
//   The name tag of a basket line. Without a size it is just the product id, so baskets
//   saved before sizes existed still match. With a size: "product:size".
//   Real life: a hanger tag that says "Dress" or "Dress, M".
export function lineKey(productId, variantId) {
  return variantId ? `${productId}:${variantId}` : productId;
}

// hasNamedSize(variant) -> true when the size row has a real name ("M"), not just stock.
// A row with no name is the "plain stock number" case: the shopper never chooses it.
export function hasNamedSize(variant) {
  return typeof variant?.option1_value === 'string' && variant.option1_value.trim() !== '';
}

// variantLabel(variant) -> "M" or "M Floral" or "" (no size). Same words as sizeLabel()
// on the website, so the shopper sees the same text on the page and on the receipt.
export function variantLabel(variant) {
  if (!variant) return '';
  return [variant.option1_value, variant.option2_value]
    .filter((part) => typeof part === 'string' && part.trim() !== '')
    .join(' ');
}

// priceForLine(product, variant) -> whole cents.
//   A size with its own price wins. An empty size price (NULL) means "use the product's".
//   Number.isInteger guards against a string or decimal sneaking in.
//   Real life: the XL tag says KES 2,800; the other sizes have no tag so the shelf price
//   of KES 2,500 applies.
export function priceForLine(product, variant) {
  return variant && Number.isInteger(variant.price_cents)
    ? variant.price_cents
    : product.price_cents;
}

// costForLine(variant) -> whole cents, or null when the shop has not set a cost for that size.
//   (Week 30 Day 7, C2) Saved on the order line at the moment of the sale, so profit reports keep using the cost the shop had THEN
//   even if the cost is changed later. Real life: a dress cost KES 700 in May and KES 800 in June; May's orders still say 700.
//   Number.isInteger guards against a string or decimal sneaking in; no size row (stock not tracked) has no cost.
export function costForLine(variant) {
  return variant && Number.isInteger(variant.cost_cents) ? variant.cost_cents : null;
}

// displayName(line) -> "Ankara dress, M" or "Ankara dress". Used in messages and receipts.
export function displayName(line) {
  return line.variantLabel ? `${line.name}, ${line.variantLabel}` : line.name;
}

// resolveOrderLines(items, productsById, variants)
//   items        : [{ productId, variantId?, quantity }] exactly as the shopper sent
//   productsById : { [productId]: { id, name, price_cents } } read from the database
//   variants     : [{ id, product_id, option1_value, option2_value, price_cents, cost_cents?, stock }]
//                  the live (not removed) size rows of those products
// Returns { lines, problems }. Never throws.
export function resolveOrderLines(items, productsById, variants) {
  const problems = [];
  const merged = new Map(); // key -> line (so two entries of one size add together)

  for (const item of items) {
    const product = productsById[item.productId];
    // The caller already refused unknown or hidden products. If one slips through, skip it
    // rather than crash: the money code downstream re-checks everything.
    if (!product) continue;

    // The size rows of THIS product, and which of them have real names.
    const live = variants.filter((v) => v.product_id === item.productId);
    const named = live.filter(hasNamedSize);

    let variant = null; // the size row this line uses (null = stock not tracked)
    let sized = false;  // true only when the SHOPPER chose a named size

    if (named.length > 0) {
      // RULE 1: named sizes exist, so a size is required.
      if (!item.variantId) {
        problems.push({ key: item.productId, productId: item.productId, name: product.name, reason: 'pick_size' });
        continue;
      }
      variant = named.find((v) => v.id === item.variantId) ?? null;
      if (!variant) {
        problems.push({ key: lineKey(item.productId, item.variantId), productId: item.productId, name: product.name, reason: 'unknown_size' });
        continue;
      }
      sized = true;
    } else if (live.length > 0) {
      // RULE 3: one nameless row = a plain stock number. Use it automatically.
      variant = live[0];
      if (item.variantId && item.variantId !== variant.id) {
        problems.push({ key: lineKey(item.productId, item.variantId), productId: item.productId, name: product.name, reason: 'unknown_size' });
        continue;
      }
    } else if (item.variantId) {
      // RULE 2 with a size nobody can have: the product has no sizes at all.
      problems.push({ key: lineKey(item.productId, item.variantId), productId: item.productId, name: product.name, reason: 'unknown_size' });
      continue;
    }

    // RULE 4: the key. Only a chosen named size makes it "product:size".
    const key = lineKey(item.productId, sized ? variant.id : null);

    // RULE 5: the same line twice is one line with the quantities added.
    const existing = merged.get(key);
    if (existing) {
      existing.quantity += item.quantity;
    } else {
      merged.set(key, {
        key,
        productId: item.productId,
        variantId: variant ? variant.id : null,
        sized,
        name: product.name,
        variantLabel: sized ? variantLabel(variant) : '',
        quantity: item.quantity,
        // RULE 6: the server decides the price, never the shopper.
        unitPriceCents: priceForLine(product, variant),
        // (Week 30 Day 7, C2) the cost snapshot, or null when it is not set.
        costCents: costForLine(variant),
      });
    }
  }

  // RULE 5 (limit): after adding, one line may still be at most 50.
  for (const line of merged.values()) {
    if (line.quantity > MAX_LINE_QUANTITY) {
      problems.push({ key: line.key, productId: line.productId, name: line.name, reason: 'too_many' });
    }
  }

  return { lines: [...merged.values()], problems };
}

// totalCents(lines) -> the order total in whole cents. One place for the sum, so checkout
// and any later screen cannot add it up two different ways.
export function totalCents(lines) {
  return lines.reduce((sum, line) => sum + line.unitPriceCents * line.quantity, 0);
}

// lineProblemDetails(problems) -> { [key]: "short sentence" }
//   The same shape the stock errors already use (one sentence per basket row), so the
//   website reads both with the same code. The key is the same as the basket row key.
export function lineProblemDetails(problems) {
  const details = {};
  for (const p of problems) {
    if (p.reason === 'pick_size') details[p.key] = `${p.name}: choose a size`;
    else if (p.reason === 'unknown_size') details[p.key] = `${p.name}: that size is no longer available`;
    else details[p.key] = `${p.name}: you can buy at most ${MAX_LINE_QUANTITY} at a time`;
  }
  return details;
}

// lineProblemMessage(problems) -> the one sentence shown above the per-row details.
//   Missing or unknown sizes ask the shopper to choose; otherwise it is the limit message.
export function lineProblemMessage(problems) {
  return problems.some((p) => p.reason === 'pick_size' || p.reason === 'unknown_size')
    ? 'Please choose a size for each item'
    : `You can buy at most ${MAX_LINE_QUANTITY} of one item at a time`;
}
