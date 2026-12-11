# sitemap.js

**FILE: apps/web/src/app/sitemap.js** 

This guide is generated from the file's own header and the comment above every piece of code, so the two always agree. If you change the code, change its comments and re-read this guide.

## RELATED FILES

- [src/app/sitemap.js](../../../src/app/sitemap.js) : the code itself.
- [apps/web/docs/src/app/sitemap.md](sitemap.md) : .. the guide for this file
- [apps/web/src/lib/siteUrl.js](../../../src/lib/siteUrl.js) : .. builds every address
- [apps/web/src/app/robots.js](../../../src/app/robots.js) : .. points search engines to this sitemap and must allow the same pages
- [apps/web/tests/sitemapRobots.test.mjs](../../../tests/sitemapRobots.test.mjs) : .. checks addresses, pages and that robots does not block them

## WHY THIS FILE EXISTS

Next.js turns this file into /sitemap.xml, the list of public pages you give to Google so it can find and show them.

## WHY IMPORTANT

Search is how a new shop owner or shopper may first meet Rahisisha Biashara. The list must carry your real address and every public page, not only three.

## DANGER

It used to say rahisisha.co.ke, an address you do not own, and it listed only the home, login and sign up pages. Google was sent to the wrong door and never told about /sell, /explore, /shops or /contact. You would see it only as low search traffic.

## WHAT IT SOLVES

Real life: an owner in Kisumu searches sell online Kenya. Google can only show your become-a-seller page if the sitemap told it the page exists at your real address.

## SYSTEM DESIGN PRINCIPLE

Single source of truth for the address (siteUrl.js), least exposure (only public pages are listed).

## SYSTEM DESIGN

Layer: Next.js metadata route (server). Google -> /sitemap.xml -> [sitemap()] -> list of { url, lastModified, changeFrequency, priority }. It must never list private pages (dashboard, admin, orders) or per-shop pages. Scaling: a fixed short list, so 1 shop or 10,000 shops costs the same.

## RULES

- Every url is built with siteUrl, never typed.
  - Only public pages: home, sell, explore, shops, contact, signup, login.
  - Private pages never appear here.
  - Every page here must also be allowed in robots.js (a test checks it).

## WHY IT IS USED

Google and Bing request /sitemap.xml themselves; nothing in the app calls it.

## PRACTICAL EXAMPLE

Open https://rahisishabiashara.com/sitemap.xml: you see seven addresses that start with your real domain.

## DECISIONS

Kept the three original entries and their comments and added four more, instead of rebuilding the list from a data file, so your explanations stay beside each entry.

## WHERE USED

Served by Next.js at /sitemap.xml.

## TRADEOFFS

Gain: one honest list. Cost: a new public page must be added here by hand (the test reminds you only about consistency with robots.js, not about forgetting a new page).

## HOW TO USE

To add a public page, copy one entry, change the path inside siteUrl('/...'), the frequency and the priority, add the same path to robots.js allow, run npm test.

## REUSE IN FUTURE PROJECTS

1. Salon booking app: copy the file, change the address and the list of public pages.
  2. Farm produce marketplace: add one entry per public page such as /produce and /farms.
  Copy checklist: this file, siteUrl.js and the test. Rahisisha-specific: the page list. General: the shape Next.js expects from sitemap and robots.

## WHEN SOMETHING GOES WRONG

Symptom: /sitemap.xml shows the old address. Cause: an old build is served; rebuild and redeploy. Symptom: test says a page is blocked. Cause: the path is in the sitemap but missing from robots.js allow.

## EXPLAINED PIECE BY PIECE

sitemap() returns a list. Each entry is one page: its full address, when it changed, how often it changes and how important it is. The old comments inside are kept.
sitemap.js — gives Google a list of all public pages
Next.js generates /sitemap.xml automatically from this file

## LINE BY LINE

Each block below is the real code. The plain-words explanation is the comment that sits above it in the file.

```js
import { siteUrl } from '../lib/siteUrl.js';
```

Plain words: this block is explained by the comments written inside it (see the code above).

```js
export default function sitemap() {
  return [
    {
      url: siteUrl('/'),
      // (Week 31 Day 5) the address now comes from siteUrl, which holds the real domain rahisishabiashara.com in one place. It said rahisisha.co.ke before.
      // Your home page
      lastModified: new Date(),
      // lastModified — tells Google when this page last changed
      // new Date() = right now — Google will re-crawl it soon
      changeFrequency: 'monthly',
      // How often does this page change?
      // home page changes rarely — monthly is right
      priority: 1.0,
      // Priority 1.0 = most important page on your site
    },
    {
      url: siteUrl('/login'),
      lastModified: new Date(),
      changeFrequency: 'yearly',
      // Login page almost never changes
      priority: 0.8,
    },
    {
      url: siteUrl('/signup'),
      lastModified: new Date(),
      changeFrequency: 'yearly',
      priority: 0.9,
      // Signup is slightly more important than login
      // It's where new customers enter — Google should surface it
    },
    // (Week 31 Day 5) The public pages that were missing. Each is a page anyone can open without logging in.
    {
      url: siteUrl('/sell'),
      // The Become a seller page: where owners learn what Rahisisha Biashara does for them. Very important for finding new owners.
      lastModified: new Date(),
      changeFrequency: 'monthly',
      priority: 0.9,
    },
    {
      url: siteUrl('/explore'),
      // Explore products: the marketplace product list. It changes as shops add products.
      lastModified: new Date(),
      changeFrequency: 'daily',
      priority: 0.8,
    },
    {
      url: siteUrl('/shops'),
      // Explore shops: the list of shops. It changes as shops join.
      lastModified: new Date(),
      changeFrequency: 'daily',
      priority: 0.8,
    },
    {
      url: siteUrl('/contact'),
      // Contact page: how to reach Rahisisha Biashara. It almost never changes.
      lastModified: new Date(),
      changeFrequency: 'yearly',
      priority: 0.5,
    },
  ];
  // Dashboard is NOT in the sitemap — private pages never go here
}
```

Plain words: this block is explained by the comments written inside it (see the code above).

## WHEN SOMETHING GOES WRONG / WHEN A TEST FAILS

Symptom: /sitemap.xml shows the old address. Cause: an old build is served; rebuild and redeploy. Symptom: test says a page is blocked. Cause: the path is in the sitemap but missing from robots.js allow.

## If you only read this part

- **Why This File Exists:**   Next.js turns this file into /sitemap.xml, the list of public pages you give to Google so it can find and show them.
- **What It Solves:**   Real life: an owner in Kisumu searches sell online Kenya. Google can only show your become-a-seller page if the sitemap told it the page exists at your real address.
- **How To Use:**   To add a public page, copy one entry, change the path inside siteUrl('/...'), the frequency and the priority, add the same path to robots.js allow, run npm test.
