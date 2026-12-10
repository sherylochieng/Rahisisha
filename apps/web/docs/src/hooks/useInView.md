# useInView.js

**FILE: apps/web/src/hooks/useInView.js** 

This guide is generated from the file's own header and the comment above every piece of code, so the two always agree. If you change the code, change its comments and re-read this guide.

## RELATED FILES

- [src/hooks/useInView.js](../../../src/hooks/useInView.js) : the code itself.
- [apps/web/docs/src/hooks/useInView.md](useInView.md) : .. the guide for this file
- [apps/web/src/components/site/HeroStory.js](../../../src/components/site/HeroStory.js) : .. pauses the story when the hero is off screen
- [apps/web/src/hooks/useSceneCycle.js](../../../src/hooks/useSceneCycle.js) : .. receives the paused flag
- [apps/web/tests/sellContent.test.mjs](../../../tests/sellContent.test.mjs) : .. checks the wiring

## WHY THIS FILE EXISTS

A tiny hook that tells a component whether it is currently on screen.

## WHY IMPORTANT

A story that keeps flipping scenes while nobody can see it wastes battery and data on cheap phones.

## DANGER

If it wrongly says off screen, the story freezes. It starts true and only turns false when the browser reports the element has left the screen.

## WHAT IT SOLVES

Real life: an owner scrolls down to the pricing; the hero story pauses; she scrolls back up and it carries on.

## SYSTEM DESIGN PRINCIPLE

Single responsibility (one hook, one job), thin shell over a browser API.

## SYSTEM DESIGN

Layer: hook (client).
  Flow: HeroStory -> [useInView] -> IntersectionObserver (browser).
  It must never fetch private data or change anything.

## RULES

- Starts true.\n- Cleans up its observer.\n- No scroll listeners.

## WHY IT IS USED

Used by HeroStory.js.

## PRACTICAL EXAMPLE

const inView = useInView(ref);

## DECISIONS

IntersectionObserver instead of a scroll listener: the browser does the work off the main thread.

## WHERE USED

HeroStory.js.

## TRADEOFFS

Gain: saves battery. Cost: a very old browser just never pauses.

## HOW TO USE

Create a ref, attach it to the element, pass it in, and read the boolean.

## REUSE IN FUTURE PROJECTS

1. Salon app: pause a video gallery when off screen.
  2. School fee tracker: load a chart only when its card is visible.
  Copy checklist: file only. No extra packages. Rahisisha-specific: the wording and brand colours. General: the structure.

## WHEN SOMETHING GOES WRONG

Symptom: story never pauses. Cause: the ref is not attached to an element. Symptom: story stuck. Cause: threshold too high for a very tall element.

## EXPLAINED PIECE BY PIECE

State starts true; an effect watches the element and updates the state; the cleanup stops watching.
'use client';

## LINE BY LINE

Each block below is the real code. The plain-words explanation is the comment that sits above it in the file.

```js
import { useEffect, useState } from 'react';
```

Plain words: this block is explained by the comments written inside it (see the code above).

```js
export function useInView(ref) {
  const [inView, setInView] = useState(true);

  useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === 'undefined') return undefined;
    // The browser tells us when the element enters or leaves the screen. This costs almost nothing, unlike listening to every scroll.
    const observer = new IntersectionObserver(([entry]) => setInView(entry.isIntersecting), { threshold: 0.2 });
    observer.observe(el);
    // Stop watching when the visitor leaves the page.
    return () => observer.disconnect();
  }, [ref]);

  return inView;
}
```

useInView(ref) -> true while the element is on screen (at least 20 percent visible), false once it scrolls away. It starts true so the first picture is never held back. Browsers without IntersectionObserver stay true (nothing breaks, the story just keeps playing).

```js
export default useInView;
```

Plain words: this block is explained by the comments written inside it (see the code above).

## WHEN SOMETHING GOES WRONG / WHEN A TEST FAILS

Symptom: story never pauses. Cause: the ref is not attached to an element. Symptom: story stuck. Cause: threshold too high for a very tall element.

## If you only read this part

- **Why This File Exists:**   A tiny hook that tells a component whether it is currently on screen.
- **What It Solves:**   Real life: an owner scrolls down to the pricing; the hero story pauses; she scrolls back up and it carries on.
- **How To Use:**   Create a ref, attach it to the element, pass it in, and read the boolean.
