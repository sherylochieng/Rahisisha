# scrollOnNavigate.js

**FILE: apps/web/src/lib/scrollOnNavigate.js** 

This guide is generated from the file's own header and the comment above every piece of code, so the two always agree. If you change the code, change its comments and re-read this guide.

## RELATED FILES

- [src/lib/scrollOnNavigate.js](../../../src/lib/scrollOnNavigate.js) : the code itself.
- [apps/web/docs/src/lib/scrollOnNavigate.md](scrollOnNavigate.md) : .. the guide for this file
- [apps/web/tests/scrollOnNavigate.test.mjs](../../../tests/scrollOnNavigate.test.mjs) : .. tests every rule here
- [apps/web/src/hooks/useScrollToTopOnPage.js](../../../src/hooks/useScrollToTopOnPage.js) : .. uses this rule
- [apps/web/src/components/shared/ScrollToTop.js](../../../src/components/shared/ScrollToTop.js) : .. places the hook in the layout

## WHY THIS FILE EXISTS

The one rule for when a page change should jump back to the top of the screen.

## WHY IMPORTANT

Without it, tapping from page to page sometimes leaves you halfway down the new page.

## DANGER

If it said yes for a browser Back move, the position you were reading at would be lost. If it said yes for a filter change on the same page, the list would jump up while you type.

## WHAT IT SOLVES

Real life: you open Products, scroll down, tap Orders in the bar, and Orders starts at its top.

## SYSTEM DESIGN PRINCIPLE

Functional core, imperative shell: the decision is pure and tested, the scrolling is in the hook.

## SYSTEM DESIGN

Layer: lib (pure rule).
  Flow: layout -> ScrollToTop -> useScrollToTopOnPage -> [shouldScrollToTop] -> window.scrollTo.
  In: previous path, new path, whether it was a Back or Forward move. Out: true or false. Never throws.

## RULES

- First page load: no scroll (the browser already starts at the top).
  - Same path: no scroll (filters, search and pages of a list stay where they are).
  - Back or Forward: no scroll (the browser restores your place).
  - Different path: scroll to the top.

## WHY IT IS USED

The hook asks it after every page change.

## PRACTICAL EXAMPLE

shouldScrollToTop('/products', '/orders', false) -> true

## DECISIONS

Compare paths only, not the query string, so changing a filter does not jump.

## WHERE USED

useScrollToTopOnPage.js and its test.

## TRADEOFFS

One extra tiny scroll call per page change; in return pages always start at the top.

## HOW TO USE

Call with the old path, the new path and whether it was a history move; scroll when it returns true.

## REUSE IN FUTURE PROJECTS

1. Salon app: same rule in its dashboard layout.
  2. School fee tracker: same.
  Copy checklist: this file + hook + ScrollToTop + test. No extra packages. Rahisisha-specific: where it is placed. General: the whole idea.

## WHEN SOMETHING GOES WRONG

Symptom: still lands mid-page. Cause: ScrollToTop not in the layout, or the page scrolls inside a box instead of the window. Symptom: list jumps up while filtering. Cause: path compared with the query string.

## EXPLAINED PIECE BY PIECE

One function with four early answers: no old path, history move, same path, otherwise yes.
shouldScrollToTop(prevPath, nextPath, isHistoryMove) -> true when the new page should start at the top.

## LINE BY LINE

Each block below is the real code. The plain-words explanation is the comment that sits above it in the file.

```js
export function shouldScrollToTop(prevPath, nextPath, isHistoryMove) {
  // First page of the visit: the browser already starts at the top.
  if (typeof prevPath !== 'string' || typeof nextPath !== 'string') return false;
  // Back or Forward: the browser restores where you were reading. Leave it alone.
  if (isHistoryMove) return false;
  // Same page (a filter, search or list page changed): keep the position.
  if (prevPath === nextPath) return false;
  // A different page: start at the top.
  return true;
}
```

Plain words: this block is explained by the comments written inside it (see the code above).

## WHEN SOMETHING GOES WRONG / WHEN A TEST FAILS

Symptom: still lands mid-page. Cause: ScrollToTop not in the layout, or the page scrolls inside a box instead of the window. Symptom: list jumps up while filtering. Cause: path compared with the query string.

## If you only read this part

- **Why This File Exists:**   The one rule for when a page change should jump back to the top of the screen.
- **What It Solves:**   Real life: you open Products, scroll down, tap Orders in the bar, and Orders starts at its top.
- **How To Use:**   Call with the old path, the new path and whether it was a history move; scroll when it returns true.
