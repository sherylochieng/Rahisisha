// =============================================================================
// FILE: apps/web/tests/tailwindContent.test.mjs   (Week 30 Day 5, shared UI kit v1 fix)
// RELATED FILES: apps/web/tailwind.config.js (what it checks), apps/web/docs/tests/tailwindContent.test.md (guide),
//                apps/web/src/lib/theme.js and apps/web/src/lib/stockColumns.js (the files whose classes were not being built)
// WHY THIS FILE EXISTS: on 6 Dec the Stock page broke (titles and cells stacked in one column) because class names written in
//   src/lib were never scanned by Tailwind, so their CSS was never made. This test fails the moment a folder that holds class names is not scanned.
// WHERE USED: cd apps/web && node --test tests/tailwindContent.test.mjs
// WHEN SOMETHING GOES WRONG: read the REAL LIFE line above the failing test; the failure message names the folder to add to tailwind.config.js "content".
// =============================================================================

import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';

const WEB = new URL('..', import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1');
const config = readFileSync(join(WEB, 'tailwind.config.js'), 'utf8');

// Every folder under src/ that Tailwind scans, read from the config text. Example: ['app', 'components', 'lib'].
const scanned = [...config.matchAll(/'\.\/src\/([A-Za-z0-9_-]+)\/\*\*/g)].map((m) => m[1]);

// All .js files under a folder (plain recursion, no packages needed).
function jsFiles(dir) {
  return readdirSync(dir).flatMap((name) => {
    const full = join(dir, name);
    return statSync(full).isDirectory() ? jsFiles(full) : full.endsWith('.js') ? [full] : [];
  });
}

// REAL LIFE: the Stock page grid and the theme recipes live in src/lib; if lib is not scanned the page shows stacked, unstyled rows.
test('1. Tailwind scans app, components and lib', () => {
  for (const folder of ['app', 'components', 'lib']) {
    assert.ok(scanned.includes(folder), `tailwind.config.js "content" does not scan ./src/${folder}/**`);
  }
});

// REAL LIFE: a future folder (say src/styles) that holds class names would break the look the same way; this finds it.
test('2. no unscanned folder under src/ holds Tailwind class strings in code', () => {
  const src = join(WEB, 'src');
  const offenders = [];
  for (const folder of readdirSync(src)) {
    const dir = join(src, folder);
    if (!statSync(dir).isDirectory() || scanned.includes(folder)) continue;
    for (const file of jsFiles(dir)) {
      // Only code lines count (comments may talk about classes): a quoted string holding a responsive or arbitrary-value class.
      const code = readFileSync(file, 'utf8').split('\n').filter((l) => !/^\s*(\/\/|\*|\/\*)/.test(l)).join('\n');
      if (/['"`][^'"`\n]*\b(sm|md|lg|xl):[a-z-]+[^'"`\n]*['"`]/.test(code) || /['"`][^'"`\n]*\b(bg|text|border)-\[[^\]]+\][^'"`\n]*['"`]/.test(code)) {
        offenders.push(relative(WEB, file));
      }
    }
  }
  assert.deepEqual(offenders, [], `these files hold class names but their folder is not in tailwind.config.js content: ${offenders.join(', ')}`);
});
