// =============================================================================
// FILE: apps/api/tests/orderLines.test.js   (Week 30 Day 3, Batch 2: safe stock at payment)
// =============================================================================
//
// RELATED FILES
//   explained in : apps/api/docs/tests/orderLines.test.md
//   tests        : apps/api/src/utils/orderLines.js, apps/api/src/utils/orderSource.js,
//                  apps/api/src/services/checkoutStock.service.js (checkLinesStock)
//   mirrors      : apps/web/tests/cart.test.mjs (the web side of the same line key)
//   decision     : capstone/adr/ADR-0004-safe-stock-at-payment.md
//
// WHY THIS FILE EXISTS
//   Pins the rules that turn a shopper's basket into trusted order lines: a size is
//   required, the price comes from the server, the same size adds together, and the
//   per-size stock check words its problems correctly.
//
// WHY IMPORTANT
//   These rules decide WHAT the shop packs and HOW MUCH the shopper pays.
//
// DANGER (what breaks without it)
//   A change could let an order through with no size, or charge the base price for an
//   XL that costs more, with nothing else failing.
//
// WHAT IT SOLVES
//   Checks of lineKey, variantLabel, priceForLine, resolveOrderLines, totalCents,
//   lineProblemDetails, normalizeOrderSource and checkLinesStock.
//
// SYSTEM DESIGN
//   Layer: unit test of pure functions (no database). Plain objects in, plain objects out.
//
// SYSTEM DESIGN PRINCIPLE
//   Functional core: test the decisions without the database, in milliseconds.
//
// RULES
//   One behaviour per test, named like a sentence. Fixtures are small hand-made objects.
//
// WHY IT IS USED
//   It guards the rules in orderLines.js, which checkout and later the marketplace share.
//
// PRACTICAL EXAMPLE
//   A dress with sizes M (base price) and XL (KES 2,800): asking for XL must price 280000.
//
// DECISIONS
//   Fixtures (DRESS, SIZES) are shared constants at the top so every test shows the same
//   story: one dress, three sizes.
//
// WHERE USED
//   npm test in apps/api, and CI.
//
// TRADEOFFS
//   + Instant, no database. - Does not prove the controller calls these (checkout.holds.test.js does).
//
// HOW TO USE
//   cd apps/api ; npm test -- orderLines
//
// REUSE IN FUTURE PROJECTS
//   Any "basket to trusted lines" logic (restaurant menu sizes, produce weights): copy the
//   fixtures idea and the one-behaviour-per-test style.
//
// WHEN SOMETHING GOES WRONG
//   Read the failing test name as a sentence, then the REAL LIFE line above it.
// =============================================================================

// EXPLAINED PIECE BY PIECE
//   imports  = the pure functions under test.
//   DRESS... = the pretend products and sizes every test shares.
//   describe = one group per function.

import {
  MAX_LINE_QUANTITY,
  lineKey,
  hasNamedSize,
  variantLabel,
  priceForLine,
  costForLine,
  displayName,
  resolveOrderLines,
  totalCents,
  lineProblemDetails,
  lineProblemMessage,
} from '../src/utils/orderLines.js';
import { ORDER_SOURCES, DEFAULT_ORDER_SOURCE, normalizeOrderSource } from '../src/utils/orderSource.js';
import { checkLinesStock } from '../src/services/checkoutStock.service.js';

// WHAT THIS IS: one dress at KES 2,500 with three sizes. XL has its own price (KES 2,800);
// M and S have none, so they use the dress price. Prices are whole cents.
const DRESS = { id: 'p-dress', name: 'Ankara dress', price_cents: 250000 };
const MUG = { id: 'p-mug', name: 'Mug', price_cents: 50000 };
const SODA = { id: 'p-soda', name: 'Soda', price_cents: 8000 };
const PRODUCTS = { 'p-dress': DRESS, 'p-mug': MUG, 'p-soda': SODA };
const SIZES = [
  { id: 'v-m', product_id: 'p-dress', option1_value: 'M', option2_value: null, price_cents: null, stock: 2 },
  { id: 'v-xl', product_id: 'p-dress', option1_value: 'XL', option2_value: null, price_cents: 280000, stock: 3 },
  { id: 'v-s', product_id: 'p-dress', option1_value: 'S', option2_value: 'Floral', price_cents: null, stock: 0 },
  // The mug has ONE nameless row: "stock is counted but there is no size to choose".
  { id: 'v-mug', product_id: 'p-mug', option1_value: null, option2_value: null, price_cents: null, stock: 5 },
  // The soda has no size rows at all: "stock is not counted".
];

