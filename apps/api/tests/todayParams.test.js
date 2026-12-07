// =============================================================================
// FILE: apps/api/tests/todayParams.test.js   (Week 31 Day 1, Today page: search, sort, pills, category and pages, API part)
// =============================================================================
//
// RELATED FILES
//   - apps/api/docs/tests/todayParams.test.md ... this file's guide
//   - apps/api/src/services/todayParams.js ....... parseTodayQuery and likePattern, tested here
//   - apps/api/src/services/today.service.js ..... uses the options this file proves are safe
//
// WHY THIS FILE EXISTS   The address bar is untrusted. These instant tests prove every typed word becomes a safe option.
// WHY IMPORTANT          Sort words go into ORDER BY text; if a typed word ever got through, that would be an injection hole.
// DANGER                 Pure rules only. The SQL that uses them is tested in today.happy-path.test.js.
// HOW TO USE             cd apps/api && node --experimental-vm-modules node_modules/jest-cli/bin/jest.js tests/todayParams.test.js
// WHEN SOMETHING GOES WRONG   See the guide. A failing test names the rule; fix todayParams.js, not the test, unless a rule changed on purpose.
// =============================================================================

import { parseTodayQuery, likePattern, SORTS, PILLS, ALL_SORTS, ALL_PILLS, PAGE_SIZE, MAX_Q, MAX_PAGE } from '../src/services/todayParams.js';

