# SetupTracker.js

**FILE: apps/web/src/components/owner/SetupTracker.js** 

This guide is generated from the file's own header and the comment above every piece of code, so the two always agree. If you change the code, change its comments and re-read this guide.

## RELATED FILES

- [src/components/owner/SetupTracker.js](../../../../src/components/owner/SetupTracker.js) : the code itself.
- [apps/web/docs/src/components/owner/SetupTracker.md](SetupTracker.md) : the guide for this file.
- [apps/web/src/lib/setupGuide.js](../../../../src/lib/setupGuide.js) : trackerView decides every word and state this draws.
- [apps/web/src/components/owner/SetupTrackerLoader.js](../../../../src/components/owner/SetupTrackerLoader.js) : fetches the setup answer and passes it here.
- [apps/web/src/components/owner/SetupCard.js](../../../../src/components/owner/SetupCard.js) : the big checklist; the tracker is its slim sibling (same steps, same source).
- [apps/web/tests/setupLayout.test.mjs](../../../../tests/setupLayout.test.mjs) : checks the strip's wiring.

## WHY THIS FILE EXISTS

an owner mid-setup needs to see where they are in the four steps on every setup page, in one line.

## WHY IMPORTANT

it is the first thing above the form; without it owners lose their place and stop before the shop link is shared.

## DANGER

it must only DRAW states given by trackerView; if it decided a step was done itself, it could tick a step the API still sees as open.

## WHAT IT SOLVES

"Contact (tick) - Product (tick) - How customers buy (3) - Share link (4)" with the current step in orange.

## SYSTEM DESIGN PRINCIPLE

thin component (rules are in setupGuide.js), single source of truth, accessibility (an ordered list; state spoken in words, not only colour).

## SYSTEM DESIGN

layer = component (server-safe, no state). Flow: page -> SetupTrackerLoader -> [SetupTracker]. In: tracker from trackerView. Out: HTML.
     Must never: fetch or save. 1 shop or 10,000: it draws four items.

## RULES

1) null in, nothing out. 2) every step has its state in words for screen readers (done, current, not done). 3) the current step is a link only to others, not to itself.

## PRACTICAL EXAMPLE

<SetupTracker tracker={trackerView(setup, { current: 'payment' })} />

## HOW TO USE

pass the object from trackerView. Nothing else.

## REUSE IN FUTURE PROJECTS

1) Salon app: pass four steps "Services, Hours, Deposits, Share". 2) Farm marketplace: "Produce, Pickup point, Prices, Share". Copy this file and setupGuide.js's trackerView.

## WHEN SOMETHING GOES WRONG

strip missing -> the shop is complete or the setup answer failed (by design). Wrong step is orange -> the page passed the wrong current key.

## LINE BY LINE

Each block below is the real code. The plain-words explanation is the comment that sits above it in the file.

```js
import Link from 'next/link';
```

Plain words: this block is explained by the comments written inside it (see the code above).

```js
function Item({ step, index }) {
  const done = step.state === 'done';
  const current = step.state === 'current';
  const circle = done
    ? 'bg-brand-navy text-white'
    : current
      ? 'bg-brand-orange text-white'
      : 'border border-gray-300 bg-white text-gray-500';
  const stateWords = done ? 'done' : current ? 'current step' : 'not done yet';
  const body = (
    <span className="flex items-center gap-2">
      <span aria-hidden="true" className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-bold ${circle}`}>
        {done ? '✓' : index + 1}
      </span>
      <span className={`text-xs sm:text-sm ${current ? 'font-semibold text-brand-navy' : done ? 'text-brand-navy' : 'text-gray-500'}`}>
        {step.label}
        <span className="sr-only"> ({stateWords})</span>
      </span>
    </span>
  );
  // A step can be opened from the strip, except the one you are already on.
  return current ? body : <Link href={step.href} className="hover:underline">{body}</Link>;
}
```

One step: a circle (tick, number or empty) and its label. The words after it make the state clear without colour.

```js
export default function SetupTracker({ tracker }) {
  if (!tracker) return null;
  return (
    <nav aria-label="Shop setup steps" className="rounded-xl border border-gray-200 bg-white px-4 py-3">
      <ol className="flex flex-wrap items-center gap-x-3 gap-y-2">
        {tracker.steps.map((step, i) => (
          <li key={step.key} className="flex items-center gap-3">
            <Item step={step} index={i} />
            {/* The little line between steps. It is only decoration, so it is hidden from screen readers. */}
            {i < tracker.steps.length - 1 && <span aria-hidden="true" className="hidden h-px w-6 bg-gray-300 sm:block" />}
          </li>
        ))}
      </ol>
    </nav>
  );
}
```

Plain words: this block is explained by the comments written inside it (see the code above).

## WHEN SOMETHING GOES WRONG / WHEN A TEST FAILS

strip missing -> the shop is complete or the setup answer failed (by design). Wrong step is orange -> the page passed the wrong current key.

## If you only read this part

- **Why This File Exists:** an owner mid-setup needs to see where they are in the four steps on every setup page, in one line.
- **What It Solves:** "Contact (tick) - Product (tick) - How customers buy (3) - Share link (4)" with the current step in orange.
- **How To Use:** pass the object from trackerView. Nothing else.

## Week 31 Day 4 update

Header completion (Week 31 Day 4): this file's header was topped up with the missing sections (WHY IT IS USED, PRACTICAL EXAMPLE, DECISIONS, WHERE USED, TRADEOFFS, EXPLAINED PIECE BY PIECE); nothing was removed.
