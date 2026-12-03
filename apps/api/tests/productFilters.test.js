// =============================================================================
// FILE: apps/api/tests/productFilters.test.js   (Week 30 Day 3, Products page, step 1)
// =============================================================================
//
// RELATED FILES
//   Guide:     apps/api/docs/tests/productFilters.test.md
//   Tests:     apps/api/src/services/productFilters.js
//   Siblings:  apps/api/tests/products.listing.test.js (same rules with the database),
//              apps/api/tests/isolation/products.listing.cross-tenant.test.js (two shops)
//
// WHY THIS FILE EXISTS
//   productFilters.js decides what "visible", "hidden", "low" and a search word mean. These
//   tests check the rules ALONE (no database, no web server), so they run in milliseconds
//   and a failure points at exactly one function.
//
// WHY IMPORTANT
//   A wrong word list means the Products page asks for something the API refuses (the page
//   shows an error) or, worse, an unescaped search that matches every product.
//
// DANGER
//   If these tests are weakened to "make them pass", a typo in a filter word or a missing
//   % escape reaches the owner's screen. Decide whether the code or the test is wrong first.
//
// WHAT IT SOLVES
//   Proves: the allowed words, the empty values, every bad value named in the answer, the
//   search trimming and length cap, and the % and _ escaping.
//
// SYSTEM DESIGN
//   Layer: test of a pure service function. Flow: test -> parseProductFilters / likePattern
//   -> plain objects back. No database, no network, no clock. Scale: instant. Must never:
//   open a connection (that is what makes it a unit test).
//
// SYSTEM DESIGN PRINCIPLE
//   Functional core, imperative shell: pure rules are tested without the shell.
//
// RULES
//   1. No database in this file. 2. One rule per test. 3. A failing test name must read as
//   a sentence that says what broke.
//
// WHY IT IS USED
//   Runs with the whole API suite (npm test) and in CI on every push.
//
// PRACTICAL EXAMPLE
//   Someone renames the word 'hidden' to 'draft' in the API but not in the web page: test 1
//   or 2 fails and names the word, before an owner ever sees a broken page.
//
// DECISIONS
//   - Tests import the real word lists, so adding a word is one edit in the service plus
//     one new test, not many edits.
//   - Plain Jest like the other API tests (same runner, same command).
//
// WHERE USED
//   cd apps/api && npm test -- productFilters
//
// TRADEOFFS
//   + Fast, exact. - Does not prove the SQL; products.listing.test.js does.
//
// HOW TO USE
//   cd apps/api && npm test -- productFilters      Expect: 13 passed.
//   Add a filter word: add it to the list in the service, then add a "valid" and an
//   "invalid" test here.
//
// REUSE IN FUTURE PROJECTS
//   (a) Salon app: copy this file for "services" filters (online yes/no). (b) Farm
//   marketplace: copy for "in season / sold out". Replace the words, keep the shape of
//   "valid, empty, invalid, array, escaping".
//
// WHEN SOMETHING GOES WRONG
//   - "Use visible or hidden" shows in the web page: the web sends a word not in SHOW_WORDS.
//   - The escape test fails: likePattern changed; a search for 50% would match everything.
//   - Import error: the service file moved; update the import path below.
// =============================================================================

// EXPLAINED PIECE BY PIECE
//   Each test = one question to the clerk who checks the order slip. We hand over a slip
//   (query object) and check the answer: accepted with tidy values, or refused with the
//   bad field named.

import {
  parseProductFilters,
  likePattern,
  SHOW_WORDS,
  MARKETPLACE_WORDS,
  STOCK_WORDS,
  MAX_SEARCH_LENGTH,
  SORT_WORDS,
  SORT_SQL,
} from '../src/services/productFilters.js';

