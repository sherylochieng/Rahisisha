# pageIntros.js

**FILE: apps/web/src/lib/pageIntros.js** 

This guide is generated from the file's own header and the comment above every piece of code, so the two always agree. If you change the code, change its comments and re-read this guide.

## RELATED FILES

- [src/lib/pageIntros.js](../../../src/lib/pageIntros.js) : the code itself.
- [apps/web/docs/src/lib/pageIntros.md](pageIntros.md) : .. the guide for this file
- [apps/web/tests/pageIntros.test.mjs](../../../tests/pageIntros.test.mjs) : .. checks every page has a text and every text is complete
- [apps/web/src/components/owner/PageIntro.js](../../../src/components/owner/PageIntro.js) : .. shows the text
- [apps/web/src/hooks/useIntroState.js](../../../src/hooks/useIntroState.js) : .. remembers which texts an owner has dismissed
- [apps/web/src/app/(authed)/layout.js](../../../src/app/%28authed%29/layout.js) : .. places PageIntro once for every owner page

## WHY THIS FILE EXISTS

Each owner page gets a small card: what this page is, and how it helps your business. All the wording lives here, in one file, so you can read and improve every explanation in one sitting.

## WHY IMPORTANT

A new owner opens Costs and does not know why it exists. A clear sentence turns a confusing page into a useful one.

## DANGER

Wrong wording misleads owners (Costs is what you PAID to buy a product, not rent). A missing page address means no card. The test checks each text has a title, a what and a how.

## WHAT IT SOLVES

Real life: Mama Achieng opens Stock for the first time; the card says what it shows and how it stops her running out of bread.

## SYSTEM DESIGN PRINCIPLE

Single source of truth, data not markup, exact-path match (no surprises on detail pages).

## SYSTEM DESIGN

Layer: lib (pure data + one function).
  Flow: layout -> PageIntro -> [pageIntros.introFor(pathname)] -> card.
  In: a path. Out: { title, what, how } or null. Never throws.
  One shop or 10,000: same static text.

## RULES

- Exact path match only; /orders/12 gets no card (it is a detail page).
  - Trailing slash ignored.
  - Every text has what and how in plain simple words.

## WHY IT IS USED

PageIntro asks it on every page change.

## PRACTICAL EXAMPLE

introFor('/costs').what -> 'Costs is where you type what you paid to buy each product you have sold...'

## DECISIONS

One file instead of editing 18 pages: change wording in one place (DRY). Same texts can feed the Guide later.

## WHERE USED

PageIntro.js, tests.

## TRADEOFFS

Gain: one place. Cost: wording is far from the page code, so when a page changes you must remember this file (the test lists every page).

## HOW TO USE

Add a key with the page address and { title, what, how }. Run node --test tests/pageIntros.test.mjs.

## REUSE IN FUTURE PROJECTS

1. Salon app: keys /bookings, /staff, /services with what and how.
  2. School fee tracker: keys /fees, /students, /receipts.
  Copy checklist: this file + PageIntro + useIntroState + their tests; first test pageIntros.test.mjs. No extra packages. Rahisisha-specific: the wording and page addresses. General: the structure.

## WHEN SOMETHING GOES WRONG

Symptom: no card on a page. Cause: path not in INTROS or detail page. Where: this file. Fix: add the key. Symptom: card wording wrong. Fix: edit the text here only.

## EXPLAINED PIECE BY PIECE

INTROS is an object keyed by path. introFor trims a trailing slash and returns the entry or null. introPaths lists every key (used by tests).
The wording for every owner page. Simple words, written from what each page really does.
title is always "What is this page?" so owners learn the pattern; what = what the page is; how = how it helps.

## LINE BY LINE

Each block below is the real code. The plain-words explanation is the comment that sits above it in the file.

```js
const T = 'What is this page?';
```

Plain words: this block is explained by the comments written inside it (see the code above).

