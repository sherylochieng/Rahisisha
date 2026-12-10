# useIntroState.js

**FILE: apps/web/src/hooks/useIntroState.js** 

This guide is generated from the file's own header and the comment above every piece of code, so the two always agree. If you change the code, change its comments and re-read this guide.

## RELATED FILES

- [src/hooks/useIntroState.js](../../../src/hooks/useIntroState.js) : the code itself.
- [apps/web/docs/src/hooks/useIntroState.md](useIntroState.md) : .. the guide for this file
- [apps/web/src/components/owner/PageIntro.js](../../../src/components/owner/PageIntro.js) : .. the card that uses this hook
- [apps/web/src/lib/pageIntros.js](../../../src/lib/pageIntros.js) : .. the texts
- [apps/web/tests/batch4Layout.test.mjs](../../../tests/batch4Layout.test.mjs) : .. checks the wiring

## WHY THIS FILE EXISTS

Remembers, on this phone, which page explanations the owner already dismissed with Got it, so the card does not nag.

## WHY IMPORTANT

A card that returns on every visit becomes noise and owners stop reading it.

## DANGER

Browser storage can be blocked or empty: every read and write is in try/catch so the page never crashes. The first render must match the server (card hidden until checked) or React shows a hydration warning.

## WHAT IT SOLVES

Real life: you tap Got it on Stock once; next week it stays closed, but the small What is this page? link still reopens it.

## SYSTEM DESIGN PRINCIPLE

Progressive enhancement; fail safe (storage failure = show the card).

## SYSTEM DESIGN

Layer: hook (client).
  Flow: PageIntro -> [useIntroState(path)] -> localStorage key rahisisha.intro.<path>.
  In: a path. Out: { ready, open, dismiss, reopen }.
  Per phone, not per account.

## RULES

- Not ready until mounted.
  - Dismiss stores '1'; reopen removes it.
  - Storage errors are ignored.

## WHY IT IS USED

Keeps PageIntro simple.

## PRACTICAL EXAMPLE

const { ready, open, dismiss, reopen } = useIntroState('/costs');

## DECISIONS

localStorage rather than a database column: no migration, no API, instant.

## WHERE USED

PageIntro.js.

## TRADEOFFS

Gain: no backend. Cost: a new phone shows the cards again (fine).

## HOW TO USE

Call with the page path; show the card when ready && open.

## REUSE IN FUTURE PROJECTS

1. Salon app: same hook for first-time tips.
  2. School fee tracker: dismissible tips per screen.
  Copy checklist: this hook + PageIntro; change the key prefix. No extra packages. Rahisisha-specific: the wording and page addresses. General: the structure.

## WHEN SOMETHING GOES WRONG

Symptom: card always shows. Cause: storage blocked (private mode). Symptom: card never shows. Cause: key left as 1; clear site data or tap What is this page?

## EXPLAINED PIECE BY PIECE

useEffect reads storage after mount and sets open. dismiss writes the key and closes. reopen removes the key and opens.
'use client';

## LINE BY LINE

Each block below is the real code. The plain-words explanation is the comment that sits above it in the file.

```js
import { useEffect, useState, useCallback } from 'react';
```

Plain words: this block is explained by the comments written inside it (see the code above).

```js
const keyFor = (path) => `rahisisha.intro.${path}`;
```

One key per page, so each page is dismissed on its own.

```js
export function useIntroState(path) {
  // ready stays false on the server and first render, so server and browser draw the same thing.
  const [ready, setReady] = useState(false);
  const [open, setOpen] = useState(false);

  // After the page is on screen, look at what this phone remembers.
  useEffect(() => {
    let dismissed = false;
    try {
      dismissed = window.localStorage.getItem(keyFor(path)) === '1';
    } catch {
      // Storage blocked: treat as not dismissed, show the card.
    }
    setOpen(!dismissed);
    setReady(true);
  }, [path]);

  // Got it: remember and close.
  const dismiss = useCallback(() => {
    try {
      window.localStorage.setItem(keyFor(path), '1');
    } catch {
      // Cannot remember; the card still closes for now.
    }
    setOpen(false);
  }, [path]);

  // What is this page? link: forget and show again.
  const reopen = useCallback(() => {
    try {
      window.localStorage.removeItem(keyFor(path));
    } catch {
      // Nothing to forget.
    }
    setOpen(true);
  }, [path]);

  return { ready, open, dismiss, reopen };
}
```

useIntroState(path) -> { ready, open, dismiss, reopen }.

```js
export default useIntroState;
```

Plain words: this block is explained by the comments written inside it (see the code above).

## WHEN SOMETHING GOES WRONG / WHEN A TEST FAILS

Symptom: card always shows. Cause: storage blocked (private mode). Symptom: card never shows. Cause: key left as 1; clear site data or tap What is this page?

## If you only read this part

- **Why This File Exists:**   Remembers, on this phone, which page explanations the owner already dismissed with Got it, so the card does not nag.
- **What It Solves:**   Real life: you tap Got it on Stock once; next week it stays closed, but the small What is this page? link still reopens it.
- **How To Use:**   Call with the page path; show the card when ready && open.
