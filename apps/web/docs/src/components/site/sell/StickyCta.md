# StickyCta.js

**FILE: apps/web/src/components/site/sell/StickyCta.js** 

This guide is generated from the file's own header and the comment above every piece of code, so the two always agree. If you change the code, change its comments and re-read this guide.

## RELATED FILES

- [src/components/site/sell/StickyCta.js](../../../../../src/components/site/sell/StickyCta.js) : the code itself.
- [apps/web/docs/src/components/site/sell/StickyCta.md](StickyCta.md) : .. the guide for this file
- [apps/web/src/lib/sellContent.js](../../../../../src/lib/sellContent.js) : .. CTA.signIn and CTA.start
- [apps/web/src/app/sell/page.js](../../../../../src/app/sell/page.js) : .. places it and leaves room at the bottom
- [apps/web/tests/sellContent.test.mjs](../../../../../tests/sellContent.test.mjs) : .. checks it is phone-only

## WHY THIS FILE EXISTS

A bar stuck to the bottom of a phone screen with Sign in and Start free.

## WHY IMPORTANT

Most owners will open this page on a phone. A button that is always in reach turns interest into signups without scrolling back up.

## DANGER

On a big screen it would cover content, so it is hidden from the md size up. The page leaves padding at the bottom so the footer is not hidden behind it.

## WHAT IT SOLVES

Real life: halfway down the page, an owner decides, and Start free is right under her thumb.

## SYSTEM DESIGN PRINCIPLE

Progressive enhancement (phones get the bar, big screens do not).

## SYSTEM DESIGN

Layer: component.
  Flow: sell/page.js -> [StickyCta] -> /signup or /login.
  It must never fetch private data or change anything.

## RULES

- Phones only (md:hidden).\n- Navy bar, orange main button, quiet Sign in.\n- Respects the phone safe area.

## WHY IT IS USED

Used by sell/page.js.

## PRACTICAL EXAMPLE

<StickyCta />

## DECISIONS

Fixed position with CSS only (no scroll listener), so it costs nothing while scrolling.

## WHERE USED

sell/page.js.

## TRADEOFFS

Gain: always visible, free to run. Cost: it covers 56 pixels of the screen, so the page adds the same space at the bottom.

## HOW TO USE

Render once at the end of the page and give the page wrapper pb-16 md:pb-0.

## REUSE IN FUTURE PROJECTS

1. Salon app: a Book now bar on phones.
  2. School fee tracker: a Pay fees bar for parents.
  Copy checklist: file + the CTA words. No extra packages. Rahisisha-specific: the wording and brand colours. General: the structure.

## WHEN SOMETHING GOES WRONG

Symptom: the footer is hidden. Cause: the page wrapper has no bottom padding on phones. Symptom: bar shows on a laptop. Cause: md:hidden removed.

## EXPLAINED PIECE BY PIECE

One fixed div with two links, hidden from the md breakpoint up.

## LINE BY LINE

Each block below is the real code. The plain-words explanation is the comment that sits above it in the file.

```js
import Link from 'next/link';
import { CTA } from '../../../lib/sellContent';
```

Plain words: this block is explained by the comments written inside it (see the code above).

```js
export default function StickyCta() {
  return (
    <div className="fixed inset-x-0 bottom-0 z-40 flex items-center justify-between gap-3 border-t border-white/10 bg-brand-navy px-4 pt-2.5 pb-[max(0.625rem,env(safe-area-inset-bottom))] md:hidden">
      <Link href={CTA.signIn.href} className="rounded-lg px-3 py-2 text-sm font-medium text-white/80 transition-colors hover:bg-white/10 active:bg-white/15">{CTA.signIn.label}</Link>
      <Link href={CTA.start.href} className="rounded-lg bg-brand-orange px-6 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-brand-orange-dark active:scale-95">{CTA.start.label}</Link>
    </div>
  );
}
```

StickyCta() -> a navy bar fixed to the bottom of a PHONE screen with Sign in and Start free, so the two buttons are always one thumb away. Hidden on larger screens (they have the top menu). pb uses the phone's own safe area so the bar does not sit under the home swipe line.

## WHEN SOMETHING GOES WRONG / WHEN A TEST FAILS

Symptom: the footer is hidden. Cause: the page wrapper has no bottom padding on phones. Symptom: bar shows on a laptop. Cause: md:hidden removed.

## If you only read this part

- **Why This File Exists:**   A bar stuck to the bottom of a phone screen with Sign in and Start free.
- **What It Solves:**   Real life: halfway down the page, an owner decides, and Start free is right under her thumb.
- **How To Use:**   Render once at the end of the page and give the page wrapper pb-16 md:pb-0.
