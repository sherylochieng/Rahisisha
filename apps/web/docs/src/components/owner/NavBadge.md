# **apps/web/src/components/owner/NavBadge.js**: the small count next to "Today"

*(Week 31 Day 1, the "Needs you today" page, web part)*

**RELATED FILES**
- [apps/web/src/components/owner/NavBadge.js](../../../../src/components/owner/NavBadge.js): the code this guide explains.
- [todayView.md](../../lib/todayView.md): `navBadge()` builds the text. [Sidebar.md](Sidebar.md) and [MobileNav.md](MobileNav.md): the menus that show it.
- [todayLayout.test.md](../../../tests/todayLayout.test.md): tests 2, 10 and 11.

## WHY THIS FILE EXISTS, WHY IMPORTANT
The Today item in the sidebar and the phone menu both show a count. One component keeps them identical. The badge is how the owner knows something needs her without opening the page.

## DANGER
It draws only the text it is given. Do not fetch here (it sits in a menu on every page). `null` or empty text draws nothing.

## WHAT IT SOLVES
"9" on a small orange pill next to "Today".

## SYSTEM DESIGN / PRINCIPLE / RULES
Layer: component (presentational, no state). `layout -> Sidebar / MobileNav -> [NavBadge]`. Null text draws nothing. The pill is orange on the dark menu and white on the lit (orange) item (`light`). A visually hidden " waiting" follows the number so a screen reader says "9 waiting".

## DECISIONS / WHERE USED / TRADEOFFS
One shared file (DRY). Used by Sidebar and MobileNav. No animation.

## HOW TO USE
`<NavBadge text={todayBadge} light={isActive} />`

## REUSE IN FUTURE PROJECTS
Any menu count: unread messages in a salon app, overdue fees in a school app. Copy this file only; change the hidden word.

## LINE BY LINE
```js
if (!text) return null;
```
No text, no badge (zero is turned into `null` by `navBadge`).
```jsx
className={`ml-2 inline-flex min-w-[1.25rem] ... ${light ? 'bg-white text-brand-orange' : 'bg-brand-orange text-white'}`}
```
A small round pill; `light` swaps to white so it stays visible on the orange lit item.
```jsx
<span className="sr-only"> waiting</span>
```
Heard by screen readers only.

## WHEN SOMETHING GOES WRONG
Invisible on the active item: pass `light={true}` there. Always shows "0": the caller passed "0" instead of `null`.

## IF YOU ONLY READ THIS PART
A tiny pill: text in, pill out, nothing for null.