describe('line keys and labels', () => {
  // REAL LIFE: the hanger tag. No size: just the product, so old baskets still match.
  test('1. lineKey is the product id alone, or product:size', () => {
    expect(lineKey('p')).toBe('p');
    expect(lineKey('p', null)).toBe('p');
    expect(lineKey('p', 'v')).toBe('p:v');
  });

  // REAL LIFE: the website uses the same rule to match an error to the right basket row.
  test('2. hasNamedSize: only a real name counts', () => {
    expect(hasNamedSize({ option1_value: 'M' })).toBe(true);
    expect(hasNamedSize({ option1_value: '  ' })).toBe(false);
    expect(hasNamedSize({ option1_value: null })).toBe(false);
    expect(hasNamedSize(null)).toBe(false);
  });

  // REAL LIFE: the receipt says "M Floral", the same words as the product page.
  test('3. variantLabel joins the option values, or is empty', () => {
    expect(variantLabel({ option1_value: 'M' })).toBe('M');
    expect(variantLabel({ option1_value: 'S', option2_value: 'Floral' })).toBe('S Floral');
    expect(variantLabel(null)).toBe('');
  });

  // REAL LIFE: messages say "Ankara dress, M" so the shopper knows which one.
  test('4. displayName adds the size after a comma', () => {
    expect(displayName({ name: 'Dress', variantLabel: 'M' })).toBe('Dress, M');
    expect(displayName({ name: 'Mug', variantLabel: '' })).toBe('Mug');
  });
});

describe('priceForLine', () => {
  // REAL LIFE: the XL tag says KES 2,800, so the shopper pays 2,800 for it.
  test('5. a size with its own price wins', () => {
    expect(priceForLine(DRESS, SIZES[1])).toBe(280000);
  });

  // REAL LIFE: the owner left the M price empty, which means "use the shelf price".
  test('6. a size with no price uses the product price', () => {
    expect(priceForLine(DRESS, SIZES[0])).toBe(250000);
    expect(priceForLine(MUG, null)).toBe(50000);
  });

  // REAL LIFE: a corrupted price (text) must not become the price; the product price is used.
  test('7. a non-integer size price is ignored', () => {
    expect(priceForLine(DRESS, { price_cents: '999' })).toBe(250000);
  });
});

