// =============================================================================
// FILE: apps/web/src/app/robots.js   (Week 31 Day 5, robots.txt uses the real address and allows every public page)
// =============================================================================
//
// RELATED FILES
//   apps/web/docs/src/app/robots.md  .. the guide for this file
//   apps/web/src/lib/siteUrl.js  .. builds the sitemap address
//   apps/web/src/app/sitemap.js  .. the list of pages this file must not block
//   apps/web/tests/sitemapRobots.test.mjs  .. checks the address and that no sitemap page is blocked
//
// WHY THIS FILE EXISTS
//   Next.js turns this file into /robots.txt, the note at the door that tells search engines which parts of the site they may read and where the sitemap is.
//
// WHY IMPORTANT
//   It protects private pages (dashboard, admin, API) from search results, and points search engines to your real sitemap.
//
// DANGER
//   It pointed to https://rahisisha.co.ke/sitemap.xml, an address you do not own, so search engines never found your real sitemap through it. If a public page were missing from allow or a private one from disallow, you would either hide a page you want found or expose one you want hidden.
//
// WHAT IT SOLVES
//   Real life: Google visits rahisishabiashara.com/robots.txt, reads where the sitemap is, and finds your become-a-seller page. It also learns to stay out of /admin.
//
// SYSTEM DESIGN
//   Layer: Next.js metadata route (server). Search engine -> /robots.txt -> [robots()] -> rules + sitemap address. It must never expose a private path. Scaling: a fixed short list.
//
// SYSTEM DESIGN PRINCIPLE
//   Single source of truth for the address (siteUrl.js), least exposure (private paths disallowed).
//
// RULES
//   - The sitemap address is built with siteUrl, never typed.
//   - Every page in sitemap.js must appear in allow.
//   - /dashboard, /admin and /api/ stay disallowed.
//
// WHY IT IS USED
//   Search engines request /robots.txt themselves; nothing in the app calls it.
//
// PRACTICAL EXAMPLE
//   Open https://rahisishabiashara.com/robots.txt: the last line is Sitemap: https://rahisishabiashara.com/sitemap.xml.
//
// DECISIONS
//   Kept your allow and disallow lists and comments and added four public pages to allow.
//
// WHERE USED
//   Served by Next.js at /robots.txt.
//
// TRADEOFFS
//   Gain: honest, consistent rules. Cost: a new public page must be added to both this file and sitemap.js; the test catches a mismatch.
//
// HOW TO USE
//   To add a public page, add its path to allow here and an entry in sitemap.js, then run npm test.
//
// REUSE IN FUTURE PROJECTS
//   1. Salon booking app: copy the file, change the address and the list of public pages.
//   2. Farm produce marketplace: add one entry per public page such as /produce and /farms.
//   Copy checklist: this file, siteUrl.js and the test. Rahisisha-specific: the page list. General: the shape Next.js expects from sitemap and robots.
//
// WHEN SOMETHING GOES WRONG
//   Symptom: robots.txt shows the old address. Cause: an old build is served; rebuild and redeploy. Symptom: test says a sitemap page is not allowed. Cause: add that path to allow.
//
// EXPLAINED PIECE BY PIECE
//   robots() returns the rules: which paths are allowed, which are not, and where the sitemap is. Your original comments are kept.
// =============================================================================
// robots.js — tells search engines what to crawl
// Next.js generates /robots.txt automatically from this file

import { siteUrl } from '../lib/siteUrl.js';

export default function robots() {
  return {
    rules: [
      {
        userAgent: '*',
        // userAgent '*' means: applies to ALL search engines (Google, Bing, etc.)

        allow: [
          '/',          // home page — public, index it
          '/login',     // login page — public, index it
          '/signup',    // signup page — public, index it
          '/sell',      // (Week 31 Day 5) become a seller page — public, index it
          '/explore',   // (Week 31 Day 5) explore products — public, index it
          '/shops',     // (Week 31 Day 5) explore shops — public, index it
          '/contact',   // (Week 31 Day 5) contact page — public, index it
        ],

        disallow: [
          '/dashboard', // private — never show in search results
          '/admin',     // platform admin panel — never show in search results
          '/api/',      // API routes — never index these
        ],
      },
    ],
    sitemap: siteUrl('/sitemap.xml'),
    // (Week 31 Day 5) built from siteUrl, so it carries the real domain rahisishabiashara.com. It said rahisisha.co.ke before.
    // Tells Google where to find your sitemap
    // For local development this doesn't matter — it's for when you deploy
  };
}