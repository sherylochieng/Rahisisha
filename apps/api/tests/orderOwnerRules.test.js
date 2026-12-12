// =============================================================================
// FILE: apps/api/tests/orderOwnerRules.test.js   (Week 30 Day 4, owner orders screen)
// =============================================================================
//
// RELATED FILES
//   apps/api/docs/tests/orderOwnerRules.test.md   its guide
//   apps/api/src/utils/orderOwnerRules.js   the file under test (every export is exercised)
//   apps/api/tests/ownerOrders.routes.test.js   its big sibling: the same rules proven through the real HTTP door
//   apps/api/tests/deliveryRules.test.js   the older sibling for the fee and phone rules (same style)
//
// WHY THIS FILE EXISTS: orderOwnerRules.js decides what the owner may filter, search, sort and save. These tests prove each rule alone, with no database and no login, so a failure points at exactly one rule.
// WHY IMPORTANT: a wrong rule here either hides a paid order from the owner or lets a bad value reach the database. Fast tests (milliseconds) mean you run them after every change.
// DANGER: 1. The "no user text inside the SQL" tests are the SQL-injection guard: never delete them to make a change pass. 2. These tests need no database, so they can pass while the routes are broken: always run the routes test too.
// WHAT IT SOLVES: Real life: proof that "wanj", "0712 345", "A41F" and "50%" are each turned into the right safe search.
// SYSTEM DESIGN: test layer, pure unit tests (functional core). Jest -> import the util -> call it -> compare. No Express, no Postgres.
// SYSTEM DESIGN PRINCIPLE: test the rule with known data: known text in, known filter out.
// RULES: 1. One behaviour per test. 2. Every test has a REAL LIFE line saying who is hurt if it fails. 3. No real phone numbers, only test values.
// HOW TO USE: npm test -- tests/orderOwnerRules   (from apps/api). A failing test name reads like a sentence: find it in the guide table.
// REUSE IN FUTURE PROJECTS: a salon booking app or a school fee tracker: copy this file next to its rules file, rename the statuses and the step names, keep the shape (one describe per exported function).
// WHEN SOMETHING GOES WRONG: see the guide's "How to use this when a test fails" section: read the name, find the row, see who is hurt.
// =============================================================================
//
// EXPLAINED PIECE BY PIECE (simple words, real life)
//   PIECE 1  the small helpers (escapeLike, phoneDigitsFor, refPrefixFor)   the three "translators" for the search box.
//   PIECE 2  parseListFilters   the bouncer at the door of the list: good options in, bad options turned away with a reason.
//   PIECE 3  buildOrderFilter   the clerk who writes the question for the database, with blanks ($4, $5) for the values.
//   PIECE 4  parseCourier and parseMessageStep   the checks on the Sent box and the WhatsApp tick.

import {
  ORDER_STATUSES,
  MESSAGE_STEPS,
  NEW_ORDER_SQL,
  NEEDS_FEE_MESSAGE_SQL,
  MAX_SEARCH_LENGTH,
  MAX_COURIER_LENGTH,
  escapeLike,
  phoneDigitsFor,
  refPrefixFor,
  receiptFor,
  parseListFilters,
  buildOrderFilter,
  buildSearchClause,
  parseCourier,
  parseMessageStep,
} from '../src/utils/orderOwnerRules.js';

