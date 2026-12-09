/**
 * FILE: apps/web/tests/setupLayout2.test.mjs   (Week 31 Day 4, wiring of the tracker, banner and Automatic M-Pesa panel)
 *
 * RELATED FILES:
 *  - apps/web/docs/tests/setupLayout2.test.md : the guide for this file.
 *  - apps/web/src/components/owner/SetupTracker.js, SetupTrackerLoader.js, NextStepBanner.js, AutoMpesaPanel.js : checked here.
 *  - apps/web/src/components/owner/BuyingForm.js, apps/web/src/hooks/useDisclosure.js : checked here.
 *  - apps/web/src/app/(authed)/setup/buying/page.js, shop-profile/page.js, products/new/page.js : pages that show the strip.
 *  - apps/web/src/components/shop/CheckoutForm.js, CheckoutFlow.js, apps/web/src/app/shop/[slug]/checkout/page.js : the checkout words.
 *
 * WHY THIS FILE EXISTS: pieces tested alone can still be wired wrong. These text checks (comment lines stripped) catch a missing line without a browser.
 * WHY IMPORTANT: the sandbox cannot run next build, so this is the safety net for the JSX wiring.
 * DANGER: if the "no input box" test is removed, someone could add a key entry box to an information-only panel.
 * HOW TO USE: node --test tests/setupLayout2.test.mjs
 * HOW TO USE THIS WHEN A TEST FAILS: read the test name, find its REAL LIFE line; 1-2 = strip missing or breaks pages, 3-4 = banner or panel wrong, 5 = checkout words wrong.
 * REUSE IN FUTURE PROJECTS: copy the `code` helper and write one regex per wiring rule.
 *
 * WHAT IT SOLVES:
 *      Real life: someone removes the strip line from the Add product page, or adds an input box to the Automatic M-Pesa panel. These tests fail before the owner ever sees it.
 *
 * SYSTEM DESIGN:
 *      Layer: test (text checks on source files, comments stripped). Flow: test -> reads the .js files -> regex assertions. It needs no build and no browser.
 *
 * SYSTEM DESIGN PRINCIPLE:
 *      Defence in depth for wiring: the pure rules are tested elsewhere; this file guards the thin lines that connect them to pages.
 *
 * RULES:
 *      1. Strip comment lines first so a comment cannot satisfy a check. 2. One wiring rule per test. 3. Prefer a specific line over a vague word.
 *
 * WHY IT IS USED:
 *      The sandbox cannot run next build, so these checks are the safety net for the JSX wiring.
 *
 * PRACTICAL EXAMPLE:
 *      Test 4 reads AutoMpesaPanel.js and fails if it contains an input, textarea or select: that panel must stay information only.
 *
 * DECISIONS:
 *      Text checks instead of rendering components: fast, no extra libraries. The cost is that they look for exact lines, so a harmless rename means updating the check.
 *
 * WHERE USED:
 *      Runs with the whole web suite; the same style is used by buyingLayout.test.mjs and shopperLayout.test.mjs.
 *
 * TRADEOFFS:
 *      Gain: catches missing wiring cheaply. Cost: brittle to renames; keep patterns short and meaningful.
 *
 * WHEN SOMETHING GOES WRONG:
 *      A test fails after you rename a prop -> update the pattern if the rename is intended. Test 4 fails -> an input box was added to the panel: do not add key entry there.
 *
 * EXPLAINED PIECE BY PIECE:
 *      code(path) reads a file without comments. Test 1 the strip on three pages, 2 the loader's error rule, 3 the banner wiring, 4 the panel, 5 the checkout words.
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

// WHAT THIS IS: reads a file and drops comment lines so the checks look at real code only.
const code = (p) =>
  readFileSync(new URL(`../${p}`, import.meta.url), 'utf8')
    .replace(/\r\n/g, '\n').split('\n')
    .filter((l) => !l.trim().startsWith('//') && !l.trim().startsWith('*') && !l.trim().startsWith('/*') && !l.trim().startsWith('{/*'))
    .join('\n');

// REAL LIFE: the three step pages each show the strip with their own step highlighted.
test('1. the three step pages show the strip for their own step', () => {
  assert.match(code('src/app/(authed)/setup/buying/page.js'), /<SetupTrackerLoader current="payment" \/>/);
  assert.match(code('src/app/(authed)/shop-profile/page.js'), /<SetupTrackerLoader current="profile" \/>/);
  assert.match(code('src/app/(authed)/products/new/page.js'), /<SetupTrackerLoader current="product" \/>/);
});

// REAL LIFE: a failed strip must not break the form the owner came to use, but a login redirect must still happen.
test('2. the loader swallows errors but re-throws login redirects', () => {
  const l = code('src/components/owner/SetupTrackerLoader.js');
  assert.match(l, /NEXT_REDIRECT/);
  assert.match(l, /if \(isRedirect\(err\)\) throw err/);
  assert.match(l, /return null/);
  assert.match(code('src/app/(authed)/setup/buying/page.js'), /serverGetOptional\(SETUP_API_PATH\)\.catch\(\(\) => null\)/);
});

// REAL LIFE: the banner shows only after a real save, with the next step from the refreshed setup answer.
test('3. the buying form shows the banner only when saved', () => {
  const f = code('src/components/owner/BuyingForm.js');
  assert.match(f, /<NextStepBanner show=\{f\.saved\}/);
  assert.match(f, /next=\{nextStep\}/);
  assert.match(code('src/app/(authed)/setup/buying/page.js'), /nextStepView\(setup, \{ saved: 'payment' \}\)/);
  assert.match(code('src/components/owner/NextStepBanner.js'), /if \(!show\) return null/);
});

// REAL LIFE: the Automatic M-Pesa help is information only. A key box here would be a secrets leak waiting to happen.
test('4. the Automatic M-Pesa panel has no input boxes and opens through the shared hook', () => {
  const p = code('src/components/owner/AutoMpesaPanel.js');
  assert.doesNotMatch(p, /<input|<textarea|<select/);
  assert.match(p, /rel="noopener noreferrer"/);
  assert.match(p, /supportHref\('automatic M-Pesa', shopName\)/);
  const f = code('src/components/owner/BuyingForm.js');
  assert.match(f, /useDisclosure\(false\)/);
  assert.match(f, /<AutoMpesaPanel shopName=\{shopName\} onClose=\{auto\.hide\}/);
});

// REAL LIFE: the hand-pay shop's checkout page passes the flag all the way to the button.
test('5. the checkout page passes handPay to the form words', () => {
  assert.match(code('src/app/shop/[slug]/checkout/page.js'), /handPay=\{buying\.handPay\}/);
  assert.match(code('src/components/shop/CheckoutFlow.js'), /handPay=\{handPay\}/);
  const form = code('src/components/shop/CheckoutForm.js');
  assert.match(form, /checkoutWords\(handPay, formatKes\(totalCents\)\)/);
  assert.match(form, /\{busy \? words\.busy : words\.button\}/);
  assert.doesNotMatch(form, /with M-Pesa`/, 'the old fixed button text must be gone');
});
