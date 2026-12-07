/**
 * FILE: apps/web/tests/costsLayout.test.mjs   (Week 31 Day 2, Add costs quick list: layout rules)
 *
 * RELATED FILES:
 *  - apps/web/docs/tests/costsLayout.test.md : the guide for this file.
 *  - apps/web/src/app/(authed)/costs/page.js, loading.js : the page and its placeholder.
 *  - apps/web/src/components/owner/AddCostsForm.js : the form.
 *  - apps/web/src/hooks/useAddCosts.js : the hook.
 *  - apps/web/src/lib/api.js : saveCosts.
 *
 * WHY THIS FILE EXISTS: layout and safety rules cannot be proved by pure functions; this reads the source (without comment lines) and
 *      checks the rules that keep the page honest and consistent.
 * HOW TO USE: node --test tests/costsLayout.test.mjs
 * WHEN A TEST FAILS: see the guide; test 1 (loud errors) and 4 (switch ON by default) protect the owner's profit numbers.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

// WHAT THIS IS: reads a source file and drops comment lines, so the checks look at real code only.
const code = (p) =>
  readFileSync(new URL(`../${p}`, import.meta.url), 'utf8')
    .replace(/\r\n/g, '\n').split('\n')
    .filter((l) => !l.trim().startsWith('//') && !l.trim().startsWith('*') && !l.trim().startsWith('/*') && !l.trim().startsWith('{/*'))
    .join('\n');

const page = code('src/app/(authed)/costs/page.js');
const loading = code('src/app/(authed)/costs/loading.js');
const form = code('src/components/owner/AddCostsForm.js');
const hook = code('src/hooks/useAddCosts.js');
const apiFile = code('src/lib/api.js');

// REAL LIFE: a failed API call must show an error page, never a calm "all done" list.
test('1. the page reads through serverGet and does not swallow errors', () => {
  assert.match(page, /serverGet\(costsApiPath\(params\)\)/);
  assert.doesNotMatch(page, /catch/);
});

// REAL LIFE: the page is a server page; only the form is client code.
test('2. the page is a server component and the form is a client component', () => {
  assert.doesNotMatch(page, /'use client'/);
  assert.match(form, /^'use client';/);
  assert.match(hook, /^'use client';/);
});

// REAL LIFE: an owner with nothing missing sees a calm box and no page numbers.
test('3. an empty list shows EmptyState and page numbers only when there are many pages', () => {
  assert.match(page, /<EmptyState/);
  assert.match(page, /list\.pages > 1/);
});

// REAL LIFE: the owner chose "also fill in my past sales" as the default.
test('4. the switch starts ON', () => {
  assert.match(hook, /useState\(true\)/);
  assert.match(form, /<ToggleSwitch on=\{c\.backfill\}/);
});

// REAL LIFE: a double tap must not send twice, and Save must wait for something valid.
test('5. Save is disabled until valid and ignores a second tap', () => {
  assert.match(hook, /phase !== 'saving'/);
  assert.match(form, /disabled=\{!c\.canSave\}/);
});

// REAL LIFE: a failed save must keep what you typed (retyping 20 costs on a bad network is the worst moment).
test('6. a failed save does not clear the typed costs', () => {
  const afterCatch = hook.split('catch')[1];
  assert.doesNotMatch(afterCatch.split('finally')[0], /setDrafts\(\{\}\)/);
  assert.match(hook, /setDrafts\(\{\}\);\n\s+if \(onSaved\)/);
});

// REAL LIFE: only one Save button, and a row is never a link (typing inside a link is awkward on a phone).
test('7. one Save button and rows are not links', () => {
  assert.equal((form.match(/Save costs/g) || []).length, 1);
  assert.equal((form.match(/<Link/g) || []).length, 1); // only the "Open product" note after saving
});

// REAL LIFE: the switch must be named for a screen reader.
test('8. the switch is labelled', () => {
  assert.match(form, /id="backfill-label"/);
  assert.match(form, /labelId="backfill-label"/);
});

// REAL LIFE: the website must call the API the way the API expects.
test('9. api.saveCosts posts items and backfill to /costs', () => {
  assert.match(apiFile, /saveCosts\(items, backfill = false\)/);
  assert.match(apiFile, /request\('\/costs', \{\s+method: 'POST',\s+body: JSON\.stringify\(\{ items, backfill \}\)/);
});

// REAL LIFE: grey boxes while loading, announced to a screen reader.
test('10. a loading placeholder exists and announces itself', () => {
  assert.match(loading, /role="status" aria-busy="true"/);
});