// PIECE 1 -----------------------------------------------------------------
describe('escapeLike / phoneDigitsFor / refPrefixFor', () => {
  // REAL LIFE: a customer called "50%_off" must be found as that exact text, not as "50 then anything".
  test('1. escapeLike makes %, _ and backslash harmless', () => {
    expect(escapeLike('50%_off')).toBe('50\\%\\_off');
    expect(escapeLike('a\\b')).toBe('a\\\\b');
    expect(escapeLike('plain')).toBe('plain');
  });

  // REAL LIFE: the owner types the number the way she reads it; the database stores 2547...
  test('2. phoneDigitsFor turns 07.. into 2547.. and keeps other digit runs', () => {
    expect(phoneDigitsFor('0712 345 678')).toBe('254712345678');
    expect(phoneDigitsFor('0712')).toBe('254712');
    expect(phoneDigitsFor('254712345')).toBe('254712345');
    expect(phoneDigitsFor('712345')).toBe('712345');
  });

  // REAL LIFE: typing "07" must not search every order: too short means "not a phone search".
  test('3. phoneDigitsFor returns null for short or non-number text', () => {
    expect(phoneDigitsFor('07')).toBeNull();
    expect(phoneDigitsFor('Wanjiru')).toBeNull();
    expect(phoneDigitsFor('')).toBeNull();
  });

  // REAL LIFE: the owner reads "#A41F" off her screen and types it.
  // REAL LIFE: (follow-up) a customer quotes the code from their M-Pesa message and the owner types it in any letter case.
  test('4b. receiptFor accepts an M-Pesa code (8 to 12 letters and digits) and upper-cases it', () => {
    expect(receiptFor('ul36i4mj5p')).toBe('UL36I4MJ5P');
    expect(receiptFor('  UL36I4MJ5P ')).toBe('UL36I4MJ5P');
    expect(receiptFor('UL36I4M')).toBeNull();          // too short
    expect(receiptFor('UL36I4MJ5P99X')).toBeNull();    // too long
    expect(receiptFor('UL36 I4MJ5P')).toBeNull();      // a space is not part of a code
    expect(receiptFor('Wanjiru')).toBeNull();          // a name is too short to be a code
  });

  test('4. refPrefixFor accepts 3 to 32 hex characters with an optional #', () => {
    expect(refPrefixFor('#A41F')).toBe('a41f');
    expect(refPrefixFor('a41f')).toBe('a41f');
    expect(refPrefixFor('A4')).toBeNull();            // too short
    expect(refPrefixFor('Wanjiru')).toBeNull();        // not hex
    expect(refPrefixFor('a'.repeat(33))).toBeNull();   // longer than any order id
  });
});

// PIECE 2 -----------------------------------------------------------------
describe('parseListFilters', () => {
  // REAL LIFE: the old Orders page sends no options; it must keep working exactly as before.
  test('5. no options gives the old behaviour (newest first, nothing filtered)', () => {
    expect(parseListFilters({})).toEqual({
      ok: true,
      value: { status: null, view: null, search: null, sort: 'newest', paidOnly: false },
    });
    expect(parseListFilters(undefined).ok).toBe(true);
  });

  // REAL LIFE: the owner taps the "Paid" chip, types a name, picks oldest first and hides unpaid orders.
  test('6. accepts every good option together', () => {
    const r = parseListFilters({ status: 'paid', view: 'new', q: '  wanj ', sort: 'oldest', paidOnly: '1' });
    expect(r).toEqual({
      ok: true,
      value: { status: 'paid', view: 'new', search: 'wanj', sort: 'oldest', paidOnly: true },
    });
  });

  // REAL LIFE: a typo in the web app must not quietly show the wrong list.
  test('7. refuses a bad status, view or sort and names the field', () => {
    for (const [query, field] of [
      [{ status: 'shipped' }, 'status'],
      [{ view: 'old' }, 'view'],
      [{ sort: 'random' }, 'sort'],
    ]) {
      const r = parseListFilters(query);
      expect(r.ok).toBe(false);
      expect(r.field).toBe(field);
      expect(typeof r.message).toBe('string');
    }
    // every real status is accepted
    for (const status of ORDER_STATUSES) expect(parseListFilters({ status }).ok).toBe(true);
  });

  // REAL LIFE: a 5,000-character search must never reach the database.
  test('8. refuses search text that is too long, and treats blank search as none', () => {
    expect(parseListFilters({ q: 'x'.repeat(MAX_SEARCH_LENGTH + 1) }).ok).toBe(false);
    expect(parseListFilters({ q: 'x'.repeat(MAX_SEARCH_LENGTH) }).ok).toBe(true);
    expect(parseListFilters({ q: '   ' }).value.search).toBeNull();
    expect(parseListFilters({ q: ['a', 'b'] }).ok).toBe(false);   // ?q=a&q=b arrives as a list
  });
});