describe('productFilters (pure rules)', () => {
  // REAL LIFE: the page opens with no pills chosen; a refusal here would blank the page.
  test('1. no filters at all is fine and everything is null', () => {
    expect(parseProductFilters({})).toEqual({
      ok: true, filters: { show: null, marketplace: null, stock: null, q: null, sort: 'newest' },
    });
    expect(parseProductFilters()).toEqual(parseProductFilters({}));
  });

  // REAL LIFE: every pill the owner can tap must be accepted, or tapping it shows an error.
  test('2. every allowed word is accepted', () => {
    for (const w of SHOW_WORDS) expect(parseProductFilters({ show: w }).filters.show).toBe(w);
    for (const w of MARKETPLACE_WORDS) expect(parseProductFilters({ marketplace: w }).filters.marketplace).toBe(w);
    for (const w of STOCK_WORDS) expect(parseProductFilters({ stock: w }).filters.stock).toBe(w);
  });

  // REAL LIFE: the web page may send ?show= (empty) when the owner clears a pill.
  test('3. an empty word means "no filter", not an error', () => {
    const r = parseProductFilters({ show: '', marketplace: '', stock: '', q: '' });
    expect(r.ok).toBe(true);
    expect(r.filters).toEqual({ show: null, marketplace: null, stock: null, q: null, sort: 'newest' });
  });

  // REAL LIFE: a typo in the web app must show up in testing, not silently list everything.
  test('4. a word that is not allowed is refused and the field is named', () => {
    const r = parseProductFilters({ show: 'draft', marketplace: 'maybe', stock: 'empty' });
    expect(r.ok).toBe(false);
    expect(r.details).toEqual({
      show: 'Use visible or hidden',
      marketplace: 'Use yes or no',
      stock: 'Use low, out or none',
    });
  });

  // REAL LIFE: a link like ?show=visible&show=hidden must not be guessed at.
  test('5. the same filter sent twice (an array) is refused', () => {
    const r = parseProductFilters({ show: ['visible', 'hidden'] });
    expect(r.ok).toBe(false);
    expect(r.details.show).toBeDefined();
  });

  // REAL LIFE: the owner types a space after the name by accident.
  test('6. the search word is trimmed', () => {
    expect(parseProductFilters({ q: '  blouse  ' }).filters.q).toBe('blouse');
  });

  // REAL LIFE: only spaces typed = no search, not a search for "" which matches nothing useful.
  test('7. a search of only spaces means no search', () => {
    expect(parseProductFilters({ q: '    ' }).filters.q).toBeNull();
  });

  // REAL LIFE: stops a giant string being sent to the database.
  test('8. a search longer than the limit is refused; exactly the limit is fine', () => {
    const ok = parseProductFilters({ q: 'a'.repeat(MAX_SEARCH_LENGTH) });
    expect(ok.ok).toBe(true);
    const tooLong = parseProductFilters({ q: 'a'.repeat(MAX_SEARCH_LENGTH + 1) });
    expect(tooLong.ok).toBe(false);
    expect(tooLong.details.q).toMatch(String(MAX_SEARCH_LENGTH));
  });

  // REAL LIFE: ?q[]=a&q[]=b arrives as an array; it must not crash the server.
  test('9. a search that is not text is refused', () => {
    expect(parseProductFilters({ q: ['a', 'b'] }).details.q).toBe('Search must be text');
  });

  // REAL LIFE: one request with two mistakes should list both, so the page can show both.
  test('10. every bad field is reported at once', () => {
    const r = parseProductFilters({ show: 'x', stock: 'y', q: 'a'.repeat(100) });
    expect(Object.keys(r.details).sort()).toEqual(['q', 'show', 'stock']);
  });

  // REAL LIFE: no search means the database condition must be skipped (null), not "%%".
  test('11. likePattern keeps null as null', () => {
    expect(likePattern(null)).toBeNull();
    expect(likePattern(undefined)).toBeNull();
  });

  // REAL LIFE: "blouse" must find "Red blouse (new)" anywhere in the name.
  test('12. likePattern wraps the word so it matches anywhere in the name', () => {
    expect(likePattern('blouse')).toBe('%blouse%');
  });

  // REAL LIFE: owner searches "50%" (a sale item) and must not get every product back.
  test('13. likePattern escapes %, _ and backslash so they mean themselves', () => {
    expect(likePattern('50%')).toBe('%50\\%%');
    expect(likePattern('a_b')).toBe('%a\\_b%');
    expect(likePattern('a\\b')).toBe('%a\\\\b%');
  });

  // REAL LIFE (Day 5): the owner opens Products without choosing an order; the product just added must be on top.
  test('sort: newest is the default and both words are accepted', () => {
    expect(parseProductFilters({}).filters.sort).toBe('newest');
    expect(parseProductFilters({ sort: '' }).filters.sort).toBe('newest');
    for (const w of SORT_WORDS) expect(parseProductFilters({ sort: w }).filters.sort).toBe(w);
  });

  // REAL LIFE (Day 5): a mistyped address like ?sort=cheapest must be refused with the field named.
  test('sort: another word, or a repeated one, is refused naming sort', () => {
    expect(parseProductFilters({ sort: 'cheapest' })).toEqual({ ok: false, details: { sort: 'Use newest or oldest' } });
    expect(parseProductFilters({ sort: ['newest', 'oldest'] }).ok).toBe(false);
  });

  // REAL LIFE (Day 5): the comparison and the ORDER BY must point the same way, or Load more repeats or skips products.
  test('sort: the cursor comparison and the ORDER BY match in direction', () => {
    expect(SORT_SQL.newest.cursor).toContain('<');
    expect(SORT_SQL.newest.order).toContain('DESC');
    expect(SORT_SQL.oldest.cursor).toContain('>');
    expect(SORT_SQL.oldest.order).toContain('ASC');
  });
});
