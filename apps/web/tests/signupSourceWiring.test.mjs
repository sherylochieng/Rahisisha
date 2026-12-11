// =============================================================================
// FILE: apps/web/tests/signupSourceWiring.test.mjs   (Week 31 Day 5, checks the joined-from pieces are wired together on the website)
// =============================================================================
//
// RELATED FILES
//
//   apps/web/docs/tests/signupSourceWiring.test.md  .. the guide for this file
//   apps/web/src/app/sell/page.js  .. must contain SourceCapture
//   apps/web/src/components/site/SourceCapture.js  .. remembers the word
//   apps/web/src/app/signup/SignupForm.js  .. sends and forgets the word
//   apps/web/src/components/admin/SourceChip.js  .. the one pill
//   apps/web/src/components/admin/ShopsTable.js  .. shows it in rows
//   apps/web/src/components/admin/ShopSummary.js  .. shows it on a shop page
//   apps/web/src/app/admin/(panel)/shops/ShopsBrowser.js  .. the filter
//   apps/web/src/lib/admin/adminApi.js  .. passes the filter
//   apps/web/tests/signupSource.test.mjs  .. proves the rules
//
// -----------------------------------------------------------------------------
//
// WHY THIS FILE EXISTS
//
//   Proves that the pieces are connected: the seller page remembers, the signup form sends and forgets, the admin passes the filter on, and both screens use one chip.
//   Real life: someone removes <SourceCapture /> while redesigning /sell; test 1 fails instead of posters quietly showing zero.
//
// -----------------------------------------------------------------------------
//
// WHY IMPORTANT
//
//   Wiring mistakes give no error: the site works, and the number is silently wrong.
//
// -----------------------------------------------------------------------------
//
// DANGER
//
//   If these tests fail and are ignored, you can lose the poster counts without any visible fault.
//
// -----------------------------------------------------------------------------
//
// WHAT IT SOLVES
//
//   Real life: a refactor of SignupForm drops the source line. Test 2 fails the same day.
//
// -----------------------------------------------------------------------------
//
// SYSTEM DESIGN
//
//   Layer: test (plain node --test).
//
//   Flow: test -> reads the real files as text with comment lines removed.
//   It must never fetch private data or change anything.
//
// -----------------------------------------------------------------------------
//
// SYSTEM DESIGN PRINCIPLE
//
//   Single source of truth, separation of concerns, DRY (one place for each job).
//
// -----------------------------------------------------------------------------
//
// RULES
//
//   1. Check only real code, not comments.
//
//   2. One promise per test.
//
//   3. No screen types its own source word.
//
// -----------------------------------------------------------------------------
//
// WHY IT IS USED
//
//   Used by npm test in apps/web.
//
// -----------------------------------------------------------------------------
//
// PRACTICAL EXAMPLE
//
//   node --test tests/signupSourceWiring.test.mjs
//
// -----------------------------------------------------------------------------
//
// DECISIONS
//
//   Text checks versus rendering the pages: text checks run in milliseconds and catch the wiring that matters; the visual check is done by hand in the browser.
//
// -----------------------------------------------------------------------------
//
// WHERE USED
//
//   npm test in apps/web.
//
// -----------------------------------------------------------------------------
//
// TRADEOFFS
//
//   Gain: fast. Cost: a rewrite that keeps behaviour but changes a line needs the test updated.
//
// -----------------------------------------------------------------------------
//
// HOW TO USE
//
//   Run the command in PRACTICAL EXAMPLE. If one fails, read its name as a sentence and open the guide.
//
// -----------------------------------------------------------------------------
//
// REUSE IN FUTURE PROJECTS
//
//   1. Any project with a tag carried across two pages: copy the pattern.
//
//   2. A booking app: same checks for your pages.
//
//   Copy checklist: copy this file, change the file paths, first test: this file. Rahisisha-specific: the wording and brand colours. General: the structure.
//
// -----------------------------------------------------------------------------
//
// WHEN SOMETHING GOES WRONG
//
//   Test 1 fails: SourceCapture is not on /sell.
//   Test 2 fails: the signup form does not send or forget the word.
//   Test 4 fails: the filter buttons or state changed.
//   Test 7 fails: the rule or the key was copied into another file.
//
// -----------------------------------------------------------------------------
//
// EXPLAINED PIECE BY PIECE
//
//   code() removes comment lines, allSource() lists every source file, and each test checks one connection.
//
// =============================================================================
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

// WHAT THIS IS: finds a path inside apps/web from the tests folder.
const here = (rel) => fileURLToPath(new URL('../' + rel, import.meta.url));

// WHAT THIS IS: reads a file and drops the comment lines, so the checks look only at real code.
const code = (rel) => readFileSync(here(rel), 'utf8').split('\n').filter((l) => !/^\s*(\/\/|\*|\/\*)/.test(l)).join('\n');

