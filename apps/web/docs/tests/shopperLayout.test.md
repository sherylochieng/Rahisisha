# shopperLayout.test.mjs

**FILE: apps/web/tests/shopperLayout.test.mjs** 

This guide is generated from the file's own header and the comment above every piece of code, so the two always agree. If you change the code, change its comments and re-read this guide.

## RELATED FILES

- [tests/shopperLayout.test.mjs](../../tests/shopperLayout.test.mjs) : the code itself.
- [apps/web/docs/tests/shopperLayout.test.md](shopperLayout.test.md) : the guide for this file.
- [apps/web/src/components/shop/ProductBuyBox.js](../../src/components/shop/ProductBuyBox.js) : ContactButtons.js, ManualPayView.js, CheckoutFlow.js, CheckoutForm.js : the pieces.
- [apps/web/src/app/shop/[slug]/p/[id]/page.js](../../src/app/shop/[slug]/p/[id]/page.js) : checkout/page.js : the pages.
- [apps/web/src/hooks/useManualPay.js](../../src/hooks/useManualPay.js) : apps/web/src/lib/publicApi.js, checkoutApi.js : the data.

## WHY THIS FILE EXISTS

wiring rules that pure functions cannot prove; it reads the source without comment lines.

## HOW TO USE

node --test tests/shopperLayout.test.mjs

## WHEN A TEST FAILS

see the guide; tests 1, 3 and 5 matter most (a closed shop, an unsafe link, a polling loop that never stops).

## LINE BY LINE

Each block below is the real code. The plain-words explanation is the comment that sits above it in the file.

```js
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
```

Plain words: this block is explained by the comments written inside it (see the code above).

```js
const code = (p) =>
  readFileSync(new URL(`../${p}`, import.meta.url), 'utf8')
    .replace(/\r\n/g, '\n').split('\n')
    .filter((l) => !l.trim().startsWith('//') && !l.trim().startsWith('*') && !l.trim().startsWith('/*') && !l.trim().startsWith('{/*'))
    .join('\n');

const box = code('src/components/shop/ProductBuyBox.js');
const contacts = code('src/components/shop/ContactButtons.js');
const manual = code('src/components/shop/ManualPayView.js');
const flow = code('src/components/shop/CheckoutFlow.js');
const form = code('src/components/shop/CheckoutForm.js');
const product = code('src/app/shop/[slug]/p/[id]/page.js');
const checkout = code('src/app/shop/[slug]/checkout/page.js');
const hook = code('src/hooks/useManualPay.js');
const publicApi = code('src/lib/publicApi.js');

// REAL LIFE: if the buying answer fails, the shop must still open; the fetch never throws.
test('1. the buying fetch never throws and falls back through cleanBuying', () => {
  assert.match(publicApi, /export async function fetchStorefrontBuying/);
  assert.match(publicApi, /catch \{\s*return cleanBuying\(null\)/);
});

// REAL LIFE: both shopper pages read the buying answer; an old caller of ProductBuyBox must still work.
test('2. the product and checkout pages read the buying answer, and ProductBuyBox has a default', () => {
  assert.match(product, /fetchStorefrontBuying\(slug\)/);
  assert.match(product, /buying=\{buying\}/);
  assert.match(checkout, /fetchStorefrontBuying\(slug\)/);
  assert.match(box, /buying = DEFAULT_BUYING/);
});

// REAL LIFE: WhatsApp opens in a new tab safely.
test('3. external links open safely and no empty box is drawn', () => {
  assert.match(contacts, /rel: 'noopener noreferrer'/);
  assert.match(contacts, /return null/);
});

// REAL LIFE: a call-only shop must not show the basket buttons; Order now is the only orange button.
test('4. the basket buttons show only when ordering is open', () => {
  assert.match(box, /\{ordering && \(/);
  assert.match(box, /<ContactButtons buttons=\{contacts\}/);
  assert.match(box, /'Order now'/);
  assert.doesNotMatch(contacts, /bg-brand-orange/);
});

// REAL LIFE: the waiting loop must stop when the screen closes, and "paid" comes only from the server.
test('5. the manual pay hook stops its loop and trusts the server', () => {
  assert.match(hook, /let cancelled = false/);
  assert.match(hook, /clearTimeout\(timer\)/);
  assert.match(hook, /orderStatus === 'paid'/);
});

// REAL LIFE: the card button is navy (the owner agreed), the card is one screen, and the WhatsApp link is optional.
test('6. the Pay to screen has a navy I have paid button and an optional WhatsApp link', () => {
  assert.match(manual, /bg-brand-navy/);
  assert.match(manual, /I have paid/);
  assert.match(manual, /\{wa && \(/);
  assert.match(manual, /rel="noopener noreferrer"/);
});

// REAL LIFE: after the order is created the page must know whether to show the card, and a reload must keep showing it.
test('7. the form passes manual and the flow remembers it', () => {
  assert.match(form, /isManualAnswer\(started\.data\)/);
  assert.match(flow, /manual: parsed\.manual === true/);
  assert.match(flow, /mode: saved\.manual \? 'manual' : 'paying'/);
  assert.match(flow, /<ManualPayView/);
});
```

WHAT THIS IS: reads a source file and drops comment lines, so the checks look at real code only.

## WHEN SOMETHING GOES WRONG / WHEN A TEST FAILS

see the guide; tests 1, 3 and 5 matter most (a closed shop, an unsafe link, a polling loop that never stops).

## If you only read this part

- **Why This File Exists:** wiring rules that pure functions cannot prove; it reads the source without comment lines.
- **How To Use:** node --test tests/shopperLayout.test.mjs

## Week 31 Day 4 update (Orders button on the checkout page)

One test was added at the end: **the Orders button is in the header of the shop home, product and checkout pages.**

- **Real life:** Wanjiru is on the checkout page and wants to see her orders. Before this, only the shop home and product pages had the Orders button, so she had to go back to the home page first.
- **How it checks:** it reads each of the three page files (comments removed) and looks for the `OrdersLink` import and the `<OrdersLink slug={slug}` use.
- **When it fails:** a page lost its Orders button. Put `<OrdersLink slug={slug} variant="row" />` back in that page's header. The related file is `apps/web/src/components/shop/OrdersLink.js`.
- **Nothing was removed:** the earlier tests and their sections are unchanged.
