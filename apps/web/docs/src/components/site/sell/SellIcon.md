# SellIcon.js

**FILE: apps/web/src/components/site/sell/SellIcon.js** 

This guide is generated from the file's own header and the comment above every piece of code, so the two always agree. If you change the code, change its comments and re-read this guide.

## RELATED FILES

- [src/components/site/sell/SellIcon.js](../../../../../src/components/site/sell/SellIcon.js) : the code itself.
- [apps/web/docs/src/components/site/sell/SellIcon.md](SellIcon.md) : .. the guide for this file
- [apps/web/src/components/site/sell/HowSection.js](../../../../../src/components/site/sell/HowSection.js) : .. an icon on each step
- [apps/web/src/components/site/sell/FoundSection.js](../../../../../src/components/site/sell/FoundSection.js) : .. an icon on each card (replaces the dots)
- [apps/web/src/lib/sellContent.js](../../../../../src/lib/sellContent.js) : .. the icon name of each step and card
- [apps/web/tests/sellContent.test.mjs](../../../../../tests/sellContent.test.mjs) : .. checks every icon name exists

## WHY THIS FILE EXISTS

Six small line icons (shop, share, phone, pin, globe, shield) on a round orange badge, drawn in code.

## WHY IMPORTANT

You asked for icons instead of dots and numbers. Icons tell the idea at a glance, even before the words are read.

## DANGER

A name in sellContent that is not drawn here shows an empty orange circle; the test checks every name exists.

## WHAT IT SOLVES

Real life: the Near you card shows a map pin, so an owner understands "shoppers in your town" in a second.

## SYSTEM DESIGN PRINCIPLE

Single source of truth (all icons in one file), DRY.

## SYSTEM DESIGN

Layer: component.
  Flow: HowSection / FoundSection -> [SellIcon name] -> inline SVG.
  It must never fetch private data or change anything.

## RULES

- White line icons on the brand orange.
  - Decorative only (aria-hidden); the words next to it carry the meaning.
  - No icon package.

## WHY IT IS USED

Used by HowSection.js, FoundSection.js.

## PRACTICAL EXAMPLE

<SellIcon name="pin" />

## DECISIONS

Inline SVG (instant, sharp, no extra download) instead of an icon library for six icons.

## WHERE USED

HowSection.js, FoundSection.js.

## TRADEOFFS

Gain: tiny and fast. Cost: a seventh icon means adding it by hand here.

## HOW TO USE

Pass name (one of ICON_NAMES) and optionally size in pixels.

## REUSE IN FUTURE PROJECTS

1. Salon app: scissors, calendar and bell icons on its steps.
  2. School fee tracker: book, receipt and bell icons.
  Copy checklist: file only. No extra packages. Rahisisha-specific: the wording and brand colours. General: the structure.

## WHEN SOMETHING GOES WRONG

Symptom: empty orange circle. Cause: the icon name is not in ICONS (typo in sellContent). Symptom: icon not white. Cause: stroke attribute changed.

## EXPLAINED PIECE BY PIECE

ICONS holds the drawing of each icon; SellIcon wraps one in an orange circle; ICON_NAMES lists them.

UPDATE (Week 31 Day 5, 11-scene story, strip, waves and call to actions)
  Added eight icons for the sliding strip: sparkles, user-plus, cart, cash, box, chart, users, file. The six old icons are unchanged.
The line drawings. Each is drawn on a 24 by 24 grid in white, so they sit on the orange circle. Written as plain SVG parts, no icon package to download.

## LINE BY LINE

Each block below is the real code. The plain-words explanation is the comment that sits above it in the file.

