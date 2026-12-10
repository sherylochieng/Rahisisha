**FILE: apps/web/src/components/owner/NavIcon.js (Week 31 Day 2, Sidebar icons)**

RELATED FILES
- [NavIcon.js](../../../../src/components/owner/NavIcon.js) : the code.
- [navGroups.md](../../lib/navGroups.md) : names the icon for each group.
- [Sidebar.md](Sidebar.md) : draws it.
- [navLayout.test.md](../../../tests/navLayout.test.md), [navGroups.test.md](../../../tests/navGroups.test.md) : the checks.

## WHY THIS FILE EXISTS
Icons without adding a library: each is a few strokes in a 24 by 24 box that takes the text colour.

## WHY IMPORTANT / DANGER
Icons are decoration only; the heading words carry the meaning. Icon names must match `navGroups.js` (a test checks it). Never use an icon as the only label.

## WHAT IT SOLVES
A sun beside Your day, a bag beside Sell to customers, a box beside Your products, cash beside Track your money, a trend arrow beside Grow your business, a shop beside My shop, a rocket on the setup button.

## SYSTEM DESIGN
Layer: component (server, no state). `Sidebar -> NavIcon name -> inline svg`. Principle: no dependency for a handful of shapes.

## RULES
`aria-hidden="true"` always; `stroke="currentColor"`; an unknown name draws three dots.

## HOW TO USE
`<NavIcon name="sun" />` (optional `className` to resize).

## REUSE IN FUTURE PROJECTS
Any small app: add a path to `ICONS`.

## LINE BY LINE
`ICONS` maps a name to the inside of an svg. The component wraps it in an `<svg viewBox="0 0 24 24">` with rounded strokes and uses `ICONS[name] ?? ICONS.dots`.

## WHEN SOMETHING GOES WRONG
Three dots where an icon should be: the name is not in `ICONS`.

## IF YOU ONLY READ THIS PART
Eight tiny drawings, hidden from screen readers.

## UPDATE (Week 31 Day 5, owner menu, Settings and page intros)

New icons: dashboard, message, users, warehouse, receipt, chart, eye, cart, settings, tag, book, logout, chevron, help (also store used by Settings). Nothing was removed.
