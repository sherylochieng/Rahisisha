# siteUrl.js

**FILE: apps/web/src/lib/siteUrl.js** 

This guide is generated from the file's own header and the comment above every piece of code, so the two always agree. If you change the code, change its comments and re-read this guide.

## RELATED FILES

- [src/lib/siteUrl.js](../../../src/lib/siteUrl.js) : the code itself.
- [apps/web/docs/src/lib/siteUrl.md](siteUrl.md) : .. the guide for this file
- [apps/web/src/app/sitemap.js](../../../src/app/sitemap.js) : .. builds every page address with siteUrl
- [apps/web/src/app/robots.js](../../../src/app/robots.js) : .. builds the sitemap address with siteUrl
- [apps/web/tests/siteUrl.test.mjs](../../../tests/siteUrl.test.mjs) : .. tests the address rules
- [apps/web/tests/sitemapRobots.test.mjs](../../../tests/sitemapRobots.test.mjs) : .. checks the sitemap and robots use it

## WHY THIS FILE EXISTS

One small helper that holds the real public address of Rahisisha Biashara and builds the full address of any page from it.

## WHY IMPORTANT

Google reads sitemap.xml and robots.txt to find your pages. If they carry the wrong address, search engines look for you at a door that is not yours.

## DANGER

A wrong address here goes into the sitemap and robots.txt of the live site. Google would then try rahisisha.co.ke, an address you do not own, and your real pages would be found later or not at all. You would notice it only as low search traffic.

## WHAT IT SOLVES

Real life: you move to another domain next year. You change one line here, and every address in the sitemap and robots.txt follows. It is like changing the number on your shop board once, not on every flyer.

## SYSTEM DESIGN PRINCIPLE

Single source of truth, pure functions, safe defaults.

## SYSTEM DESIGN

Layer: lib (pure data or rules).
  Flow: sitemap.js and robots.js -> [siteUrl.js] -> full address strings (nothing to fetch, nothing stored).
  It must never fetch private data or change anything.

## RULES

- The real address is written in one place only.
  - A slash at the end never creates a double slash.
  - An empty setting falls back to the real address.
  - The home page address has no trailing slash, as before.
  - Pure functions: no fetching, no state.

## WHY IT IS USED

Used by sitemap.js and robots.js.

## PRACTICAL EXAMPLE

import { siteUrl } from '../lib/siteUrl.js';  then  url: siteUrl('/sell')

## DECISIONS

A tiny shared helper (single source of truth) instead of typing the address in each file. An optional NEXT_PUBLIC_SITE_URL setting is allowed for a staging site, but nothing needs it in production.

## WHERE USED

sitemap.js and robots.js.

## TRADEOFFS

Gain: the address changes in one place and is tested. Cost: one more small file. Change it if you ever need per-environment addresses beyond one setting.

## HOW TO USE

Call siteUrl('/page') wherever a full public address is needed. Example: a share link in an email would use siteUrl('/sell').

## REUSE IN FUTURE PROJECTS

1. Salon booking app: copy the file, change DEFAULT_SITE_URL to the salon's domain, use siteUrl in its sitemap.
  2. School fee tracker: same file, for the links inside SMS reminders.
  Copy checklist: this file + its tests, and set DEFAULT_SITE_URL. No extra packages. Rahisisha-specific: the wording and brand colours. General: the structure.

## WHEN SOMETHING GOES WRONG

Symptom: Google shows the old address. Cause: the sitemap was cached by Google or DEFAULT_SITE_URL is wrong. Where to look: open rahisishabiashara.com/sitemap.xml in a browser and read the first address. Symptom: a link has a double slash. Cause: cleanBase was bypassed; the test names it.

## EXPLAINED PIECE BY PIECE

cleanBase trims spaces and end slashes; SITE_URL is the real address (or the optional setting); siteUrl adds a page path to it.
DEFAULT_SITE_URL: the real public address of Rahisisha Biashara. This is the only place the address is written.

## LINE BY LINE

Each block below is the real code. The plain-words explanation is the comment that sits above it in the file.

```js
const DEFAULT_SITE_URL = 'https://rahisishabiashara.com';
```

Plain words: this block is explained by the comments written inside it (see the code above).

```js
export function cleanBase(base) {
  const b = String(base || '').trim().replace(/\/+$/, '');
  return b || DEFAULT_SITE_URL;
}
```

cleanBase(base): tidies an address so a slash at the end never makes a double slash later.   cleanBase('https://rahisishabiashara.com/ ') -> 'https://rahisishabiashara.com'   An empty or missing value falls back to the real address, so a blank setting can never produce a broken link.

```js
export const SITE_URL = cleanBase(process.env.NEXT_PUBLIC_SITE_URL);
```

SITE_URL: the address every public link is built from. In production nothing is set, so it is the real address. If you ever need another address (for example a staging site on Vercel), set NEXT_PUBLIC_SITE_URL and nothing else changes.

```js
export function siteUrl(path = '/', base = SITE_URL) {
  const root = cleanBase(base);
  const p = String(path || '').trim();
  if (p === '' || p === '/') return root;
  return root + (p.startsWith('/') ? p : '/' + p);
}
```

siteUrl(path, base): the full address of one page.   siteUrl('/')         -> 'https://rahisishabiashara.com'            (the home page has no trailing slash, as before)   siteUrl('/sell')     -> 'https://rahisishabiashara.com/sell'   siteUrl('sell')      -> 'https://rahisishabiashara.com/sell'       (a missing first slash is added) base is only for tests; normal code never passes it.

## WHEN SOMETHING GOES WRONG / WHEN A TEST FAILS

Symptom: Google shows the old address. Cause: the sitemap was cached by Google or DEFAULT_SITE_URL is wrong. Where to look: open rahisishabiashara.com/sitemap.xml in a browser and read the first address. Symptom: a link has a double slash. Cause: cleanBase was bypassed; the test names it.

## If you only read this part

- **Why This File Exists:**   One small helper that holds the real public address of Rahisisha Biashara and builds the full address of any page from it.
- **What It Solves:**   Real life: you move to another domain next year. You change one line here, and every address in the sitemap and robots.txt follows. It is like changing the number on your shop board once, not on every flyer.
- **How To Use:**   Call siteUrl('/page') wherever a full public address is needed. Example: a share link in an email would use siteUrl('/sell').

## UPDATE (Week 31 Day 5, Open Graph)

Two more files now use this helper: [shareMeta.js](shareMeta.md) (gives the link-preview card a full page address and a full picture address) and [layout.js](../app/layout.md) (uses SITE_URL as metadataBase). Nothing in siteUrl.js changed; only its RELATED FILES grew.

Nothing was removed from this guide by this update.