```js
const ICONS = {
  // A shop front: awning on top, a door in the middle.
  store: (<><path d="M4 10v9h16v-9" /><path d="M3 10l1.6-5h14.8L21 10z" /><path d="M10 19v-5h4v5" /></>),
  // Three dots joined by lines: the usual "share" sign.
  share: (<><circle cx="6" cy="12" r="2.2" /><circle cx="18" cy="6" r="2.2" /><circle cx="18" cy="18" r="2.2" /><path d="M8 11l8-4M8 13l8 4" /></>),
  // A phone with a small bar chart on its screen.
  phone: (<><rect x="7" y="3" width="10" height="18" rx="2.2" /><path d="M10 16v-2M12 16v-5M14 16v-3" /></>),
  // A map pin: near you.
  pin: (<><path d="M12 21s-6-5.5-6-10a6 6 0 0112 0c0 4.5-6 10-6 10z" /><circle cx="12" cy="11" r="2.2" /></>),
  // A globe: anywhere in the world.
  globe: (<><circle cx="12" cy="12" r="9" /><ellipse cx="12" cy="12" rx="4" ry="9" /><path d="M3 12h18" /></>),
  // A shield with a tick: trusted.
  shield: (<><path d="M12 3l7 3v5c0 5-3 8-7 10-4-2-7-5-7-10V6z" /><path d="M9 12l2 2 4-4" /></>),
  // Sparkles: a fresh start (Omoka na Rahisisha Biashara).
  sparkles: (<><path d="M10 4l1.8 4.6L16.5 10l-4.7 1.4L10 16l-1.8-4.6L3.5 10l4.7-1.4z" /><path d="M18 3v4M16 5h4M18 15v4M16 17h4" /></>),
  // A person with a plus: sign up.
  'user-plus': (<><circle cx="9" cy="8" r="3.2" /><path d="M3 20c0-3.5 2.7-6 6-6s6 2.5 6 6" /><path d="M18 8v6M15 11h6" /></>),
  // A shopping cart: customers order.
  cart: (<><path d="M3 4h2.5l2 11h10l2-8H7" /><circle cx="9.5" cy="19" r="1.4" /><circle cx="16.5" cy="19" r="1.4" /></>),
  // Banknotes: get paid.
  cash: (<><rect x="3" y="6" width="18" height="12" rx="2" /><circle cx="12" cy="12" r="2.6" /><path d="M6.5 9.5v.01M17.5 14.5v.01" /></>),
  // A box: stock.
  box: (<><path d="M3.5 8L12 4l8.5 4v8L12 20l-8.5-4z" /><path d="M3.5 8L12 12l8.5-4M12 12v8" /></>),
  // A bar chart: profit.
  chart: (<><path d="M4 20h16" /><path d="M7 20v-7M12 20V8M17 20v-10" /></>),
  // Two people: customers.
  users: (<><circle cx="9" cy="9" r="3" /><path d="M3 19c0-3 2.6-5 6-5s6 2 6 5" /><circle cx="17" cy="9.5" r="2.4" /><path d="M16.5 14c2.6 0 4.5 1.6 4.5 4" /></>),
  // A page with lines: reports.
  file: (<><path d="M6 3h8l4 4v14H6z" /><path d="M14 3v4h4M9 12h6M9 16h6" /></>),
};
```

Plain words: this block is explained by the comments written inside it (see the code above).

```js
export default function SellIcon({ name, size = 44 }) {
  return (
    <span className="inline-flex shrink-0 items-center justify-center rounded-full bg-brand-orange" style={{ width: size, height: size }} aria-hidden="true">
      <svg viewBox="0 0 24 24" width={size * 0.55} height={size * 0.55} fill="none" stroke="#fff" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        {ICONS[name] || null}
      </svg>
    </span>
  );
}
```

SellIcon({ name, size }) -> a round orange badge with a white line icon inside. name: store | share | phone | pin | globe | shield | sparkles | user-plus | cart | cash | box | chart | users | file. size is the circle in pixels (44 by default). An unknown name draws the empty orange circle (nothing crashes).

```js
export const ICON_NAMES = Object.keys(ICONS);
```

ICON_NAMES -> the names above, so a test can check every icon used in sellContent exists.

## WHEN SOMETHING GOES WRONG / WHEN A TEST FAILS

Symptom: empty orange circle. Cause: the icon name is not in ICONS (typo in sellContent). Symptom: icon not white. Cause: stroke attribute changed.

## If you only read this part

- **Why This File Exists:**   Six small line icons (shop, share, phone, pin, globe, shield) on a round orange badge, drawn in code.
- **What It Solves:**   Real life: the Near you card shows a map pin, so an owner understands "shoppers in your town" in a second.
- **How To Use:**   Pass name (one of ICON_NAMES) and optionally size in pixels.
