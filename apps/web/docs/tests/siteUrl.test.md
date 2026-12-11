# siteUrl.test.mjs

**FILE: apps/web/tests/siteUrl.test.mjs** 

This guide is generated from the file's own header and the comment above every piece of code, so the two always agree. If you change the code, change its comments and re-read this guide.

## RELATED FILES

- [tests/siteUrl.test.mjs](../../tests/siteUrl.test.mjs) : the code itself.
- [apps/web/docs/tests/siteUrl.test.md](siteUrl.test.md) : .. the guide for this file
- [apps/web/src/lib/siteUrl.js](../../src/lib/siteUrl.js) : .. the helper tested here
- [apps/web/tests/sitemapRobots.test.mjs](../../tests/sitemapRobots.test.mjs) : .. checks the sitemap and robots that use it

## WHY THIS FILE EXISTS

Proves that the public address helper always gives a clean full address: the right domain, no double slashes, a safe fallback.

## WHY IMPORTANT

Every address in the sitemap and robots.txt is built by this helper. One bad rule here puts a wrong address in front of Google.

## DANGER

If this fails, the sitemap or robots.txt may carry a broken or wrong address and search engines will not find your pages.

## WHAT IT SOLVES

Real life: someone sets the site address with a slash at the end. The test shows it still gives a clean address.

## SYSTEM DESIGN PRINCIPLE

Test the real behaviour, one reason per test.

## SYSTEM DESIGN

Layer: test (plain node --test). It imports the real files and reads their output, never changes any file.

## RULES

- One reason per test, each with a REAL LIFE comment.
  - The tests use no network and no settings, so they give the same answer on every machine.

## WHY IT IS USED

Run by npm test in apps/web and by CI.

## PRACTICAL EXAMPLE

node --test tests/siteUrl.test.mjs

## DECISIONS

The real sitemap() and robots() functions are called directly, because they are plain functions with no Next.js code inside.

## WHERE USED

npm test and CI.

## TRADEOFFS

Gain: wrong addresses are caught in seconds. Cost: when you add a public page you update the expected list here on purpose.

## HOW TO USE

cd apps/web && npm test. Example: node --test tests/siteUrl.test.mjs

## REUSE IN FUTURE PROJECTS

1. Salon app: the same checks for the salon domain.
  2. School fee tracker: the same checks for SMS links.
  Copy checklist: this file and the files it imports. No extra packages.

## WHEN A TEST FAILS

Read the test name as a sentence, find its REAL LIFE line, then open src/lib/siteUrl.js and fix the rule it names.

## EXPLAINED PIECE BY PIECE

Each test calls siteUrl or cleanBase with one input and checks the exact output.

## LINE BY LINE

Each block below is the real code. The plain-words explanation is the comment that sits above it in the file.

```js
import test from 'node:test';
import assert from 'node:assert/strict';
```

Plain words: this block is explained by the comments written inside it (see the code above).

```js
import { SITE_URL, cleanBase, siteUrl } from '../src/lib/siteUrl.js';
```

Plain words: this block is explained by the comments written inside it (see the code above).

```js
const REAL = 'https://rahisishabiashara.com';
```

WHAT THIS IS: the real address of the site, written once here so a typo in the helper is caught.

```js
test('1. with no setting the address is the real domain rahisishabiashara.com', () => {
  assert.equal(cleanBase(undefined), REAL);
  assert.equal(cleanBase(''), REAL);
  assert.equal(cleanBase('   '), REAL);
});
```

REAL LIFE: the live sitemap must carry your real domain, not an old one.

```js
test('2. a slash or spaces at the end are removed', () => {
  assert.equal(cleanBase(' https://example.com/ '), 'https://example.com');
  assert.equal(cleanBase('https://example.com///'), 'https://example.com');
});
```

REAL LIFE: a slash at the end of a setting must not create a double slash in every link.

```js
test('3. the home page address has no trailing slash', () => {
  assert.equal(siteUrl('/', REAL), REAL);
  assert.equal(siteUrl('', REAL), REAL);
  assert.equal(siteUrl(undefined, REAL), REAL);
});
```

REAL LIFE: the home page address has no slash at the end, as it was before.

```js
test('4. a page address is the domain plus the path', () => {
  assert.equal(siteUrl('/sell', REAL), REAL + '/sell');
  assert.equal(siteUrl('/shops', REAL), REAL + '/shops');
  assert.equal(siteUrl('/sitemap.xml', REAL), REAL + '/sitemap.xml');
});
```

REAL LIFE: every other page is the domain plus its path.

```js
test('5. a missing first slash is added', () => {
  assert.equal(siteUrl('sell', REAL), REAL + '/sell');
});
```

REAL LIFE: a path typed without its first slash must still work.

```js
test('6. a base with a slash at the end gives no double slash', () => {
  assert.equal(siteUrl('/sell', REAL + '/'), REAL + '/sell');
});
```

REAL LIFE: a base with a slash at the end must not give //sell.

```js
test('7. SITE_URL is a clean https address', () => {
  assert.match(SITE_URL, /^https?:\/\/[^/]+$/);
});
```

REAL LIFE: the address used by the live site must be https and have no slash at the end.

```js
test('8. the old address rahisisha.co.ke is not the default', () => {
  assert.doesNotMatch(cleanBase(undefined), /rahisisha\.co\.ke/);
});
```

REAL LIFE: the old address must never come back.

## WHEN SOMETHING GOES WRONG / WHEN A TEST FAILS

Read the test name as a sentence, find its REAL LIFE line, then open src/lib/siteUrl.js and fix the rule it names.

## If you only read this part

- **Why This File Exists:**   Proves that the public address helper always gives a clean full address: the right domain, no double slashes, a safe fallback.
- **What It Solves:**   Real life: someone sets the site address with a slash at the end. The test shows it still gives a clean address.
- **How To Use:**   cd apps/web && npm test. Example: node --test tests/siteUrl.test.mjs
