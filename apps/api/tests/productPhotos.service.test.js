// =============================================================================
// FILE: apps/api/tests/productPhotos.service.test.js   (Week 30 Day 3, Feature 3: product photos)
// =============================================================================
//
// WHY THIS FILE EXISTS
//   Proves the photo rules of productPhotos.service.js WITHOUT a database: it hands the
//   service a "pretend database" (a fake db) that only writes down which questions it was
//   asked. So we can check the exact steps and their order, fast, anywhere.
//
// WHY IMPORTANT
//   The service is the one place that decides "at most 3, in order, cover = first". If a
//   later edit breaks that, these tests fail on the spot. (The real database wall and the
//   real routes are proved in photos.routes.test.js.)
//
// DANGER
//   The fake db answers by looking at the SQL text. If someone rewrites a query and its
//   wording no longer matches, the fake returns "nothing" and a test fails. That is a
//   signal to read the test, not a reason to loosen it.
//
// WHAT IT SOLVES
//   Locks: the 3-photo limit, duplicates, order, cover shortcut (image_url), all-or-nothing
//   (rollback), "not found", and that nothing touches the database when the input is bad.
//
// SYSTEM DESIGN PRINCIPLE
//   Test the rules at the cheapest level. Pure checks and a fake db first, real database
//   second (in the routes test).
//
// RULES
//   1. No real database, no network, no timers.
//   2. One idea per test, named with a number so a failure is easy to find.
//
// PRACTICAL EXAMPLE
//   Test 5 sends [close-up, front, back] and checks the INSERTs went in as positions 0, 1, 2
//   and that image_url was set to the close-up (the cover).
//
// DECISIONS
//   The fake db records every call in `calls` (SQL first word + params) so a test reads
//   like a story: BEGIN, lock, DELETE, INSERT, INSERT, UPDATE, SELECT, COMMIT.
//
// WHERE USED
//   Run with the rest of the API tests (npm test in apps/api).
//
// TRADEOFFS
//   + Instant, no setup. - Does not prove the SQL runs on a real database (the routes test does).
//
// HOW TO USE
//   cd apps/api && npx jest tests/productPhotos.service.test.js
// =============================================================================

import {
  readPhotos,
  replacePhotos,
  PhotosError,
  PRODUCT_PHOTO_MAX,
} from '../src/services/productPhotos.service.js';

// PIECE BY PIECE
//   makeDb({ productExists, failOn }) builds the pretend database.
//     - every query is written into `calls` (so we can read the order afterwards)
//     - a SELECT id FROM products answers "found" or "nothing"
//     - the final "SELECT ... FROM product_media" answers with the rows we INSERTed
//     - failOn = a word; a query containing it throws (to test ROLLBACK)
//   Real life: a clerk who writes down every request on a pad and answers from a script.
function makeDb({ productExists = true, failOn = null } = {}) {
  const calls = [];
  const inserted = [];
  return {
    calls,
    async query(sql, params = []) {
      const text = sql.replace(/\s+/g, ' ').trim();
      calls.push({ text, params });
      if (failOn && text.includes(failOn)) throw new Error(`boom on ${failOn}`);

      if (text.startsWith('SELECT id FROM products')) {
        return { rows: productExists ? [{ id: 'p1' }] : [] };
      }
      if (text.startsWith('INSERT INTO product_media')) {
        inserted.push({ id: `m${inserted.length}`, original_url: params[2], position: params[3] });
        return { rows: [] };
      }
      if (text.startsWith('SELECT id, original_url, position FROM product_media')) {
        return { rows: inserted };
      }
      return { rows: [] };
    },
  };
}

const words = (db) => db.calls.map((c) => c.text.split(' ')[0]);

describe('productPhotos.service (Feature 3)', () => {
  test('1. the limit is three photos', () => {
    expect(PRODUCT_PHOTO_MAX).toBe(3);
  });

  test('2. four photos are refused before the database is touched', async () => {
    const db = makeDb();
    await expect(
      replacePhotos(db, 't1', 'p1', ['a', 'b', 'c', 'd'])
    ).rejects.toMatchObject({ code: 'too_many' });
    expect(db.calls).toHaveLength(0);
  });

  test('3. the same address twice is refused before the database is touched', async () => {
    const db = makeDb();
    await expect(
      replacePhotos(db, 't1', 'p1', ['a', 'a'])
    ).rejects.toMatchObject({ code: 'duplicate' });
    expect(db.calls).toHaveLength(0);
  });

  test('4. a product that does not exist rolls back and says not_found', async () => {
    const db = makeDb({ productExists: false });
    await expect(replacePhotos(db, 't1', 'p1', ['a'])).rejects.toMatchObject({ code: 'not_found' });
    expect(words(db)).toEqual(['BEGIN', 'SELECT', 'ROLLBACK']);
  });

  test('5. photos are written at positions 0, 1, 2 and the first one becomes the cover', async () => {
    const db = makeDb();
    const saved = await replacePhotos(db, 't1', 'p1', ['close-up', 'front', 'back']);

    expect(saved.map((p) => [p.url, p.position])).toEqual([
      ['close-up', 0],
      ['front', 1],
      ['back', 2],
    ]);

    const update = db.calls.find((c) => c.text.startsWith('UPDATE products'));
    expect(update.params).toEqual(['p1', 'close-up']); // image_url = the cover
  });

  test('6. the steps run in a safe order: lock, delete old, insert new, set cover, commit', async () => {
    const db = makeDb();
    await replacePhotos(db, 't1', 'p1', ['a', 'b']);
    expect(words(db)).toEqual([
      'BEGIN', 'SELECT', 'DELETE', 'INSERT', 'INSERT', 'UPDATE', 'SELECT', 'COMMIT',
    ]);
    expect(db.calls[1].text).toContain('FOR UPDATE'); // the product row is locked
  });

  test('7. an empty list clears the photos and sets the cover to null', async () => {
    const db = makeDb();
    const saved = await replacePhotos(db, 't1', 'p1', []);
    expect(saved).toEqual([]);
    const update = db.calls.find((c) => c.text.startsWith('UPDATE products'));
    expect(update.params).toEqual(['p1', null]);
  });

  test('8. an owner photo is saved as approved', async () => {
    const db = makeDb();
    await replacePhotos(db, 't1', 'p1', ['a']);
    const insert = db.calls.find((c) => c.text.startsWith('INSERT INTO product_media'));
    expect(insert.text).toContain('approved');
    expect(insert.text).toContain('TRUE');
  });

  test('9. a failure halfway rolls everything back and the error is passed up', async () => {
    const db = makeDb({ failOn: 'INSERT INTO product_media' });
    await expect(replacePhotos(db, 't1', 'p1', ['a', 'b'])).rejects.toThrow('boom');
    expect(words(db).at(-1)).toBe('ROLLBACK');
    expect(words(db)).not.toContain('COMMIT');
  });

  test('10. readPhotos gives null for a missing product and the rows in order otherwise', async () => {
    expect(await readPhotos(makeDb({ productExists: false }), 'p1')).toBeNull();

    const db = makeDb();
    await db.query('INSERT INTO product_media (x) VALUES', ['t', 'p', 'u1', 0]);
    const list = await readPhotos(db, 'p1');
    expect(list).toEqual([{ id: 'm0', url: 'u1', position: 0 }]);
  });

  test('11. PhotosError carries a short code', () => {
    const e = new PhotosError('too_many', 'x');
    expect(e).toBeInstanceOf(Error);
    expect(e.code).toBe('too_many');
  });
});