// WHAT THIS IS: every .js file under src with comment lines removed, for the "written once" checks.
function allSource(dir = 'src', out = []) {
  for (const name of readdirSync(here(dir))) {
    const rel = `${dir}/${name}`;
    if (statSync(here(rel)).isDirectory()) allSource(rel, out);
    else if (name.endsWith('.js')) out.push({ rel, text: code(rel) });
  }
  return out;
}

const SELL = 'src/app/sell/page.js';
const CAPTURE = 'src/components/site/SourceCapture.js';
const SIGNUP = 'src/app/signup/SignupForm.js';
const CHIP = 'src/components/admin/SourceChip.js';
const TABLE = 'src/components/admin/ShopsTable.js';
const SUMMARY = 'src/components/admin/ShopSummary.js';
const BROWSER = 'src/app/admin/(panel)/shops/ShopsBrowser.js';
const ADMINAPI = 'src/lib/admin/adminApi.js';
const LIB = 'src/lib/signupSource.js';

// REAL LIFE: if this fails, the seller page no longer remembers where the visitor came from, and posters stop being counted with no error anywhere.
test('1. the seller page contains SourceCapture, and it is a thin client component', () => {
  assert.match(code(SELL), /import SourceCapture from '..\/..\/components\/site\/SourceCapture'/);
  assert.match(code(SELL), /<SourceCapture \/>/);
  const src = readFileSync(here(CAPTURE), 'utf8');
  assert.match(src, /^'use client';/m);
  assert.match(code(CAPTURE), /rememberSource\(browserStorage\(\), sourceFromSearch\(window\.location\.search\)\)/);
  assert.match(code(CAPTURE), /return null;/);
  // The page itself stays a server page: no 'use client' on /sell.
  assert.doesNotMatch(readFileSync(here(SELL), 'utf8'), /^'use client';/m);
});

// REAL LIFE: if this fails, the signup form forgets to send the word, or keeps it after signing up so a second account on the same phone is wrongly counted.
test('2. the signup form sends the remembered word and forgets it after success', () => {
  const src = code(SIGNUP);
  assert.match(src, /source:\s+recallSource\(browserStorage\(\)\)/);
  assert.match(src, /await api\.signup\(body\);\s*forgetSource\(browserStorage\(\)\);/);
  assert.match(src, /from '..\/..\/lib\/signupSource'/);
});

// REAL LIFE: if this fails, the admin list can no longer be asked for one source and Poster shows every shop.
test('3. the admin api passes the source filter on', () => {
  const src = code(ADMINAPI);
  assert.match(src, /listShops\(\{ status, verified, q, cursor, limit, source \} = \{\}\)/);
  assert.match(src, /if \(source\) params\.set\('source', source\);/);
});

// REAL LIFE: if this fails, the Joined from buttons stop restarting the list, or they use their own words instead of the shared ones.
test('4. the shops browser has the Joined from filter and uses the shared buttons', () => {
  const src = code(BROWSER);
  assert.match(src, /import \{ SOURCE_FILTER_OPTIONS \} from '..\/..\/..\/..\/lib\/signupSource'/);
  assert.match(src, /filters: \{ status, verified, q, source \}/);
  assert.match(src, /<FilterPills label="Joined from" options=\{SOURCE_FILTER_OPTIONS\} value=\{source\} onChange=\{setSource\} \/>/);
});

// REAL LIFE: if this fails, the list and the shop page show the label in two different ways.
test('5. both admin screens use the one SourceChip', () => {
  for (const rel of [TABLE, SUMMARY]) {
    assert.match(code(rel), /import SourceChip from '.\/SourceChip'/, rel);
    assert.match(code(rel), /<SourceChip source=\{shop\.signupSource\} \/>/, rel);
  }
  assert.match(code(TABLE), /'Joined from', 'Joined'/);
  assert.match(code(SUMMARY), /term="Joined from"/);
});

// REAL LIFE: if this fails, the chip writes raw HTML from a database word into the admin page.
test('6. the chip cleans the word and writes no raw HTML', () => {
  const src = code(CHIP);
  assert.match(src, /cleanSource\(source\)/);
  assert.doesNotMatch(src, /dangerouslySetInnerHTML/);
  for (const f of allSource().filter((x) => x.rel === LIB || x.rel === CAPTURE)) assert.doesNotMatch(f.text, /dangerouslySetInnerHTML|innerHTML/, f.rel);
});

// REAL LIFE: if this fails, the rule is copied into a second file and a later change fixes one copy only.
test('7. the rule and the storage key are written once', () => {
  const owners = (text) => allSource().filter((f) => f.text.includes(text)).map((f) => f.rel);
  assert.deepEqual(owners("'rb_signup_source'"), [LIB]);
  assert.deepEqual(owners('[a-z0-9_-]{1,30}'), [LIB]);
});

// REAL LIFE: if this fails, nothing outside the lib decides which sources exist, so a new word needs edits in many places.
test('8. no screen types a source word of its own', () => {
  for (const rel of [TABLE, SUMMARY, CHIP, SIGNUP, CAPTURE]) assert.doesNotMatch(code(rel), /'poster'/, rel);
});