describe('parseTodayQuery', () => {
  // REAL LIFE: opening /today with nothing in the address shows everything, first page.
  test('1. nothing typed means all, no search, first page', () => {
    expect(parseTodayQuery({})).toEqual({ filter: 'all', q: '', sort: 'kind', pill: 'all', category: '', page: 1 });
    expect(parseTodayQuery()).toEqual(parseTodayQuery({}));
    expect(parseTodayQuery(null).filter).toBe('all');
  });

  // REAL LIFE: an old bookmark or a typo must open the page, not an error.
  test('2. an unknown filter becomes all', () => {
    expect(parseTodayQuery({ filter: 'hack' }).filter).toBe('all');
    expect(parseTodayQuery({ filter: ['pack', 'low'] }).filter).toBe('pack');
    expect(parseTodayQuery({ filter: 42 }).filter).toBe('all');
  });

  // REAL LIFE: "Show all" never pages and has no sort, pill or category, so the page cannot get confused.
  test('3. on all, category and page are ignored, and a kind\'s own sort or pill word falls back', () => {
    // (Week 31 Day 1) 'newest' is an All word now, so it is kept; 'old' belongs to a kind, so the All pill is all.
    const out = parseTodayQuery({ filter: 'all', sort: 'newest', pill: 'old', category: 'shoes', page: '3', q: 'dress' });
    expect(out).toEqual({ filter: 'all', q: 'dress', sort: 'newest', pill: 'all', category: '', page: 1 });
    expect(parseTodayQuery({ sort: 'name' }).sort).toBe('kind');
  });

  // REAL LIFE: the first word of each kind's list is its default order.
  test('4. each kind starts with its default sort, and a valid sort is kept', () => {
    expect(parseTodayQuery({ filter: 'pack' }).sort).toBe('oldest');
    expect(parseTodayQuery({ filter: 'low' }).sort).toBe('emptiest');
    expect(parseTodayQuery({ filter: 'cost' }).sort).toBe('units');
    expect(parseTodayQuery({ filter: 'pack', sort: 'newest' }).sort).toBe('newest');
    expect(parseTodayQuery({ filter: 'low', sort: 'name' }).sort).toBe('name');
  });

  // REAL LIFE: a sort that belongs to another tile (emptiest on orders) must not reach the SQL.
  test('5. a sort word from another kind, or a made-up one, falls back to the default', () => {
    expect(parseTodayQuery({ filter: 'pack', sort: 'emptiest' }).sort).toBe('oldest');
    expect(parseTodayQuery({ filter: 'low', sort: 'newest' }).sort).toBe('emptiest');
    expect(parseTodayQuery({ filter: 'pack', sort: 'created_at; DROP TABLE orders' }).sort).toBe('oldest');
  });

  // REAL LIFE: pills are tile-specific; "out" means nothing on orders.
  test('6. a valid pill is kept, an unknown or foreign pill means all', () => {
    expect(parseTodayQuery({ filter: 'pack', pill: 'big' }).pill).toBe('big');
    expect(parseTodayQuery({ filter: 'low', pill: 'last' }).pill).toBe('last');
    expect(parseTodayQuery({ filter: 'cost', pill: 'week' }).pill).toBe('week');
    expect(parseTodayQuery({ filter: 'reply', pill: 'hour' }).pill).toBe('hour');
    expect(parseTodayQuery({ filter: 'pack', pill: 'out' }).pill).toBe('all');
    expect(parseTodayQuery({ filter: 'cost', pill: 'big' }).pill).toBe('all');
  });

  // REAL LIFE: chats have no product, so a category cannot narrow them.
  test('7. a category is kept for orders, low stock and costs, never for chats', () => {
    expect(parseTodayQuery({ filter: 'pack', category: 'shoes' }).category).toBe('shoes');
    expect(parseTodayQuery({ filter: 'low', category: 'none' }).category).toBe('none');
    expect(parseTodayQuery({ filter: 'cost', category: 'shoes' }).category).toBe('shoes');
    expect(parseTodayQuery({ filter: 'reply', category: 'shoes' }).category).toBe('');
  });

  // REAL LIFE: nobody needs a 200 letter search, and spaces around a word are not part of it.
  test('8. the search word is trimmed and cut to 60 characters', () => {
    expect(parseTodayQuery({ q: '  mary  ' }).q).toBe('mary');
    expect(parseTodayQuery({ q: 'x'.repeat(200) }).q).toHaveLength(MAX_Q);
    expect(parseTodayQuery({ q: ['a', 'b'] }).q).toBe('a');
    expect(parseTodayQuery({ q: 5 }).q).toBe('');
  });

  // REAL LIFE: ?page=abc or ?page=-4 must show page 1, and a huge number must not ask the database for a million rows.
  test('9. page must be a whole number from 1 up; otherwise 1', () => {
    expect(parseTodayQuery({ filter: 'pack', page: '3' }).page).toBe(3);
    for (const bad of ['0', '-4', 'abc', '2.5', '', String(MAX_PAGE + 1)]) {
      expect(parseTodayQuery({ filter: 'pack', page: bad }).page).toBe(1);
    }
  });

  // REAL LIFE: the lists are the single source of truth; the first word is always the default.
  test('10. every kind has at least one sort and a pill list that starts with all', () => {
    for (const kind of ['pack', 'reply', 'low', 'cost']) {
      expect(SORTS[kind].length).toBeGreaterThan(0);
      expect(PILLS[kind][0]).toBe('all');
    }
    expect(PAGE_SIZE).toBe(20);
  });
});

describe('parseTodayQuery on the All tile (Week 31 Day 1)', () => {
  // REAL LIFE: the All tile has its own sort and pills; a typo must not reach the database.
  test('12. All keeps kind, newest, oldest and the pills today, overdue, big; anything else is the default', () => {
    for (const sort of ['kind', 'newest', 'oldest']) expect(parseTodayQuery({ sort }).sort).toBe(sort);
    for (const pill of ['today', 'overdue', 'big']) expect(parseTodayQuery({ pill }).pill).toBe(pill);
    expect(parseTodayQuery({ sort: 'drop table', pill: 'x' })).toMatchObject({ sort: 'kind', pill: 'all' });
    expect(ALL_SORTS[0]).toBe('kind');
    expect(ALL_PILLS[0]).toBe('all');
  });
});

describe('likePattern', () => {
  // REAL LIFE: someone searches "100%" and must find "100%" only, not every row.
  test('11. percent, underscore and backslash typed by a visitor are plain letters', () => {
    expect(likePattern('mary')).toBe('%mary%');
    expect(likePattern('100%')).toBe('%100\\%%');
    expect(likePattern('a_b')).toBe('%a\\_b%');
    expect(likePattern('a\\b')).toBe('%a\\\\b%');
  });
});