describe('resolveOrderLines', () => {
  // REAL LIFE: the shopper chose M and XL: two lines, each with the right price.
  test('8. two sizes of one product are two lines with their own prices', () => {
    const { lines, problems } = resolveOrderLines(
      [{ productId: 'p-dress', variantId: 'v-m', quantity: 1 }, { productId: 'p-dress', variantId: 'v-xl', quantity: 1 }],
      PRODUCTS, SIZES);
    expect(problems).toEqual([]);
    expect(lines.map((l) => [l.key, l.unitPriceCents, l.variantLabel])).toEqual([
      ['p-dress:v-m', 250000, 'M'],
      ['p-dress:v-xl', 280000, 'XL'],
    ]);
  });

  // REAL LIFE: "1 M" tapped twice becomes "2 M" on one line, not two lines.
  test('9. the same size twice is one line with the quantities added', () => {
    const { lines } = resolveOrderLines(
      [{ productId: 'p-dress', variantId: 'v-m', quantity: 1 }, { productId: 'p-dress', variantId: 'v-m', quantity: 2 }],
      PRODUCTS, SIZES);
    expect(lines).toHaveLength(1);
    expect(lines[0].quantity).toBe(3);
  });

  // REAL LIFE: no size chosen means we do not know what to pack, so we ask.
  test('10. a product with named sizes and no size chosen is a problem', () => {
    const { lines, problems } = resolveOrderLines([{ productId: 'p-dress', quantity: 1 }], PRODUCTS, SIZES);
    expect(lines).toEqual([]);
    expect(problems).toEqual([{ key: 'p-dress', productId: 'p-dress', name: 'Ankara dress', reason: 'pick_size' }]);
  });

  // REAL LIFE: a made-up size id, or one that belongs to another product, is refused.
  test('11. a size that is not this product\'s is a problem', () => {
    const { problems } = resolveOrderLines([{ productId: 'p-dress', variantId: 'v-mug', quantity: 1 }], PRODUCTS, SIZES);
    expect(problems[0].reason).toBe('unknown_size');
  });

  // REAL LIFE: a mug has only a stock number, so the shopper is never asked for a size.
  test('12. a product with one nameless row needs no size and is tracked', () => {
    const { lines, problems } = resolveOrderLines([{ productId: 'p-mug', quantity: 2 }], PRODUCTS, SIZES);
    expect(problems).toEqual([]);
    expect(lines[0]).toMatchObject({ key: 'p-mug', variantId: 'v-mug', sized: false, variantLabel: '', unitPriceCents: 50000 });
  });

  // REAL LIFE: a soda has no stock counted, so it can always be bought (never treated as zero).
  test('13. a product with no size rows is a line that is not tracked', () => {
    const { lines } = resolveOrderLines([{ productId: 'p-soda', quantity: 1 }], PRODUCTS, SIZES);
    expect(lines[0]).toMatchObject({ key: 'p-soda', variantId: null, sized: false });
  });

  // REAL LIFE: sending a size for a product that has none is a mistake, not a free pass.
  test('14. a size sent for a product with no sizes is a problem', () => {
    const { problems } = resolveOrderLines([{ productId: 'p-soda', variantId: 'v-m', quantity: 1 }], PRODUCTS, SIZES);
    expect(problems[0].reason).toBe('unknown_size');
  });

  // REAL LIFE: the limit of 50 applies after adding, per line (30 + 30 of one size is too many).
  test('15. more than 50 on one line is a problem', () => {
    const { problems } = resolveOrderLines(
      [{ productId: 'p-mug', quantity: 30 }, { productId: 'p-mug', quantity: 30 }], PRODUCTS, SIZES);
    expect(problems[0]).toMatchObject({ key: 'p-mug', reason: 'too_many' });
    expect(MAX_LINE_QUANTITY).toBe(50);
  });

  // REAL LIFE: 30 of size M and 30 of size XL is fine: they are different lines.
  test('16. the limit is per line, not per product', () => {
    const { problems } = resolveOrderLines(
      [{ productId: 'p-dress', variantId: 'v-m', quantity: 30 }, { productId: 'p-dress', variantId: 'v-xl', quantity: 30 }],
      PRODUCTS, SIZES);
    expect(problems).toEqual([]);
  });

  // REAL LIFE: the shopper's price is never read; only the server's tag counts.
  test('17. a price sent by the shopper is ignored', () => {
    const { lines } = resolveOrderLines(
      [{ productId: 'p-mug', quantity: 1, unitPriceCents: 1, price_cents: 1 }], PRODUCTS, SIZES);
    expect(lines[0].unitPriceCents).toBe(50000);
  });

  // REAL LIFE: an unknown product is skipped here (the controller already refused it); no crash.
  test('18. an unknown product is skipped, never a crash', () => {
    expect(resolveOrderLines([{ productId: 'nope', quantity: 1 }], PRODUCTS, SIZES)).toEqual({ lines: [], problems: [] });
  });
});

describe('totals and messages', () => {
  // REAL LIFE: 1 M (2,500) + 2 XL (2 x 2,800) = KES 8,100.
  test('19. totalCents adds each line at its own price', () => {
    const { lines } = resolveOrderLines(
      [{ productId: 'p-dress', variantId: 'v-m', quantity: 1 }, { productId: 'p-dress', variantId: 'v-xl', quantity: 2 }],
      PRODUCTS, SIZES);
    expect(totalCents(lines)).toBe(250000 + 2 * 280000);
    expect(totalCents([])).toBe(0);
  });

  // REAL LIFE: the website shows one short sentence under each basket row.
  test('20. lineProblemDetails gives one sentence per row key', () => {
    const details = lineProblemDetails([
      { key: 'a', name: 'Dress', reason: 'pick_size' },
      { key: 'b:v', name: 'Dress', reason: 'unknown_size' },
      { key: 'c', name: 'Mug', reason: 'too_many' },
    ]);
    expect(details).toEqual({
      a: 'Dress: choose a size',
      'b:v': 'Dress: that size is no longer available',
      c: 'Mug: you can buy at most 50 at a time',
    });
  });

  // REAL LIFE: the headline above the rows matches what is wrong.
  test('21. lineProblemMessage asks for a size, or states the limit', () => {
    expect(lineProblemMessage([{ reason: 'pick_size' }])).toBe('Please choose a size for each item');
    expect(lineProblemMessage([{ reason: 'too_many' }])).toBe('You can buy at most 50 of one item at a time');
  });
});

describe('normalizeOrderSource', () => {
  // REAL LIFE: the two real doors are accepted, anything else becomes the shop door.
  test('22. known doors are kept, unknown ones become shop', () => {
    expect(ORDER_SOURCES).toEqual(['shop', 'marketplace']);
    expect(normalizeOrderSource('marketplace')).toBe('marketplace');
    expect(normalizeOrderSource('shop')).toBe('shop');
    expect(normalizeOrderSource('evil')).toBe(DEFAULT_ORDER_SOURCE);
    expect(normalizeOrderSource(undefined)).toBe('shop');
  });
});