```js
export const INTROS = {
  '/dashboard': { title: T, what: 'Overview is your shop at a glance: money in, orders, your best earners, profit and how many people looked at your shop.', how: 'Open it each day to see how business is going without opening ten pages.' },
  '/today': { title: T, what: 'Today lists what needs you now: orders to pack, customers waiting for a reply, products running low and sales that have no cost yet.', how: 'Clear this list each morning and nothing gets forgotten or sold twice.' },
  '/orders': { title: T, what: 'Orders shows every order from your shop, from new to delivered.', how: 'Tap an order to pack it, mark it paid or tell the customer it is on its way.' },
  '/inbox': { title: T, what: 'Customer messages shows what customers wrote to you on WhatsApp and USSD.', how: 'Answer fast and you win the sale before they go to another shop.' },
  '/customers': { title: T, what: 'Customers shows who buys from you: new customers, those who come back, and those who have gone quiet.', how: 'Tap the WhatsApp button to say hello to someone who has been away and bring them back.' },
  '/products': { title: T, what: 'Products is your list of everything you sell, with prices and photos.', how: 'Keep it up to date so customers see the right things, and type what you paid for each product so your profit can be worked out.' },
  '/stock': { title: T, what: 'Stock shows what you have, what is running low and what is sold out.', how: 'Add stock when new goods arrive so you never sell what you do not have.' },
  '/sales': { title: T, what: 'Sales shows how much you sold, a bar for each day, your best sellers and your profit.', how: 'See which days and products earn the most, then focus on those.' },
  '/payments': { title: T, what: 'Payments shows which orders are paid and which are still waiting for money.', how: 'Mark an order paid when the money arrives, and chase the ones that are late.' },
  '/costs': { title: T, what: 'Costs is where you type what you paid to buy each product you have sold.', how: 'Once a product has its cost, Sales and Overview can show your real profit and margin on it.' },
  '/reports': { title: T, what: 'Reports is a shelf of summaries: stock, payments received, unpaid orders, sales by category and interest in your shop.', how: 'Pick a report when you want the full picture on one thing.' },
  '/reports/interest': { title: T, what: 'Interest and visits shows how many people looked at your shop and which products they opened.', how: 'Products that get looks but no orders may need a better photo or price.' },
  '/setup': { title: T, what: 'Set up my shop walks you through four steps: your contact, your first product, how customers pay, and sharing your shop link.', how: 'Finish all four and customers can find you, order and pay.' },
  '/setup/buying': { title: T, what: 'How customers buy lets you switch on Order now, Ask on WhatsApp and Call shop, and add your pay details.', how: 'Pick the ways your customers like to reach you, so no sale is lost.' },
  '/setup/payment': { title: T, what: 'Payment details is where you choose how customers pay you: on WhatsApp, or to your till, paybill or number.', how: 'Customers see exactly where to send the money, so fewer questions and faster payment.' },
  '/shop-profile': { title: T, what: 'Shop profile holds your town, description, WhatsApp and call numbers, areas you serve, opening hours and delivery note.', how: 'A complete profile makes customers trust you and know how to reach you.' },
  '/settings': { title: T, what: 'Settings is the place for your shop, payment details, help and logging out.', how: 'Come here to change how your shop works or to leave safely on a shared phone.' },
  '/guide': { title: T, what: 'Guide shows, step by step, how to use Rahisisha to run and grow your shop.', how: 'Follow the steps in order and tap each one to go straight to the right page.' },
};
```

Plain words: this block is explained by the comments written inside it (see the code above).

```js
export function introFor(pathname) {
  if (typeof pathname !== 'string') return null;
  // "/orders/" and "/orders" are the same page.
  const clean = pathname.length > 1 ? pathname.replace(/\/+$/, '') : pathname;
  return Object.prototype.hasOwnProperty.call(INTROS, clean) ? { path: clean, ...INTROS[clean] } : null;
}
```

introFor(pathname) -> the text for that exact page, or null (detail pages and unknown paths get no card).

```js
export function introPaths() {
  return Object.keys(INTROS);
}
```

introPaths() -> every page address that has a text (the test uses this).

## WHEN SOMETHING GOES WRONG / WHEN A TEST FAILS

Symptom: no card on a page. Cause: path not in INTROS or detail page. Where: this file. Fix: add the key. Symptom: card wording wrong. Fix: edit the text here only.

## If you only read this part

- **Why This File Exists:**   Each owner page gets a small card: what this page is, and how it helps your business. All the wording lives here, in one file, so you can read and improve every explanation in one sitting.
- **What It Solves:**   Real life: Mama Achieng opens Stock for the first time; the card says what it shows and how it stops her running out of bread.
- **How To Use:**   Add a key with the page address and { title, what, how }. Run node --test tests/pageIntros.test.mjs.
