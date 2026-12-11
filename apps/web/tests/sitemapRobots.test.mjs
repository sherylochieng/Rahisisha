// =============================================================================
// FILE: apps/web/tests/sitemapRobots.test.mjs   (Week 31 Day 5, the sitemap and robots.txt)
// =============================================================================
//
// RELATED FILES
//   apps/web/docs/tests/sitemapRobots.test.md  .. the guide for this file
//   apps/web/src/app/sitemap.js  .. the list of public pages (called directly)
//   apps/web/src/app/robots.js  .. the rules for search engines (called directly)
//   apps/web/src/lib/siteUrl.js  .. builds the addresses
//   apps/web/tests/siteUrl.test.mjs  .. checks the address helper
//
// WHY THIS FILE EXISTS
//   Proves the sitemap lists every public page at your real address, and that robots.txt allows all of them, blocks private paths and points to the real sitemap.
//
// WHY IMPORTANT
//   Search is one way a new owner or shopper may first find you. A wrong address or a blocked page quietly costs you visitors.
//
// DANGER
//   If this fails, Google may look for you at a wrong address, miss a public page, or be told not to read a page you want found.
//
// WHAT IT SOLVES
//   Real life: you add a new public page to the sitemap and forget robots.js. The test tells you the page is blocked.
//
// SYSTEM DESIGN
//   Layer: test (plain node --test). It imports the real files and reads their output, never changes any file.
//
// SYSTEM DESIGN PRINCIPLE
//   Test the real behaviour, one reason per test.
//
// RULES
//   - One reason per test, each with a REAL LIFE comment.
//   - The tests use no network and no settings, so they give the same answer on every machine.
//
// WHY IT IS USED
//   Run by npm test in apps/web and by CI.
//
// PRACTICAL EXAMPLE
//   node --test tests/sitemapRobots.test.mjs
//
// DECISIONS
//   The real sitemap() and robots() functions are called directly, because they are plain functions with no Next.js code inside.
//
// WHERE USED
//   npm test and CI.
//
// TRADEOFFS
//   Gain: wrong addresses are caught in seconds. Cost: when you add a public page you update the expected list here on purpose.
//
// HOW TO USE
//   cd apps/web && npm test. Example: node --test tests/sitemapRobots.test.mjs
//
// REUSE IN FUTURE PROJECTS
//   1. Salon app: the same checks with the salon pages.
//   2. Farm produce marketplace: the same checks with /produce and /farms.
//   Copy checklist: this file and the files it imports. No extra packages.
//
// WHEN A TEST FAILS
//   Read the test name as a sentence, find its REAL LIFE line, then open src/app/sitemap.js or src/app/robots.js and fix the entry it names.
//
// EXPLAINED PIECE BY PIECE
//   sitemap() and robots() are called like normal functions; each test checks one fact about what they return.
// =============================================================================
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

import sitemap from '../src/app/sitemap.js';
import robots from '../src/app/robots.js';
import { SITE_URL } from '../src/lib/siteUrl.js';

// WHAT THIS IS: the list of entries the sitemap gives to Google, called like a normal function.
const entries = sitemap();
// WHAT THIS IS: the path of each entry, for example '/sell' (the home page is '/').
const paths = entries.map((e) => e.url.slice(SITE_URL.length) || '/');
// WHAT THIS IS: the rules robots.txt gives to every search engine.
const rules = robots().rules[0];
// WHAT THIS IS: the public pages that must be in the sitemap.
const PUBLIC = ['/', '/login', '/signup', '/sell', '/explore', '/shops', '/contact'];

// REAL LIFE: Google must be sent to your real domain, not to one you do not own.
test('1. every sitemap address starts with the real site address', () => {
  assert.ok(entries.length > 0);
  for (const e of entries) assert.ok(e.url.startsWith(SITE_URL), e.url);
});

// WHAT THIS IS: reads a source file and drops comment lines, so only real code is matched (the comments may still mention the old address as history).
const code = (f) => readFileSync(new URL(f, import.meta.url), 'utf8').split('\n').filter((l) => !/^\s*\/\//.test(l)).join('\n');

// REAL LIFE: the old address must be gone from the code for good.
test('2. the old address rahisisha.co.ke is not in the code of sitemap.js or robots.js', () => {
  for (const f of ['../src/app/sitemap.js', '../src/app/robots.js']) assert.doesNotMatch(code(f), /rahisisha\.co\.ke/);
});

// REAL LIFE: the become-a-seller page must be findable by owners who search.
test('3. the sitemap lists all seven public pages', () => {
  for (const p of PUBLIC) assert.ok(paths.includes(p), `missing ${p}`);
});

// REAL LIFE: a page listed twice confuses search engines about which one is real.
test('4. no page is listed twice', () => {
  assert.equal(new Set(paths).size, paths.length);
});

// REAL LIFE: private pages must never be handed to Google.
test('5. no private page is in the sitemap', () => {
  for (const p of paths) assert.doesNotMatch(p, /^\/(dashboard|admin|api|orders|payments|products|settings|setup|wallet|stock|sales|today|customers|costs|inbox|reports)/);
});

// REAL LIFE: the sitemap is only useful if every page in it is also allowed in robots.txt.
test('6. every sitemap page is allowed in robots.txt', () => {
  for (const p of paths) assert.ok(rules.allow.includes(p), `robots.js does not allow ${p}`);
});

// REAL LIFE: private paths must stay hidden from search results.
test('7. robots.txt keeps the dashboard, admin and API hidden', () => {
  for (const p of ['/dashboard', '/admin', '/api/']) assert.ok(rules.disallow.includes(p), p);
});

// REAL LIFE: no page may be both allowed and blocked.
test('8. nothing is both allowed and blocked', () => {
  for (const a of rules.allow) assert.ok(!rules.disallow.includes(a), a);
});

// REAL LIFE: search engines find the sitemap through robots.txt, so that address must be the real one.
test('9. robots.txt points to the sitemap on the real address', () => {
  assert.equal(robots().sitemap, SITE_URL + '/sitemap.xml');
});

// REAL LIFE: every entry must tell Google how often the page changes and how important it is.
test('10. every entry has a change frequency and a priority between 0 and 1', () => {
  for (const e of entries) {
    assert.ok(['always', 'hourly', 'daily', 'weekly', 'monthly', 'yearly', 'never'].includes(e.changeFrequency), e.url);
    assert.ok(e.priority >= 0 && e.priority <= 1, e.url);
  }
});
