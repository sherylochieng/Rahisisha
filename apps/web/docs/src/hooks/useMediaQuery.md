# **useMediaQuery.js**

**FILE:** `apps/web/src/hooks/useMediaQuery.js`

## RELATED FILES

- [apps/web/src/hooks/useMediaQuery.js](../../../src/hooks/useMediaQuery.js) : the code itself
- [apps/web/src/components/owner/orders/OwnerOrdersScreen.js](../../../src/components/owner/orders/OwnerOrdersScreen.js) : uses it to choose "split view" (laptop) or "one screen at a time" (phone)
- [apps/web/src/hooks/useHideOnScrollDown.js](../../../src/hooks/useHideOnScrollDown.js) : a sibling hook that also listens to the browser (same cleanup habit)

## WHY THIS FILE EXISTS

React needs to know in JavaScript whether the screen is wide (a laptop) or narrow (a phone), because the Orders screen shows a different STRUCTURE in each: list and detail side by side, or one at a time. CSS alone cannot swap which component exists.

## WHY IMPORTANT

if the screen drew both layouts at once on a phone, the detail panel would be mounted twice, fetch twice and mark orders opened twice.

## DANGER

- On the server there is no window, so the first answer is always false and the real answer arrives after the page loads (a short flash of the phone layout on a laptop is possible; the screen shows the list in that moment, which is harmless).
- Always remove the listener when the component leaves, or it keeps running.

## WHAT IT SOLVES

Real life: Amina turns her tablet sideways; the list and the order appear side by side without a reload.

## SYSTEM DESIGN PRINCIPLE

separation of concerns (the screen decides WHAT to draw, this hook only reports the size), DRY (one hook instead of resize listeners in every component).

## SYSTEM DESIGN

web hook layer, a thin wrapper around the browser's matchMedia. Component -> useMediaQuery('(min-width: 1024px)') -> true or false. Depends on nothing else in the app.

## RULES

- Returns a plain true or false.
- The query is any CSS media query text.
- It updates when the screen size changes.

## HOW TO USE

const isWide = useMediaQuery('(min-width: 1024px)'); return isWide ? <SplitView /> : <OneAtATime />;

## REUSE IN FUTURE PROJECTS

a salon booking app (calendar side by side with the booking form on a laptop, one at a time on a phone), a school fee tracker (class list and pupil ledger). Copy the file as it is; only the query text changes. Snippet: const dark = useMediaQuery('(prefers-color-scheme: dark)');

## WHEN SOMETHING GOES WRONG

the layout never switches -> the query text is not valid CSS (check the brackets). The layout is stuck on the phone view on a laptop -> matchMedia is blocked by an old browser; the fallback is false, so the list still works.

## EXPLAINED PIECE BY PIECE (simple words, real life)

- PIECE 1  useState(false)   start by assuming a small screen (the server cannot know).
- PIECE 2  useEffect         once the page is on the real screen, ask the browser, then keep listening for changes.

## LINE BY LINE

Each block is the code, followed by what it does and why. Read it next to the file.

```js
'use client';
```

```js
import { useEffect, useState } from 'react';
```

```js
export function useMediaQuery(query) {
  // PIECE 1: the first answer. false = "small screen", the safe layout.
  const [matches, setMatches] = useState(false);
```
**What it does, in plain words:** useMediaQuery(query) -> true when the browser currently matches the query, otherwise false.
- PIECE 1: the first answer. false = "small screen", the safe layout.

```js
  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return undefined;
    const list = window.matchMedia(query);
    const update = () => setMatches(list.matches);
    update();
    list.addEventListener('change', update);
    return () => list.removeEventListener('change', update);
  }, [query]);
```
**What it does, in plain words:** PIECE 2: ask the browser, and listen for changes. The cleanup removes the listener when the component leaves.

```js
  return matches;
}
```

## If you only read this part

- **What it is:** React needs to know in JavaScript whether the screen is wide (a laptop) or narrow (a phone), because the Orders screen shows a different STRUCTURE in each: list and detail side by side, or one at a time. CSS alone cannot swap which component exists.
- **Real life:** Real life: Amina turns her tablet sideways; the list and the order appear side by side without a reload.
- **Use it like this:** const isWide = useMediaQuery('(min-width: 1024px)'); return isWide ? <SplitView /> : <OneAtATime />;
- **If it breaks:** the layout never switches -> the query text is not valid CSS (check the brackets). The layout is stuck on the phone view on a laptop -> matchMedia is blocked by an old browser; the fallback is false, so the list still works.

---

*Written by AI at Sheryl's request, Week 30 Day 4 (owner Orders screen).*
