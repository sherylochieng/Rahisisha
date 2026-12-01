**FILE: apps/web/src/lib/stickyBar.js**

## RELATED FILES

- [apps/web/src/lib/stickyBar.js](../../../src/lib/stickyBar.js) the file itself
- [apps/web/docs/src/lib/stickyBar.md](stickyBar.md) its guide
- [apps/web/tests/stickyBar.test.mjs](../../../tests/stickyBar.test.mjs) tests it
- [apps/web/src/hooks/useHideOnScrollDown.js](../../../src/hooks/useHideOnScrollDown.js) feeds it the scroll positions
- [apps/web/src/components/shop/ShopStickyBar.js](../../../src/components/shop/ShopStickyBar.js) slides the bar away or back with its answer

## WHY THIS FILE EXISTS

decides, from two scroll positions, whether the pinned bar should be tucked away.

## WHY IMPORTANT

the bar covers the tall product cards while you scroll down; tucking it away shows every card in full, and bringing it back on the way up keeps search one flick away.

## DANGER

without a small dead zone the bar flickers on every tiny finger wobble. Near the top of the page it must always be visible.

## WHAT IT SOLVES

Real life: the shop's signboard that lifts out of your way as you walk down the aisle and drops back when you turn round.

## SYSTEM DESIGN

lib layer, pure function. Scroll event -> useHideOnScrollDown -> shouldHideBar(...) -> ShopStickyBar. No browser objects here.

## SYSTEM DESIGN PRINCIPLE

functional core, thin hook around it; easy to test with plain numbers.

## RULES

above minY the bar is always shown. Moving down by more than delta hides it. Moving up by more than delta shows it. Smaller moves keep whatever it was.

## HOW TO USE (worked example)

```js
const hidden = shouldHideBar({ y: 300, lastY: 200, hidden: false });
```

## REUSE IN FUTURE PROJECTS

any long list page with a filter bar: a school fee list, a farm produce catalogue, a salon price list. Copy the file (and its test), rename the words, run the test first.

## LINE BY LINE

```js
export function shouldHideBar({ y, lastY, hidden = false, minY = 120, delta = 8 }) {
  if (!(y > minY)) return false;            // near the top: always show
  if (y - lastY > delta) return true;       // scrolling down: tuck away
  if (lastY - y > delta) return false;      // scrolling up: bring back
  return hidden;                            // a tiny wobble: stay as it was
}
```
Plain code: the lines above do the work described by the nearest comment; see the header sections of this guide for the reasons.

## WHEN SOMETHING GOES WRONG

the bar flickers -> delta is too small; the bar never comes back -> the scroll position is not reaching the hook.

## IF YOU ONLY READ THIS PART

the bar covers the tall product cards while you scroll down; tucking it away shows every card in full, and bringing it back on the way up keeps search one flick away.

Use it like this: `const hidden = shouldHideBar({ y: 300, lastY: 200, hidden: false });`

## NOTE (centred tabs)

Nothing uses this rule now (see useHideOnScrollDown). Kept, with its tests, for a possible slide-away bar later.
