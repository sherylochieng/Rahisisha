**FILE: apps/web/src/hooks/useHideOnScrollDown.js**

## RELATED FILES

- [apps/web/src/hooks/useHideOnScrollDown.js](../../../src/hooks/useHideOnScrollDown.js) the file itself
- [apps/web/docs/src/hooks/useHideOnScrollDown.md](useHideOnScrollDown.md) its guide
- [apps/web/src/lib/stickyBar.js](../../../src/lib/stickyBar.js) the rule: shouldHideBar
- [apps/web/src/components/shop/ShopStickyBar.js](../../../src/components/shop/ShopStickyBar.js) uses it
- [apps/web/src/hooks/useScrolledPast.js](../../../src/hooks/useScrolledPast.js) the sibling hook (has the page scrolled far?)

## WHY THIS FILE EXISTS

tells a component whether to tuck a bar away: true while the shopper scrolls down, false as soon as they scroll up.

## WHY IMPORTANT

lets the shop page show every product card in full and still keep search one flick away.

## DANGER

window exists only in the browser, so the first value is false and listening starts inside the effect. The listener must be removed on unmount and must be passive so scrolling stays smooth.

## WHAT IT SOLVES

Real life: the top menu of a phone app that slides away as you read and returns when you scroll back.

## SYSTEM DESIGN

hook layer (browser state). scroll event -> useHideOnScrollDown -> shouldHideBar (pure rule) -> boolean. Must never scroll the page itself.

## SYSTEM DESIGN PRINCIPLE

separation of concerns (measuring here, deciding in lib, drawing in the component).

## RULES

one passive scroll listener; it remembers the last position in a ref (no re-render per pixel) and only sets state when the answer changes.

## HOW TO USE (worked example)

```js
const hidden = useHideOnScrollDown(); then add a class that moves the bar out of view when hidden is true.
```

## REUSE IN FUTURE PROJECTS

a salon booking site header, a school notice board filter bar, a produce catalogue search bar. Copy the file (and its test), rename the words, run the test first.

## LINE BY LINE

```js
'use client';
```
Plain code: the lines above do the work described by the nearest comment; see the header sections of this guide for the reasons.

```js
import { useEffect, useRef, useState } from 'react';
```
Plain code: the lines above do the work described by the nearest comment; see the header sections of this guide for the reasons.

```js
import { shouldHideBar } from '../lib/stickyBar';
```
Plain code: the lines above do the work described by the nearest comment; see the header sections of this guide for the reasons.

```js
export function useHideOnScrollDown({ minY = 120, delta = 8 } = {}) {
  const [hidden, setHidden] = useState(false);
  const lastY = useRef(0);
```
useHideOnScrollDown(options) -> true when the bar should be tucked away. the last scroll position we looked at (a ref: changing it must not redraw the page)

```js
  useEffect(() => {
    lastY.current = window.scrollY;
    const onScroll = () => {
      const y = window.scrollY;
      setHidden((was) => shouldHideBar({ y, lastY: lastY.current, hidden: was, minY, delta }));
      if (Math.abs(y - lastY.current) > delta) lastY.current = y;
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, [minY, delta]);
```
the rule decides; setHidden with the same value does nothing, so no needless redraw only move the marker once a real move happened, so slow scrolling still adds up

```js
  return hidden;
}
```
Plain code: the lines above do the work described by the nearest comment; see the header sections of this guide for the reasons.

## WHEN SOMETHING GOES WRONG

the bar never hides -> the page is not the scrolling element (a parent has overflow); the bar hides while typing -> the component must keep it shown while it has focus.

## IF YOU ONLY READ THIS PART

lets the shop page show every product card in full and still keep search one flick away.

Use it like this: `const hidden = useHideOnScrollDown(); then add a class that moves the bar out of view when hidden is true.`

## NOTE (centred tabs)

Nothing uses this hook now: the pinned bar stays on screen. It is kept for a possible slide-away bar later.
