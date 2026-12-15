// =============================================================================
// FILE: apps/web/tests/theme.test.mjs   (Week 30 Day 5, Batch C1c web: the shared look)
// RELATED FILES: apps/web/src/lib/theme.js (what it tests), apps/web/src/components/shared/TagPill.js (uses TONES),
//                apps/web/docs/tests/theme.test.md (guide), apps/web/src/lib/stockAdjust.js (the tone words it makes)
// WHY THIS FILE EXISTS: the Orders-style sizes must stay the same on every page; Tailwind also drops any class it cannot read in full.
// WHERE USED: cd apps/web && node --test tests/theme.test.mjs
// WHEN SOMETHING GOES WRONG: read the REAL LIFE line above the failing test.
// =============================================================================

import test from 'node:test';
import assert from 'node:assert/strict';
import { THEME, TONES, STATUS_TONES } from '../src/lib/theme.js';
import { movementTag } from '../src/lib/stockAdjust.js';

// REAL LIFE: the Orders type scale you approved: if someone edits a size by accident, the pages stop matching.
test('1. the theme holds the Orders sizes', () => {
  assert.match(THEME.pageTitle, /text-2xl/);
  assert.match(THEME.pageTitle, /font-display/);
  assert.match(THEME.statLabel, /text-xs/);
  assert.match(THEME.statNumber, /text-2xl/);
  assert.match(THEME.statNumber, /text-brand-orange/);
  assert.match(THEME.hint, /text-xs/);
  assert.match(THEME.pill, /px-3 py-1\.5/);
  assert.match(THEME.pill, /text-xs/);
  assert.match(THEME.statusTag, /text-\[10px\]/);
  assert.match(THEME.cardName, /text-sm font-semibold/);
  assert.match(THEME.cardMeta, /text-xs text-gray-500/);
  assert.match(THEME.rowButton, /h-8 w-\[88px\] text-xs font-bold/);
  assert.match(THEME.searchHeight, /h-11/);
});

// REAL LIFE: Tailwind makes CSS only for complete class words; a half-built "text-${size}" would silently show nothing.
test('2. every theme value is a plain string with no unfinished template pieces', () => {
  for (const [key, value] of Object.entries({ ...THEME, ...TONES, ...STATUS_TONES })) {
    assert.equal(typeof value, 'string', key);
    assert.ok(value.length > 0, key);
    assert.ok(!value.includes('${'), `${key} is built from pieces`);
  }
});

// REAL LIFE: a tag with no colours would show as plain text; every tone movementTag can return needs a colour pair.
test('3. every tone movementTag can return has colours, and the panel is the blue one from the mockup', () => {
  const tones = new Set([
    movementTag({ type: 'import' }).tone, movementTag({ type: 'sale' }).tone, movementTag({ type: 'return' }).tone,
    movementTag({ type: 'adjustment', reason: 'damaged' }).tone, movementTag({ type: 'adjustment', reason: 'stock_count' }).tone,
    movementTag({ type: 'adjustment', reason: 'first_count' }).tone, movementTag({ type: 'release' }).tone,
  ]);
  for (const tone of tones) assert.ok(TONES[tone], `no colours for ${tone}`);
  assert.deepEqual(Object.keys(TONES).sort(), ['amber', 'blue', 'gray', 'green', 'indigo', 'red']);
  // The panel is the touch-of-blue one from the approved mockup (one line in theme.js).
  assert.match(THEME.panel, /border-t-2 border-blue-600 bg-blue-50/);
});

// REAL LIFE: the open card, the lit pill, the lit tab and the lit tile must all say "orange outline on light orange",
// like Orders. If one drifts to navy or blue again, that page stops matching.
test('4. the lit recipes (card, tile, pill, tab) are all orange (the panel under the card is blue by design), and the resting ones are grey', () => {
  assert.match(THEME.cardSelected, /border-brand-orange bg-orange-50/);
  assert.match(THEME.statTileOn, /border-brand-orange bg-orange-50/);
  assert.match(THEME.pillOn, /border-brand-orange bg-orange-100 text-orange-800/);
  assert.match(THEME.tabOn, /border-brand-orange bg-orange-100 text-orange-800/);
  assert.match(THEME.card, /border-gray-200 bg-white/);
  assert.match(THEME.tabDisabled, /text-gray-400 cursor-not-allowed/);
  assert.match(THEME.pillOff, /border-gray-300 bg-white/);
  for (const lit of [THEME.cardSelected, THEME.statTileOn, THEME.pillOn, THEME.tabOn]) {
    assert.ok(!/navy|blue/.test(lit), `a lit recipe still mentions navy or blue: ${lit}`);
  }
});

// REAL LIFE: the grey title bar has to be readable (11px bold capitals), not the faint grey text it used to be.
test('5. the column title bar is a visible grey box with 11px bold capitals', () => {
  assert.match(THEME.columnBar, /bg-gray-100/);
  assert.match(THEME.columnBar, /text-\[11px\] font-bold uppercase/);
});

// REAL LIFE: the Stock status word (In stock, Running low, Sold out, Not counted) needs a colour for each of the four tones.
test('6. STATUS_TONES has all four stock tones', () => {
  assert.deepEqual(Object.keys(STATUS_TONES).sort(), ['low', 'none', 'ok', 'out']);
});

// (Week 31 Day 1, Overview) ADDED: the box for titled Overview cards and the two hint colours.
test('7. the Overview card recipe is the shared grey-200 box (no shadow) and the hints are green and red', () => {
  assert.match(THEME.sectionCard, /rounded-2xl border border-gray-200 bg-white p-4/);
  assert.ok(!/shadow/.test(THEME.sectionCard));
  assert.match(THEME.hintUp, /text-green-700/);
  assert.match(THEME.hintDown, /text-red-700/);
});

// (Week 31 Day 5, plans) REAL LIFE: the plan screens take their note, back button and call-to-action buttons from the theme; if a recipe lost its look, those screens would change at once.
test('(plans) notice, outlineButton, ctaButton and ctaButtonOff are real recipes with the right look', () => {
  assert.match(THEME.notice, /border-amber-200 bg-amber-50/);
  assert.match(THEME.outlineButton, /border-gray-300 bg-white/);
  assert.match(THEME.ctaButton, /bg-brand-orange/);
  assert.match(THEME.ctaButtonOff, /cursor-not-allowed/);
  for (const key of ['notice', 'outlineButton', 'ctaButton', 'ctaButtonOff']) assert.ok(!THEME[key].includes('${'), key);
});
