# useScrolledPast.js: "has the visitor scrolled far down?"

**FILE:** `apps/web/src/hooks/useScrolledPast.js`   **Added in:** Week 30 Day 3, Products page, step 2a
**RELATED FILES:** [useScrolledPast.md](useScrolledPast.md) (its guide) · `apps/web/src/components/shared/BackToTopButton.js` (uses it) · [layout.js](../../../src/app/%28authed%29/layout.js) (places the button on every owner page)

## 1. WHY THIS FILE EXISTS
A long list needs a way back to the top. This hook answers one question: has the page been scrolled down more than a given distance? The Back to top button uses it to appear only when it is useful.

## 2. WHY IMPORTANT
Without it the button would show on every page, even short ones, or would need its own scroll code that other screens would copy.

## 3. DANGER
1. window does not exist on the server: the first value must be false and the check must run only in the browser (inside the effect), or the server and browser draw different pages.
2. The listener must be removed when the component goes away, or it keeps running on a page that is gone.
3. It must be passive so it never slows scrolling on a cheap phone.

## 4. WHAT IT SOLVES
Real life: you scroll through 40 products; after about two screens the Top button appears.

## 5. SYSTEM DESIGN
Layer: hook (browser state). Flow: scroll event -> useScrolledPast -> BackToTopButton. In: a distance in pixels. Out: true or false. Must never: scroll the page itself (the component does). Scale: one light listener per page.

## 6. SYSTEM DESIGN PRINCIPLE
Separation of concerns (measuring is apart from drawing); safe defaults for server drawing.

## 7. RULES
1. 'use client'. 2. Start false. 3. Check once on load, then on every scroll. 4. Clean up.

## 8. WHY IT IS USED
BackToTopButton (in the owner area layout, so every owner page gets it).

## 9. PRACTICAL EXAMPLE
const past = useScrolledPast(600); if (!past) return null;

## 10. DECISIONS
- Window scroll, not a scrolling box: the owner pages scroll the whole page.
- Plain true/false, not the exact position: fewer redraws.

## 11. WHERE USED
components/shared/BackToTopButton.js.

## 12. TRADEOFFS
+ Tiny and reusable. - Redraws only when crossing the line (the state only changes then).

## 13. HOW TO USE
  const far = useScrolledPast(300);   // true after 300 px
  {far && <button>Up</button>}

## 14. REUSE IN FUTURE PROJECTS
(a) A long order history: show "Jump to latest". (b) A school results page: show "Back to class list". Copy the file unchanged.

## 15. WHEN SOMETHING GOES WRONG
- Button never appears: the page does not scroll the window (a fixed-height box scrolls instead); pass that box instead.
- Console warning about hydration: the first value was not false.
- Button stuck visible: the listener was not removed or the distance is 0.

## 16. LINE BY LINE
```js
const [past, setPast] = useState(false);
```
Starts `false` so the server and the first browser drawing agree.
```js
useEffect(() => {
  const check = () => setPast(window.scrollY > px);
  check();
  window.addEventListener('scroll', check, { passive: true });
  return () => window.removeEventListener('scroll', check);
}, [px]);
```
`check` compares how far the page is scrolled (`window.scrollY`) with `px`. It runs once straight away (a refreshed page may already be scrolled), then on every scroll. `passive: true` promises we never block scrolling. The returned function stops listening when the component goes away.
Returns `past`.

## 17. IF YOU ONLY READ THIS PART
`useScrolledPast(px)` gives true once the page is scrolled further than `px`. It starts false and cleans up after itself.