// PIECE 3 -----------------------------------------------------------------
describe('buildOrderFilter', () => {
  const none = { status: null, view: null, search: null, sort: 'newest', paidOnly: false };

  // REAL LIFE: no options = no extra condition, so the old list is unchanged.
  test('9. no options gives TRUE and no params', () => {
    expect(buildOrderFilter(none, 4)).toEqual({ sql: 'TRUE', params: [] });
  });

  // REAL LIFE: the list already uses $1..$3 (bookmark and limit); the filter must start at $4 or the values land in the wrong blanks.
  test('10. numbers its placeholders from the first free blank', () => {
    const r = buildOrderFilter({ ...none, status: 'paid' }, 4);
    expect(r.sql).toBe('o.status = $4');
    expect(r.params).toEqual(['paid']);
    const r2 = buildOrderFilter({ ...none, status: 'paid' }, 7);
    expect(r2.sql).toBe('o.status = $7');
  });

  // REAL LIFE: "New" and "needs fee message" must mean the same thing in the list and in the overview cards.
  test('11. the two views use the shared SQL pieces', () => {
    expect(buildOrderFilter({ ...none, view: 'new' }, 1).sql).toBe(NEW_ORDER_SQL);
    expect(buildOrderFilter({ ...none, view: 'needs_fee_message' }, 1).sql).toBe(NEEDS_FEE_MESSAGE_SQL);
    expect(buildOrderFilter({ ...none, paidOnly: true }, 1).sql).toBe("o.status <> 'created'");
  });

  // REAL LIFE: this is the SQL-injection guard. What the owner types must travel only in params.
  test('12. search text never appears inside the SQL text', () => {
    const evil = "x'; DROP TABLE orders; --";
    const r = buildOrderFilter({ ...none, search: evil }, 4);
    expect(r.sql).not.toContain('DROP');
    expect(r.sql).not.toContain(evil);
    expect(r.params.some((p) => String(p).includes('DROP TABLE'))).toBe(true);
  });

  // REAL LIFE: "50%" must find "50%", not every order.
  test('13. search escapes % and _ and uses ESCAPE', () => {
    const r = buildOrderFilter({ ...none, search: '50%' }, 4);
    expect(r.params[0]).toBe('%50\\%%');
    expect(r.sql).toContain("ESCAPE '\\'");
  });

  // REAL LIFE: typing a name searches the name only; typing digits also searches phones; typing hex also searches the order number.
  test('14. search adds a phone match only for digits and an order-number match only for hex', () => {
    const name = buildOrderFilter({ ...none, search: 'Wanjiru' }, 4);
    expect(name.sql).not.toContain('c.phone');
    expect(name.sql).not.toContain('replace(o.id');
    expect(name.params).toHaveLength(1);

    const phone = buildOrderFilter({ ...none, search: '0712 345' }, 4);
    expect(phone.sql).toContain('c.phone LIKE $5');
    expect(phone.sql).toContain('o.delivery_phone LIKE $5');
    expect(phone.params).toContain('%254712345%');

    const ref = buildOrderFilter({ ...none, search: '#a41f' }, 4);
    expect(ref.sql).toContain("replace(o.id::text, '-', '') LIKE");
    expect(ref.params).toContain('a41f%');
  });

  // REAL LIFE: (follow-up) a code typed in the box is looked up on the PAID payment, travels only as a parameter, and a name never triggers the lookup.
  test('14b. an M-Pesa code adds an EXISTS lookup on the paid attempt, as a parameter', () => {
    const code = buildOrderFilter({ ...none, search: 'ul36i4mj5p' }, 4);
    expect(code.sql).toContain('EXISTS (SELECT 1 FROM payment_attempts pa');
    expect(code.sql).toContain("pa.status = 'paid'");
    expect(code.sql).not.toContain('UL36I4MJ5P');
    expect(code.params).toContain('UL36I4MJ5P');

    const name = buildOrderFilter({ ...none, search: 'Wanjiru' }, 4);
    expect(name.sql).not.toContain('payment_attempts');
  });

  // REAL LIFE: chip + card + search at once must all apply, never one replacing another.
  test('15. several options are joined with AND, placeholders in order', () => {
    const r = buildOrderFilter({ ...none, paidOnly: true, status: 'packed', view: 'new', search: 'Zed' }, 4);
    expect(r.sql.startsWith("o.status <> 'created' AND o.status = $4 AND ")).toBe(true);
    expect(r.sql).toContain('c.name ILIKE $5');
    expect(r.params).toEqual(['packed', '%Zed%']);
  });
});

