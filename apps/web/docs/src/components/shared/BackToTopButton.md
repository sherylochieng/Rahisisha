# BackToTopButton.js: the Top button

**FILE:** `apps/web/src/components/shared/BackToTopButton.js`   **Added in:** Week 30 Day 3, Products page, step 2a
**RELATED FILES:** [BackToTopButton.md](BackToTopButton.md) (its guide) · [useScrolledPast.js](../../../../src/hooks/useScrolledPast.js) (tells it when to appear) · [layout.js](../../../../src/app/%28authed%29/layout.js) (places it)

## 1. WHY THIS FILE EXISTS
A small navy button at the bottom right that glides the page back to the top. It shows only after you have scrolled down a long way.

## 2. WHY IMPORTANT
With many products the list is long. Without this you scroll back with your thumb every time.

## 3. DANGER
1. It must not cover content on a short page: draw nothing until the visitor is far down.
2. Respect people who asked their phone for less motion (prefers-reduced-motion): jump instead of gliding.
3. z-40 keeps it above the cards but below dialogs.

## 4. WHAT IT SOLVES
Real life: you restocked the 30th product; one tap on Top and you are at the shop link and the filters again.

## 5. SYSTEM DESIGN
Layer: shared component. Flow: (authed)/layout.js -> BackToTopButton -> useScrolledPast + window.scrollTo. In: after (pixels). Out: a fixed button or nothing. Must never: change the address or fetch data.

## 6. SYSTEM DESIGN PRINCIPLE
DRY: one button for every owner page, placed once in the layout. Accessibility: a real button with a label.

## 7. RULES
1. Navy, same family as the Update stock button. 2. Bottom right, 20 px from the edges. 3. Label "Back to top" for screen readers.

## 8. WHY IT IS USED
Placed once in app/(authed)/layout.js.

## 9. PRACTICAL EXAMPLE
<BackToTopButton />   or   <BackToTopButton after={300} />

## 10. DECISIONS
- Put in the layout, not the Products page, so Orders and the marketplace pages get it free.
- Text "Top" with an arrow: clear without being large.

## 11. WHERE USED
app/(authed)/layout.js.

## 12. TRADEOFFS
+ One line gives every page a way up. - Fixed buttons can cover the last line on a tiny phone (it only appears after scrolling).

## 13. HOW TO USE
  import BackToTopButton from '../../components/shared/BackToTopButton';
  <BackToTopButton />

## 14. REUSE IN FUTURE PROJECTS
(a) A salon app staff schedule. (b) A school fees list. Copy the button and the hook, change the colours.

## 15. WHEN SOMETHING GOES WRONG
- No button on a long page: see useScrolledPast guide (the window may not be the scrolling element).
- Button jumps instead of gliding: the phone has reduce-motion switched on (intended).
- Button hides behind something: raise its z-index.

## 16. LINE BY LINE
```jsx
const show = useScrolledPast(after);
if (!show) return null;
```
Asks the hook; draws nothing until far enough down.
```jsx
function goTop() {
  const calm = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  window.scrollTo({ top: 0, behavior: calm ? 'auto' : 'smooth' });
}
```
Checks if the visitor asked for less motion; scrolls to the very top, gliding or jumping.
```jsx
<button type="button" onClick={goTop} aria-label="Back to top" className="fixed bottom-5 right-5 z-40 ...">
```
A real button, fixed at the bottom right, above the cards. The arrow `svg` is `aria-hidden` because the button already has a label.

## 17. IF YOU ONLY READ THIS PART
A fixed "Top" button that appears after scrolling far and glides the page to the top.


## ADDED (Week 30 Day 3, marketplace pages, batch 1): the bottomClass prop

`BackToTopButton({ after = 600, bottomClass = 'bottom-5' })`. The button used to sit at `bottom-5` always. The marketplace has a fixed orange bar at the bottom, so the marketplace layout passes `bottomClass="bottom-16"` to lift the button above it. Every other page passes nothing and keeps `bottom-5`, so nothing changed for owner pages. The class is part of the button's template string, so Tailwind still finds `bottom-16` because it is written out in full in the layout file.

Real life: on the marketplace you scroll down, the Top button appears just above the orange Start selling bar instead of hiding behind it.

When something goes wrong: if the button hides behind the bar, check that the marketplace layout still passes `bottomClass="bottom-16"`.
