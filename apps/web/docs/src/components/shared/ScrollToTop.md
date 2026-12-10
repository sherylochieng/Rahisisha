# ScrollToTop.js

**FILE: apps/web/src/components/shared/ScrollToTop.js** 

This guide is generated from the file's own header and the comment above every piece of code, so the two always agree. If you change the code, change its comments and re-read this guide.

## RELATED FILES

- [src/components/shared/ScrollToTop.js](../../../../src/components/shared/ScrollToTop.js) : the code itself.
- [apps/web/docs/src/components/shared/ScrollToTop.md](ScrollToTop.md) : .. the guide for this file
- [apps/web/src/hooks/useScrollToTopOnPage.js](../../../../src/hooks/useScrollToTopOnPage.js) : .. does the work
- [apps/web/src/app/(authed)/layout.js](../../../../src/app/%28authed%29/layout.js) : .. renders this once
- [apps/web/tests/scrollOnNavigate.test.mjs](../../../../tests/scrollOnNavigate.test.mjs) : .. checks the wiring

## WHY THIS FILE EXISTS

An invisible piece that lets the layout (a server file) switch on the scroll hook.

## WHY IMPORTANT

Without it in the layout, the hook never runs.

## DANGER

Rendering it twice would scroll twice (harmless but wasteful); it draws nothing.

## WHAT IT SOLVES

Real life: every owner page now opens at the top.

## SYSTEM DESIGN PRINCIPLE

One placement, whole app (DRY).

## SYSTEM DESIGN

Layer: component (client). Flow: layout -> [ScrollToTop] -> hook. In: nothing. Out: nothing on screen.

## RULES

- Renders null.
  - Placed once in the owner layout.

## WHY IT IS USED

Server layouts cannot call hooks.

## PRACTICAL EXAMPLE

<ScrollToTop />

## DECISIONS

Shared folder, so the shop pages can use it later.

## WHERE USED

(authed)/layout.js.

## TRADEOFFS

None worth noting.

## HOW TO USE

Render <ScrollToTop /> once in a layout.

## REUSE IN FUTURE PROJECTS

1. Salon app: add to its layout.
  2. School fee tracker: same.
  Copy checklist: component + hook + lib. No extra packages. Rahisisha-specific: where it is placed. General: the whole idea.

## WHEN SOMETHING GOES WRONG

Symptom: still lands mid-page. Cause: the line is missing in the layout.

## EXPLAINED PIECE BY PIECE

It calls the hook and returns null.
'use client';

## LINE BY LINE

Each block below is the real code. The plain-words explanation is the comment that sits above it in the file.

```js
import { useScrollToTopOnPage } from '../../hooks/useScrollToTopOnPage';
```

Plain words: this block is explained by the comments written inside it (see the code above).

```js
export default function ScrollToTop() {
  useScrollToTopOnPage();
  return null;
}
```

ScrollToTop() -> draws nothing; makes every page change start at the top.

## WHEN SOMETHING GOES WRONG / WHEN A TEST FAILS

Symptom: still lands mid-page. Cause: the line is missing in the layout.

## If you only read this part

- **Why This File Exists:**   An invisible piece that lets the layout (a server file) switch on the scroll hook.
- **What It Solves:**   Real life: every owner page now opens at the top.
- **How To Use:**   Render <ScrollToTop /> once in a layout.
