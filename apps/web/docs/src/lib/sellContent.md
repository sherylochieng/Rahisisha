# sellContent.js

**FILE: apps/web/src/lib/sellContent.js** 

This guide is generated from the file's own header and the comment above every piece of code, so the two always agree. If you change the code, change its comments and re-read this guide.

## RELATED FILES

- [src/lib/sellContent.js](../../../src/lib/sellContent.js) : the code itself.
- [apps/web/docs/src/lib/sellContent.md](sellContent.md) : .. the guide for this file
- [apps/web/tests/sellContent.test.mjs](../../../tests/sellContent.test.mjs) : .. checks the words and links
- [apps/web/src/app/sell/page.js](../../../src/app/sell/page.js) : .. draws these words
- [apps/web/src/components/site/Navbar.js](../../../src/components/site/Navbar.js) : and Footer.js  .. read SITE_NAV
- apps/web/src/components/site/sell/*.js : .. the sections that draw each block (guide written alongside the delivery)

## WHY THIS FILE EXISTS

Every word on /sell, the top menu and the footer lives here, so wording is changed in one place and batch 6 can add real plans without touching the layout.

## WHY IMPORTANT

Visitors judge the whole business from this page. A false claim here (for example AI that is not built) costs trust.

## DANGER

Saying something works that does not. Only COMING_NEXT and PAYMENTS.automatic may mention unfinished things, and they say so.

## WHAT IT SOLVES

Real life: you change "Free while we grow" to a price list here once, and the page updates everywhere.

## SYSTEM DESIGN PRINCIPLE

Single source of truth, separation of concerns, DRY (one place for each job).

## SYSTEM DESIGN

Layer: lib (pure data or rules).
  Flow: sell/page.js -> sections -> [sellContent] (data). Navbar and Footer also read SITE_NAV.
  It must never fetch private data or change anything.

## RULES

- Plain words, sentence case.
  - Only what works today is stated as fact.
  - Sample numbers and the example shop are labelled as examples.
  - Every menu link goes to a real place.

## WHY IT IS USED

Used by sell/page.js, Navbar.js, Footer.js and the section files.

## PRACTICAL EXAMPLE

HERO.line1 + HERO.line2 make the headline.

## DECISIONS

All words in data (not inside markup) so they can be tested and edited easily.

## WHERE USED

sell/page.js, Navbar.js, Footer.js and the section files.

## TRADEOFFS

Gain: one place to edit. Cost: wording sits away from the layout, so read this file first.

## HOW TO USE

Import the block you need, for example import { FAQ } from "../lib/sellContent" and map FAQ.items.

## REUSE IN FUTURE PROJECTS

1. Salon app: keep the same blocks (HERO, PROBLEMS, HOW, FAQ) and swap the words for bookings.
  2. School fee tracker: same blocks, words about fees and receipts.
  Copy checklist: this file and its test. No extra packages. Rahisisha-specific: the wording and brand colours. General: the structure.

## WHEN SOMETHING GOES WRONG

Symptom: a menu link goes nowhere. Cause: an id in SITE_NAV is not drawn on the page. Where: sellContent.test.mjs names it. Fix: add the id to the section or change the link.

## EXPLAINED PIECE BY PIECE

Plain objects and arrays. SITE_NAV is the menu, HERO the top, HERO_SCENES the story, then one block per section.

UPDATE (Week 31 Day 5, white-and-blue redesign)
  HERO_SCENES gained say and en (the speech bubble words). PROBLEMS items and ONE_ROOF items gained photo (null until you add a path). Everything else is unchanged.

UPDATE (Week 31 Day 5, calmer story, no hover shadows, white and grey)
  HERO_SCENES now has 7 scenes (gentler problems, then fees and car); HERO.storyNote added.

UPDATE (Week 31 Day 5, before / after / thank you, icons, orange sections)
  STORY_LABELS added; eighth scene thanks added; HOW steps and FOUND items gained an icon name.

UPDATE (Week 31 Day 5, 11-scene story, strip, waves and call to actions)
  HERO_SCENES now has 11 scenes (tip, lost, track, signup, together, website, order, dashboard, fees, rich, thanks) with tones problem / join / welcome / solution / thanks. New blocks: HERO.tagline and HERO.signIn, TICKER (the sliding strip), SECTIONS (numbered labels 1 to 8) and CTA (every Sign in / Start free card). Nothing else was removed.

UPDATE (Week 31 Day 5, hero fits one screen, no star)
  TICKER lead item icon is now null (no star).
All the words on the Become a seller page (/sell), the top menu and the footer, in one place.
RULE: only say what works today. The things still being built live ONLY in COMING_NEXT and PAYMENTS.automatic (marked coming soon).

The top menu and the footer Product column read this one list.

## LINE BY LINE

Each block below is the real code. The plain-words explanation is the comment that sits above it in the file.

```js
export const SITE_NAV = [
  { label: 'Features', href: '/sell#features' },
  { label: 'How it works', href: '/sell#how' },
  { label: 'Plans', href: '/sell#plans' },
  { label: 'FAQ', href: '/sell#faq' },
  { label: 'Contact', href: '/contact' },
];
```

Plain words: this block is explained by the comments written inside it (see the code above).

```js
export const HERO = {
  badge: 'Made for small businesses in Kenya',
  line1: 'Your business deserves its own website.',
  line2: 'Get one in minutes.',
  sub: 'All your products under one roof. Customers order and pay. You see orders, payments and profit from your phone.',
  cta: { label: 'Start free', href: '/signup' },
  second: { label: 'See how it works', href: '#how' },
  tagline: 'Grow your business and succeed with Rahisisha Biashara, the business management system made for you.',
  signIn: { label: 'Sign in', href: '/login' },
  note: 'No card needed. Everything is free while we grow.',
  // Shown small under the story, so nobody reads it as a promise of results.
  storyNote: 'A story to show what is possible. Every business is different.',
};
```

Plain words: this block is explained by the comments written inside it (see the code above).

```js
export const STORY_LABELS = { problem: 'Before Rahisisha Biashara', join: 'Joining Rahisisha Biashara', welcome: 'Welcome', solution: 'After Rahisisha Biashara', thanks: 'Thank you' };
```

The hero cartoon plays these in order: two problems, then the Rahisisha answer, end to end. say = what Mama Achieng says, in everyday Kenyan Swahili and English. en = the same in plain English, shown small under it. The chip above the story, by tone: before, joining, welcome, after, thank you.

```js
export const HERO_SCENES = [
  { id: 'tip', tone: 'problem', caption: 'A friend tells Mama Achieng on chat to try Rahisisha Biashara.', say: 'Rafiki yangu ameniambia: "Jaribu Rahisisha Biashara!" Ngoja nijaribu.', en: 'My friend told me: "Try Rahisisha Biashara!" Let me try.' },
  { id: 'lost', tone: 'problem', caption: 'Messages pile up on her phone and some get lost.', say: 'Nateseka na messages zinapotea! Mteja anauliza bei, nasahau kujibu.', en: 'I am struggling with lost messages! A customer asks the price and I forget to reply.' },
  { id: 'track', tone: 'problem', caption: 'She cannot track her sales.', say: 'Sina track ya mauzo yangu. Sijui faida iko wapi!', en: 'I have no track of my sales. I do not know where the profit is!' },
  { id: 'signup', tone: 'join', caption: 'She signs up and creates her shop.', say: 'Nimejisajili kwa Rahisisha Biashara. Ilikuwa rahisi kabisa!', en: 'I signed up to Rahisisha Biashara. It was really easy!' },
  { id: 'together', tone: 'welcome', caption: 'The seller plus Rahisisha Biashara.', say: 'Mimi na Rahisisha Biashara, tumeungana! Sasa biashara iko salama.', en: 'Me and Rahisisha Biashara, together! Now my business is safe.' },
  { id: 'website', tone: 'solution', caption: 'Her own website shows every product.', say: 'Sasa nina website yangu! Wateja wanaona vitu vyote na bei.', en: 'Now I have my own website! Customers see every item and price.' },
  { id: 'order', tone: 'solution', caption: 'A customer orders and pays.', say: 'Mteja ameagiza na kulipa. Mimi nimekaa tu!', en: 'A customer ordered and paid. I just sat there!' },
  { id: 'dashboard', tone: 'solution', caption: 'Her dashboard shows money in, orders and profit.', say: 'Aii! Orders, malipo na faida, yote iko hapa. Biashara iko sawa!', en: 'Orders, payments and profit are all here. Business is good!' },
  { id: 'fees', tone: 'solution', caption: 'School fees, rent and shopping are paid.', say: 'Ada ya shule imelipwa! Watoto wako sawa, na bills za nyumbani zimeisha.', en: 'School fees are paid! The children are fine and the home bills are done.' },
  { id: 'rich', tone: 'solution', caption: 'A smiling house and a smiling car.', say: 'Nimetajirika na Rahisisha Biashara! Nina nyumba na gari.', en: 'I have become rich with Rahisisha Biashara! I have a house and a car.' },
  { id: 'thanks', tone: 'thanks', caption: 'Mama Achieng and the children jump for joy and say thank you.', say: 'Asante Rahisisha Biashara! Biashara yangu na familia yangu tumefurahi!', en: 'Thank you Rahisisha Biashara! My business and my family are happy!' },
];
```

The story, in order. id = the drawing (see storyArt.js). tone picks the chip. caption = what a screen reader says about the picture. say = what Mama Achieng says, in everyday Kenyan Swahili and English. en = the same in plain English, shown small under it.

```js
export const PROBLEMS = {
  title: 'Running a business alone is hard.',
  sub: 'Rahisisha Biashara was built for exactly this.',
  items: [
    { icon: 'chat', photo: null, title: 'Lost in the chats', problem: 'Orders hide in WhatsApp, and you answer the same questions all day.', answer: 'Customers browse and order on your website instead.' },
    { icon: 'profit', photo: null, title: 'No idea of profit', problem: 'You sell a lot but cannot say what is left after buying stock.', answer: 'Type what you paid, and see your real profit.' },
    { icon: 'people', photo: null, title: 'Customers forget you', problem: 'People buy once and drift away, and you never notice.', answer: 'See who went quiet and say hello on WhatsApp.' },
    { icon: 'clock', photo: null, title: 'Only open when you are', problem: 'If you are away from your phone, the sale is gone.', answer: 'Your website works day and night.' },
  ],
};
```

photo: put an image path here (for example '/images/sell/chats.jpg', file in apps/web/public/images/sell/) and the card shows the photo. null = the cartoon is shown instead.

```js
export const HOW = {
  title: 'How it works',
  sub: 'From sign up to first order in three simple steps.',
  steps: [
    { n: 1, icon: 'store', title: 'Create your website', text: 'Sign up, add your contact and your first products.' },
    { n: 2, icon: 'share', title: 'Share your link', text: 'Send it on WhatsApp and social media. Customers order from it.' },
    { n: 3, icon: 'phone', title: 'Run it from your phone', text: 'Pack orders, mark payments, and watch your profit.' },
  ],
};
```

Plain words: this block is explained by the comments written inside it (see the code above).

```js
export const ONE_ROOF = {
  title: 'Every item in one place. Easy to browse, easy to reach.',
  sub: 'Customers see all your varieties, prices, where you are and how to contact you, without having to ask.',
  shop: {
    name: 'Achieng Dresses',
    town: 'Nairobi, Gikomba',
    hours: 'Open 8am to 7pm',
    items: [
      { name: 'Floral dress', photo: null, price: 'KES 1,800', color: '#fed7aa' },
      { name: 'Denim jacket', photo: null, price: 'KES 2,500', color: '#bfdbfe' },
      { name: 'Kitenge set', photo: null, price: 'KES 3,200', color: '#fbcfe8' },
      { name: 'Office skirt', photo: null, price: 'KES 1,500', color: '#bbf7d0' },
    ],
    buttons: ['Order now', 'Ask on WhatsApp', 'Call shop'],
  },
  note: 'Example shop, shown for illustration.',
};
```

Plain words: this block is explained by the comments written inside it (see the code above).

```js
export const FOUND = {
  title: 'Customers find you. Near you, and far away.',
  items: [
    { icon: 'pin', title: 'Near you', text: 'Shoppers browse the marketplace by town and category, and your website shows up for yours.' },
    { icon: 'globe', title: 'Anywhere', text: 'Your link opens on any phone, in any town or country. Share it once and it works everywhere.' },
    { icon: 'shield', title: 'Trusted', text: 'A verified badge helps new customers feel safe buying from you.' },
  ],
};
```

Plain words: this block is explained by the comments written inside it (see the code above).

```js
export const DASHBOARD = {
  title: 'One screen that tells you how business is going.',
  sub: 'Your dashboard turns a busy day into a few numbers you can act on.',
  tiles: [
    { label: 'Money in', value: 'KES 48,200', benefit: 'Know what came in.' },
    { label: 'Orders to pack', value: '6', benefit: 'Nothing gets forgotten.' },
    { label: 'Profit', value: 'KES 16,900', benefit: 'See what is really left.' },
    { label: 'Visits this week', value: '312', benefit: 'See who is interested.' },
  ],
  note: 'Sample numbers, for illustration.',
};
```

Plain words: this block is explained by the comments written inside it (see the code above).

```js
export const PAYMENTS = {
  title: 'Get paid your way.',
  sub: 'Start simple today. Automatic is on its way.',
  manual: {
    tag: 'Works today',
    title: 'Customer pays your till, paybill or number',
    text: 'The customer sends M-Pesa to you and tells you. You check the message and tap Mark paid.',
    need: 'You need: your till, paybill or M-Pesa number. Nothing else.',
  },
  automatic: {
    tag: 'Coming soon',
    title: 'Payment confirmed for you',
    text: 'The customer taps Pay, gets the M-Pesa prompt on their phone, and the order marks itself paid.',
    need: 'You will need: an M-Pesa Paybill or Till and Safaricom business API access. We will guide you step by step.',
  },
};
```

Manual works today. Automatic is being built. Both are free for now.

```js
export const PLANS = {
  title: 'Free while we grow.',
  sub: 'Everything you see on this page that works today is free. We will tell you well before anything changes.',
  includes: ['Your own website and link', 'Unlimited products you list', 'Orders, payments and stock', 'Profit, customers and reports', 'Manual M-Pesa payments'],
  cta: { label: 'Start free', href: '/signup' },
};
```

Plain words: this block is explained by the comments written inside it (see the code above).

```js
export const COMING_NEXT = {
  title: 'Coming next',
  sub: 'What we are building. These are not live yet.',
  items: [
    { title: 'Automatic M-Pesa', text: 'Payments confirmed for you.' },
    { title: 'Customer reminders', text: 'A gentle nudge for customers who went quiet.' },
    { title: 'AI assistant', text: 'Answers customer questions from your products.' },
  ],
};
```

Plain words: this block is explained by the comments written inside it (see the code above).

```js
export const FAQ = {
  title: 'Questions owners ask',
  items: [
    { q: 'Do I need technical skills?', a: 'No. If you can use WhatsApp, you can use Rahisisha Biashara.' },
    { q: 'How do my customers pay?', a: 'To your till, paybill or number. You mark the order paid when the money arrives. Automatic payments are coming.' },
    { q: 'Does it cost anything?', a: 'No. Everything that works today is free while we grow.' },
    { q: 'Is my shop data private?', a: 'Yes. Each shop can only ever see its own data.' },
    { q: 'What if I need help?', a: 'Message us on the Contact page. We reply on WhatsApp.' },
  ],
};
```

Plain words: this block is explained by the comments written inside it (see the code above).

```js
export const FINAL_CTA = {
  title: 'Ready to run your business from your phone?',
  sub: 'Open your website today. It takes a few minutes.',
  cta: { label: 'Start free', href: '/signup' },
};
```

Plain words: this block is explained by the comments written inside it (see the code above).

```js
export const SELL_ANCHORS = ['features', 'how', 'plans', 'faq'];
```

Every id the menu points to on /sell. The test checks each one is drawn on the page.

```js
export const TICKER = [
  { icon: null, label: 'Omoka na Rahisisha Biashara', lead: true },
  { icon: 'user-plus', label: 'Sign up' },
  { icon: 'store', label: 'Get your shop website' },
  { icon: 'share', label: 'Share your link' },
  { icon: 'cart', label: 'Customers order' },
  { icon: 'cash', label: 'Get paid by M-Pesa' },
  { icon: 'box', label: 'Track your stock' },
  { icon: 'chart', label: 'See your profit' },
  { icon: 'users', label: 'Know your customers' },
  { icon: 'file', label: 'Reports' },
  { icon: 'pin', label: 'Be found near you' },
];
```

The sliding strip under the hero. icon = a name from SellIcon. Only things that work today are listed; the unfinished ones stay in COMING_NEXT.

```js
export const SECTIONS = {
  problems: { n: 1, label: 'The problem' },
  how: { n: 2, label: 'How it works' },
  features: { n: 3, label: 'One roof' },
  found: { n: 4, label: 'Be found' },
  dashboard: { n: 5, label: 'Your dashboard' },
  payments: { n: 6, label: 'Get paid' },
  plans: { n: 7, label: 'Plans' },
  faq: { n: 8, label: 'Questions' },
};
```

The number and name shown above each section heading, so the page reads as eight clear steps.

```js
export const CTA = {
  start: { label: 'Start free', href: '/signup' },
  signIn: { label: 'Sign in', href: '/login' },
  afterProblems: { title: 'Sound like you?', text: 'Open your own website and leave the chaos behind.', button: 'Open my website', href: '/signup' },
  afterHow: { title: 'Ready when you are.', text: 'Your shop can be live in a few minutes.', button: 'Sign up in 2 minutes', href: '/signup' },
  returning: { title: 'Already selling with us?', button: 'Sign in', href: '/login' },
};
```

Every button and card that sends a visitor to sign up or sign in. One place, so the words match everywhere.

## WHEN SOMETHING GOES WRONG / WHEN A TEST FAILS

Symptom: a menu link goes nowhere. Cause: an id in SITE_NAV is not drawn on the page. Where: sellContent.test.mjs names it. Fix: add the id to the section or change the link.

## If you only read this part

- **Why This File Exists:**   Every word on /sell, the top menu and the footer lives here, so wording is changed in one place and batch 6 can add real plans without touching the layout.
- **What It Solves:**   Real life: you change "Free while we grow" to a price list here once, and the page updates everywhere.
- **How To Use:**   Import the block you need, for example import { FAQ } from "../lib/sellContent" and map FAQ.items.

---

## UPDATE (Week 31 Day 5, plans and billing)

`PLANS` changed: the title is now `Free while we test. Simple plans after.`, the sub says every plan has the full dashboard, there is a new `banner` line (all plans are free while we test), and `includes` lost "Unlimited products you list" because Duka now has a product limit (it has four lines instead of five). The FAQ answer to "Does it cost anything?" now says plans are free while we test and start at KES 199 a month later. The prices themselves live in [plansView.md](plansView.md). Tests: [plansLayout.test.md](../../tests/plansLayout.test.md) (test 6 checks no "Unlimited" and the KES 199 answer).