describe('checkLinesStock (the per-size stock check)', () => {
  const avail = (m, xl) => new Map([
    ['v-m', { available: m }], ['v-xl', { available: xl }], ['v-mug', { available: 5 }],
  ]);
  const lines = (m, xl) => resolveOrderLines(
    [{ productId: 'p-dress', variantId: 'v-m', quantity: m }, { productId: 'p-dress', variantId: 'v-xl', quantity: xl }],
    PRODUCTS, SIZES).lines;

  // REAL LIFE: enough of each size on the shelf: no problems.
  test('23. enough of every size gives no problems', () => {
    expect(checkLinesStock(lines(1, 1), avail(2, 3))).toEqual([]);
  });

  // REAL LIFE: size M has 1 left but the shopper wants 2: only M is the problem, XL is fine.
  test('24. a short size is a problem keyed by its own row', () => {
    const problems = checkLinesStock(lines(2, 1), avail(1, 3));
    expect(problems).toHaveLength(1);
    expect(problems[0]).toMatchObject({ productId: 'p-dress:v-m', reason: 'not_enough', left: 1 });
  });

  // REAL LIFE: a sold-out size says "sold out" (and names the size).
  test('25. a size with nothing available is sold out', () => {
    const problems = checkLinesStock(lines(1, 1), avail(0, 3));
    expect(problems[0]).toMatchObject({ productId: 'p-dress:v-m', reason: 'sold_out', left: 0 });
  });

  // REAL LIFE: the owner removed a size after the shopper loaded the page: counts as none left.
  test('26. a size missing from the availability list counts as zero', () => {
    const problems = checkLinesStock(lines(1, 1), new Map([['v-xl', { available: 3 }]]));
    expect(problems.map((p) => p.productId)).toEqual(['p-dress:v-m']);
  });

  // REAL LIFE: items whose stock is not counted (the soda) are never a stock problem.
  test('27. a line that is not tracked is never a problem', () => {
    const { lines: l } = resolveOrderLines([{ productId: 'p-soda', quantity: 40 }], PRODUCTS, SIZES);
    expect(checkLinesStock(l, new Map())).toEqual([]);
  });
});

// =============================================================================
// (Week 30 Day 7, Batch C2: cost price per size) ADDED: the cost copied onto each order line.
// =============================================================================
describe('costForLine and the cost on a line (Batch C2)', () => {
  // REAL LIFE: the size costs the shop KES 1,800; the sale line must carry exactly that number.
  test('28. costForLine returns the size cost when it is a whole number', () => {
    expect(costForLine({ cost_cents: 180000 })).toBe(180000);
    expect(costForLine({ cost_cents: 0 })).toBe(0);
  });

  // REAL LIFE: not set must stay "not set" (null). A made-up 0 would show a fake 100% profit.
  test('29. costForLine returns null when there is no size, no cost, or an odd value', () => {
    expect(costForLine(null)).toBeNull();
    expect(costForLine({ cost_cents: null })).toBeNull();
    expect(costForLine({})).toBeNull();
    expect(costForLine({ cost_cents: '1800' })).toBeNull();
    expect(costForLine({ cost_cents: 12.5 })).toBeNull();
  });

  // REAL LIFE: M costs 900 and XL costs 1,400: each order line carries its OWN size cost.
  test('30. each line takes the cost of its own size, and a size without one gets null', () => {
    const sizes = SIZES.map((s) => (s.id === 'v-m' ? { ...s, cost_cents: 90000 } : s.id === 'v-xl' ? { ...s, cost_cents: 140000 } : s));
    const { lines: l } = resolveOrderLines(
      [{ productId: 'p-dress', variantId: 'v-m', quantity: 1 }, { productId: 'p-dress', variantId: 'v-xl', quantity: 1 }, { productId: 'p-dress', variantId: 'v-s', quantity: 1 }],
      PRODUCTS, sizes
    );
    expect(l.map((x) => x.costCents)).toEqual([90000, 140000, null]);
  });

  // REAL LIFE: a product with no size rows (stock not counted) has no cost to copy: null, never a crash.
  test('31. a line that is not tracked has a null cost', () => {
    const { lines: l } = resolveOrderLines([{ productId: 'p-soda', quantity: 2 }], PRODUCTS, SIZES);
    expect(l[0].costCents).toBeNull();
  });
});
