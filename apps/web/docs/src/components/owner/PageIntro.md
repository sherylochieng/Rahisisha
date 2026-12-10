# PageIntro.js

**FILE: apps/web/src/components/owner/PageIntro.js** 

This guide is generated from the file's own header and the comment above every piece of code, so the two always agree. If you change the code, change its comments and re-read this guide.

## RELATED FILES

- [src/components/owner/PageIntro.js](../../../../src/components/owner/PageIntro.js) : the code itself.
- [apps/web/docs/src/components/owner/PageIntro.md](PageIntro.md) : .. the guide for this file
- [apps/web/src/lib/pageIntros.js](../../../../src/lib/pageIntros.js) : .. the texts
- [apps/web/src/hooks/useIntroState.js](../../../../src/hooks/useIntroState.js) : .. remembers Got it
- [apps/web/src/app/(authed)/layout.js](../../../../src/app/%28authed%29/layout.js) : .. renders this once above every owner page
- [apps/web/tests/batch4Layout.test.mjs](../../../../tests/batch4Layout.test.mjs) : .. checks the wiring

## WHY THIS FILE EXISTS

The card at the top of an owner page that says what the page is and how it helps, with a Got it button and a small link to bring it back.

## WHY IMPORTANT

It teaches the platform on every page without a manual.

## DANGER

If it rendered for detail pages it would repeat the wrong text; it only shows for exact paths. If it ignored dismissal it would nag.

## WHAT IT SOLVES

Real life: a new owner taps Reports, reads two lines, knows what to do.

## SYSTEM DESIGN PRINCIPLE

Thin shell: text in lib, memory in hook.

## SYSTEM DESIGN

Layer: component (client).
  Flow: layout -> [PageIntro] -> usePathname -> introFor -> useIntroState.
  In: nothing. Out: a card, a link or nothing.

## RULES

- No text for the path: render nothing.
  - Open: card with Got it.
  - Dismissed: small What is this page? link.

## WHY IT IS USED

Placed once in the layout instead of 18 pages.

## PRACTICAL EXAMPLE

<PageIntro /> above {children}.

## DECISIONS

Layout placement (DRY) over per-page placement.

## WHERE USED

(authed)/layout.js.

## TRADEOFFS

One place; cannot differ per page except through the text file.

## HOW TO USE

Render it once above the page content.

## REUSE IN FUTURE PROJECTS

1. Salon app: same card over bookings.
  2. School fee tracker: same.
  Copy checklist: PageIntro + pageIntros + useIntroState. No extra packages. Rahisisha-specific: the wording and page addresses. General: the structure.

## WHEN SOMETHING GOES WRONG

Symptom: no card. Cause: path missing in pageIntros.js. Symptom: card flashes. Cause: ready check removed.

## EXPLAINED PIECE BY PIECE

usePathname gives the page, introFor finds its text, useIntroState says open or closed, then the card or the link is drawn.
'use client';

## LINE BY LINE

Each block below is the real code. The plain-words explanation is the comment that sits above it in the file.

```js
import { usePathname } from 'next/navigation';
```

Plain words: this block is explained by the comments written inside it (see the code above).

```js
import NavIcon from './NavIcon';
import { introFor } from '../../lib/pageIntros';
import { useIntroState } from '../../hooks/useIntroState';
```

Plain words: this block is explained by the comments written inside it (see the code above).

```js
export default function PageIntro() {
  const pathname = usePathname();
  const intro = introFor(pathname);
  // The hook is always called (hooks cannot be skipped); an empty path simply stores nothing.
  const { ready, open, dismiss, reopen } = useIntroState(intro ? intro.path : '/none');

  // No text for this page, or storage not checked yet: draw nothing.
  if (!intro || !ready) return null;

  if (!open) {
    return (
      <button type="button" onClick={reopen} className="mb-3 inline-flex items-center gap-1 text-xs font-semibold text-brand-orange">
        <NavIcon name="help" className="h-3.5 w-3.5" />
        {intro.title}
      </button>
    );
  }

  return (
    <section aria-label={intro.title} className="mb-4 rounded-xl border border-orange-100 bg-orange-50 p-4">
      <h2 className="text-sm font-bold text-brand-navy">{intro.title}</h2>
      <p className="mt-1 text-sm text-gray-700">{intro.what}</p>
      <p className="mt-1 text-sm text-gray-700"><span className="font-semibold">How it helps: </span>{intro.how}</p>
      <button type="button" onClick={dismiss} className="mt-3 min-h-[40px] rounded-lg bg-brand-orange px-4 text-sm font-semibold text-white">Got it</button>
    </section>
  );
}
```

PageIntro() -> the explanation card, the reopen link, or nothing.

## WHEN SOMETHING GOES WRONG / WHEN A TEST FAILS

Symptom: no card. Cause: path missing in pageIntros.js. Symptom: card flashes. Cause: ready check removed.

## If you only read this part

- **Why This File Exists:**   The card at the top of an owner page that says what the page is and how it helps, with a Got it button and a small link to bring it back.
- **What It Solves:**   Real life: a new owner taps Reports, reads two lines, knows what to do.
- **How To Use:**   Render it once above the page content.
