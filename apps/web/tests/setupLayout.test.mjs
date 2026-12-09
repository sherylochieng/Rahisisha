/**
 * FILE: apps/web/tests/setupLayout.test.mjs   (Week 31 Day 2, Setup checklist: layout and safety rules)
 *
 * RELATED FILES:
 *  - apps/web/docs/tests/setupLayout.test.md : the guide for this file.
 *  - apps/web/src/app/(authed)/setup/page.js, setup/payment/page.js, loading.js files, layout.js, dashboard/page.js : the pages.
 *  - apps/web/src/components/owner/SetupCard.js, SetupLine.js, PaymentChoiceForm.js, TrackedShopLinkCard.js, ShopLinkCard.js : the pieces.
 *  - apps/web/src/hooks/useSavePayment.js, useMarkShared.js : the hooks.
 *
 * WHY THIS FILE EXISTS: layout and safety rules that pure functions cannot prove; it reads the source (without comment lines).
 * HOW TO USE: node --test tests/setupLayout.test.mjs
 * WHEN A TEST FAILS: see the guide; tests 1 (loud errors), 4 (layout never breaks) and 6 (auto M-Pesa disabled) matter most.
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

const setupPage = code('src/app/(authed)/setup/page.js');
const payPage = code('src/app/(authed)/setup/payment/page.js');
const layout = code('src/app/(authed)/layout.js');
const dash = code('src/app/(authed)/dashboard/page.js');
const card = code('src/components/owner/SetupCard.js');
const line = code('src/components/owner/SetupLine.js');
const form = code('src/components/owner/PaymentChoiceForm.js');
const tracked = code('src/components/owner/TrackedShopLinkCard.js');
const shopCard = code('src/components/owner/ShopLinkCard.js');
const savePay = code('src/hooks/useSavePayment.js');
const markShared = code('src/hooks/useMarkShared.js');
const loadings = [code('src/app/(authed)/setup/loading.js'), code('src/app/(authed)/setup/payment/loading.js')];

// REAL LIFE: a failed API call must show an error page, never a calm "ready" message.
test('1. the setup pages read through serverGet and do not swallow errors', () => {
  for (const p of [setupPage, payPage]) {
    assert.match(p, /serverGet\(SETUP_API_PATH\)/);
    assert.doesNotMatch(p, /catch/);
    assert.doesNotMatch(p, /'use client'/);
  }
});

// REAL LIFE: the card is drawing only; the form and line are the only browser pieces besides the share wrapper.
test('2. the card is a server piece; the form, line and share wrapper are client pieces', () => {
  assert.doesNotMatch(card, /'use client'/);
  for (const c of [line, form, tracked]) assert.match(c, /^'use client'/);
});

// REAL LIFE: the shop name in the preview comes from the signed-in session, not the address bar.
test('3. the payment page takes the shop name from ownerShop', () => {
  assert.match(payPage, /ownerShop\(\)/);
  assert.match(payPage, /shopName=\{shop\.name\}/);
});

// REAL LIFE: if the setup request fails, every private page must still open.
test('4. the layout catches a failed setup request; Overview has no setup card', () => {
  assert.match(layout, /serverGet\(SETUP_API_PATH\)\.catch\(\(\) => null\)/);
  assert.match(layout, /<SetupLine line=\{setupLine\} \/>/);
  // Overview shows only the thin line (drawn by the layout); the full card lives on the Set up my shop page.
  assert.doesNotMatch(dash, /<SetupCard|setupButton|SETUP_API_PATH/);
  assert.match(setupPage, /<SetupCard card=\{card\} \/>/);
});

// REAL LIFE: the share step must tick from Overview and from /setup, and an old caller of the card must still work.
test('5. the share card reports a share through one wrapper, and the card works without it', () => {
  assert.match(tracked, /onShared=\{markShared\}/);
  assert.match(dash, /<TrackedShopLinkCard/);
  assert.match(setupPage, /<TrackedShopLinkCard/);
  assert.match(shopCard, /onShared\?\.\(\)/);
  assert.match(setupPage, /id="share"/);
});

// REAL LIFE: nobody may pick a payment method that does not work yet.
test('6. automatic M-Pesa is disabled and the form has labelled boxes', () => {
  assert.match(form, /disabled=\{c\.disabled\}/);
  // (Week 31 Day 3) the three boxes moved into one shared component; the form must use it, and the component holds the labels.
  assert.match(form, /<PayDetailsFields idPrefix="pay"/);
  const fields = code('src/components/owner/PayDetailsFields.js');
  assert.match(fields, /htmlFor=\{`\$\{idPrefix\}-number`\}/);
  assert.match(fields, /htmlFor=\{`\$\{idPrefix\}-kind`\}/);
  assert.match(fields, /aria-describedby=\{problems\.number/);
  assert.match(form, /role="progressbar"|What your customer will see/);
});

// REAL LIFE: "Saved" must only appear after the API said yes.
test('7. saved is set only after the request succeeds', () => {
  const afterAwait = savePay.indexOf('await request');
  const savedAt = savePay.indexOf('setSaved(true)');
  assert.ok(afterAwait > -1 && savedAt > afterAwait);
  assert.match(savePay, /paymentProblems\(draft\)/);
});

// REAL LIFE: a failed "shared" message must never break copying the link.
test('8. markShared sends once, never throws, and refreshes', () => {
  assert.match(markShared, /sent\.current/);
  assert.match(markShared, /catch/);
  assert.match(markShared, /router\.refresh\(\)/);
});

// REAL LIFE: the card is accessible: a progress bar with numbers and ticks that are hidden from screen readers.
test('9. the card has an accessible progress bar and a Change link on done steps', () => {
  assert.match(card, /step\.done && \(/);
  assert.match(card, /Change/);
  assert.match(setupPage, /setupStepsView\(setup\)/);
  assert.match(card, /role="progressbar"/);
  assert.match(card, /aria-valuenow=\{card\.percent\}/);
  assert.match(card, /aria-hidden="true"/);
});

// REAL LIFE: the thin line hides itself where the full card already shows.
test('10. the line uses hideSetupLine; loading screens announce themselves', () => {
  assert.match(line, /hideSetupLine\(pathname\)/);
  for (const l of loadings) assert.match(l, /role="status"/);
});
