# **apps/web/src/components/owner/TodayRow.js**: one row of the Today list

*(Week 31 Day 1, the "Needs you today" page, web part)*

**RELATED FILES**
- [apps/web/src/components/owner/TodayRow.js](../../../../src/components/owner/TodayRow.js): the code this guide explains.
- [todayView.md](../../lib/todayView.md): `todayRows()` builds the object it draws. [today.page.md](../../app/today.page.md): the page. [TagPill.md](../shared/TagPill.md) and [buttonStyles.md](buttonStyles.md): the tag and the 88 x 32 button.
- [todayLayout.test.md](../../../tests/todayLayout.test.md): tests 9 and 10.

## WHY THIS FILE EXISTS, WHY IMPORTANT
One row of the list: a tag, who or what, a grey detail line and one action button. All four kinds of job look and behave the same, so the owner learns it once.

## DANGER
The whole row is ONE link. Never put a second link or a real button inside it: a link inside a link is invalid HTML and breaks taps on phones. The button is a styled span for that reason.

## WHAT IT SOLVES
"Pack  Mary W.  KES 3,200 · 2 items  [Open]" in one tappable row.

## SYSTEM DESIGN / PRINCIPLE / RULES
Layer: component (presentational, no state). `page -> todayRows -> [TodayRow] -> Link`. Never fetches or decides words. Title and detail truncate to one line; the button keeps its size so rows line up.

## DECISIONS / WHERE USED / TRADEOFFS
Tap anywhere opens the same place as the button; the button only says what will happen. Used by the Today page. No inline actions yet (like "mark packed"), a later step.

## HOW TO USE
`<TodayRow row={{ key, tag: { text: 'Pack', tone: 'amber' }, title: 'Mary', detail: 'KES 3,200 · 2 items', button: 'Open', href: '/orders/1' }} />`

## REUSE IN FUTURE PROJECTS
Any to-do list (bookings to confirm, fees to chase): keep this file, change only the builders in the lib.

## LINE BY LINE
```jsx
<Link href={row.href} className="flex items-center justify-between gap-3 rounded-lg px-2 py-3 transition hover:bg-gray-50">
```
The row is the link; faint grey on hover.
```jsx
<span className="flex min-w-0 items-center gap-3"><TagPill tag={row.tag} /> ... </span>
```
Left side. `min-w-0` lets long words shrink instead of pushing the button off the screen.
```jsx
<span className={`shrink-0 ${BTN.row}`}>{row.button}</span>
```
The action's look (88 x 32, the Orders button size). `shrink-0` stops it being squeezed.

## WHEN SOMETHING GOES WRONG
Button word cut off: it is longer than the 88px button; shorten it in `todayView.js`.

## IF YOU ONLY READ THIS PART
One link per row; the button is just a look.
