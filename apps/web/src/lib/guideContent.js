// =============================================================================
// FILE: apps/web/src/lib/guideContent.js   (Week 31 Day 5, the Guide steps)
// =============================================================================
//
// RELATED FILES
//   apps/web/docs/src/lib/guideContent.md  .. the guide for this file
//   apps/web/tests/guideContent.test.mjs  .. checks every step link is a real page
//   apps/web/src/app/(authed)/guide/page.js  .. draws these steps
//   apps/web/src/lib/pageIntros.js  .. short per-page texts that match these steps
//
// WHY THIS FILE EXISTS
//   The ordered steps of the owner Guide, written once: what to do, why, and which page to open.
//
// WHY IMPORTANT
//   A guide with a dead link is worse than none.
//
// DANGER
//   Every href must be a real page; the test checks the app folder.
//
// WHAT IT SOLVES
//   Real life: Baraka opens Guide on day one and is taken from setting up, to first product, to first sale.
//
// SYSTEM DESIGN
//   Layer: lib (data). Flow: [guideContent] -> guide/page.js. In: nothing. Out: steps. Plans and rights come in batch 6.
//
// SYSTEM DESIGN PRINCIPLE
//   Single source of truth; data not markup.
//
// RULES
//   - Each step: n, title, what, href, cta.
//   - Order is the order of a new shop's life.
//
// WHY IT IS USED
//   Page and test.
//
// PRACTICAL EXAMPLE
//   guideSteps()[3].href -> '/orders'
//
// DECISIONS
//   Steps link to real pages instead of screenshots that go stale.
//
// WHERE USED
//   guide/page.js.
//
// TRADEOFFS
//   Plain text steps, no pictures.
//
// HOW TO USE
//   Add an entry in order; keep hrefs real.
//
// REUSE IN FUTURE PROJECTS
//   1. Salon app: steps Add services, Set hours, Share link.
//   2. School fee tracker: steps Add class, Add fees, Send reminder.
//   Copy checklist: this file, guide page, test. No extra packages. Rahisisha-specific: the wording and page addresses. General: the structure.
//
// WHEN SOMETHING GOES WRONG
//   Symptom: a step opens 404. Cause: wrong href; the test names it. Fix: correct it.
//
// EXPLAINED PIECE BY PIECE
//   STEPS is the list; guideSteps returns copies so callers cannot change it.
// =============================================================================
const STEPS = [
  { title: 'Set up your shop', what: 'Add your contact, first product, how customers pay, and share your link.', href: '/setup', cta: 'Open Set up my shop' },
  { title: 'Add your products', what: 'Add each product with its photo and price, and type what you paid for it so profit can be worked out.', href: '/products', cta: 'Open Products' },
  { title: 'Share your shop link', what: 'Send your link on WhatsApp, status and social media so customers can order.', href: '/setup', cta: 'Get my link' },
  { title: 'Handle your orders', what: 'Pack new orders and tell customers when they are on the way.', href: '/orders', cta: 'Open Orders' },
  { title: 'Get paid', what: 'Mark orders paid when the money arrives and chase the ones that are late.', href: '/payments', cta: 'Open Payments' },
  { title: 'Know your profit', what: 'Type what you paid for each product sold; Sales then shows your real profit.', href: '/costs', cta: 'Open Costs' },
  { title: 'See who is interested', what: 'See how many people looked at your shop and which products they opened.', href: '/reports/interest', cta: 'Open Interest and visits' },
  { title: 'Bring customers back', what: 'Message customers who have gone quiet on WhatsApp.', href: '/customers', cta: 'Open Customers' },
  { title: 'Check Today every morning', what: 'One list of what needs you now.', href: '/today', cta: 'Open Today' },
];

// guideSteps() -> numbered copies of the steps.
export function guideSteps() {
  return STEPS.map((s, i) => ({ n: i + 1, ...s }));
}
