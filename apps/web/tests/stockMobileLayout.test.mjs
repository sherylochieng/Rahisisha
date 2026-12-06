/**
 * FILE: apps/web/tests/stockMobileLayout.test.mjs   (Week 30 Day 7, phone fix)
 *
 * RELATED FILES
 *  - apps/web/docs/tests/stockMobileLayout.test.md : this test explained.
 *  - apps/web/src/components/owner/StockRow.js, StockToolbar.js : the phone layout being guarded.
 *  - apps/web/src/components/shared/CategoryPicker.js, SortSelect.js, FilterPills.js : the shared controls guarded here.
 *  - apps/web/tests/tailwindContent.test.mjs : the sibling guard (Tailwind must scan src/lib).
 *
 * WHY THIS FILE EXISTS: on a real phone the Stock page broke (names printed one letter per line, the search box hid under the
 * category picker). The desktop looked fine, so nothing failed. This test reads the source and checks that the phone classes
 * are still there.
 * WHY IMPORTANT / DANGER: if someone removes `w-full` from the item box or the search wrapper, nothing crashes and no other
 * test fails; only a phone shows the damage, and buyers' owners (shop owners) mostly use phones.
 * WHAT IT SOLVES: a silent regression guard. Real life: you tidy a class list on desktop, this test goes red before you push.
 * SYSTEM DESIGN: a test in the web tests layer, plain node --test, no browser. Source file -> readFileSync -> string check.
 * SYSTEM DESIGN PRINCIPLE: guard the cause (the classes), not the picture. Cheap, fast, runs in the pre-push hook.
 * RULES: each check names the file and the class so a failure tells you exactly what was removed.
 * HOW TO USE: node --test tests/stockMobileLayout.test.mjs
 * REUSE IN FUTURE PROJECTS: a salon booking app or a school fee tracker can copy this: list the files and the class names that
 * make the phone layout work, and assert they are present.
 * WHEN SOMETHING GOES WRONG: a red test names the file and the class. Open that file, read the (6 Dec, phone fix) comment above the
 * element, put the class back, and open the page at 360px width to look.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

// WHAT THIS IS: reads a source file as text. REAL LIFE: the same file the phone will run.
const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');

// REAL LIFE: without w-full the product name is squeezed to one letter wide on a phone (the screenshot you sent).
test('StockRow gives the item box and the buttons their own full line on a phone', () => {
  const source = read('src/components/owner/StockRow.js');
  assert.ok(source.includes('flex w-full min-w-0 items-center gap-2 sm:w-auto'), 'item box lost w-full sm:w-auto');
  assert.ok(source.includes('flex w-full shrink-0 items-center gap-2 sm:w-auto sm:justify-end'), 'buttons lost w-full');
});

// REAL LIFE: without the wrapper the search box shares a line with the category picker and hides under it.
test('StockToolbar gives the search box its own full line on a phone', () => {
  const source = read('src/components/owner/StockToolbar.js');
  assert.ok(source.includes('flex w-full min-w-0 sm:w-auto sm:flex-1'), 'search wrapper lost w-full');
});

// REAL LIFE: fixed 150px + 170px boxes do not fit side by side on a 360px phone, so they overlapped.
test('Category picker and Sort box share a phone line and keep their desktop widths', () => {
  const picker = read('src/components/shared/CategoryPicker.js');
  const sort = read('src/components/shared/SortSelect.js');
  assert.ok(picker.includes('min-w-0 flex-1 sm:w-[150px] sm:flex-none'), 'picker lost its phone width rule');
  assert.ok(sort.includes('min-w-0 flex-1 appearance-none sm:w-[170px] sm:flex-none'), 'sort lost its phone width rule');
});

// REAL LIFE: without it a thick grey scrollbar shows under the pills on a phone.
test('FilterPills hides the sideways scrollbar', () => {
  const source = read('src/components/shared/FilterPills.js');
  assert.ok(source.includes('[scrollbar-width:none]') && source.includes('[&::-webkit-scrollbar]:hidden'));
});