// PIECE 4 -----------------------------------------------------------------
describe('parseCourier / parseMessageStep', () => {
  // REAL LIFE: the owner types the courier and leaves the reference empty.
  test('16. parseCourier trims, turns blank into null and keeps real text', () => {
    expect(parseCourier({ courierName: '  G4S ', courierRef: '' })).toEqual({
      ok: true,
      value: { courierName: 'G4S', courierRef: null },
    });
    expect(parseCourier({})).toEqual({ ok: true, value: { courierName: null, courierRef: null } });
    expect(parseCourier(undefined).ok).toBe(true);
  });

  // REAL LIFE: a 10,000-character courier text must never be saved.
  test('17. parseCourier refuses too-long or non-text values and names the field', () => {
    const long = parseCourier({ courierName: 'x'.repeat(MAX_COURIER_LENGTH + 1) });
    expect(long.ok).toBe(false);
    expect(long.details.courierName).toEqual(expect.any(String));
    expect(parseCourier({ courierRef: 12345 }).ok).toBe(false);
    expect(parseCourier({ courierName: 'x'.repeat(MAX_COURIER_LENGTH) }).ok).toBe(true);
  });

  // REAL LIFE: the Messaged tick can only ever be one of the six real steps.
  test('18. parseMessageStep accepts the six steps and refuses anything else', () => {
    for (const step of MESSAGE_STEPS) expect(parseMessageStep({ step })).toEqual({ ok: true, value: step });
    expect(parseMessageStep({ step: 'hello' }).ok).toBe(false);
    expect(parseMessageStep({}).ok).toBe(false);
    expect(parseMessageStep(undefined).ok).toBe(false);
    expect(MESSAGE_STEPS).toHaveLength(6);
  });
});

// (Week 31 Day 5) PIECE 5 -------------------------------------------------
describe('buildSearchClause: order numbers are never read as phone numbers', () => {
  // WHAT THIS IS: a tiny fake "add" that records each bound value and hands back $1, $2 ... like the real list code does.
  const run = (text) => {
    const values = [];
    const sql = buildSearchClause(text, (v) => { values.push(v); return `$${values.length}`; });
    return { sql, values };
  };

  // REAL LIFE: this is the rare random CI failure. #2f5a4c lost its letters, became the phone "254" and matched every
  // customer whose number starts 2547, so a search for ONE order showed three people.
  test('11. #2f5a4c and ORD-2F5A4C80 search the order number, never a phone', () => {
    for (const text of ['#2f5a4c', 'ORD-2F5A4C80']) {
      const { sql, values } = run(text);
      expect(sql).not.toContain('c.phone LIKE');
      expect(sql).toContain("replace(o.id::text, '-', '') LIKE");
      expect(values.some((v) => String(v).includes('254'))).toBe(false);
    }
  });

  // REAL LIFE: the owner who types a phone number (0712 345 678) must still find the customer.
  test('12. a plain phone number is still searched as a phone', () => {
    const { sql, values } = run('0712 345 678');
    expect(sql).toContain('c.phone LIKE');
    expect(values).toContain('%254712345678%');
  });
});
