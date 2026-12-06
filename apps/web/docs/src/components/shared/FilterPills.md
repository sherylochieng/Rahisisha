# **apps/web/src/components/shared/FilterPills.js**: the row of round filter pills

*(Week 30 Day 5, shared UI kit v1 + Batch C1c web)*

**RELATED FILES**
- [apps/web/src/components/shared/FilterPills.js](../../../../src/components/shared/FilterPills.js): the code this guide explains.

## WHY THIS FILE EXISTS
the row of round filter pills (All, Running low, Sold out...) appears on Orders and Stock and will on Products. One component, one look: the lit pill is light orange with an orange outline.

## WHY IMPORTANT
the lit pill is how you know which filter you are on; it must read the same on every page.

## DANGER
pills are links, so each item needs a real href that keeps the search, category and sort. A wrong href loses the owner's place.

## WHAT IT SOLVES
"The pills on Stock are not the same as Orders." Now both use THEME.pill, pillOn and pillOff.

## SYSTEM DESIGN
layer = component (shared, presentational). Flow: page builds items with hrefs -> [FilterPills] -> Links. In: label (for screen readers), items [{ key, label, href }], current key. Out: a <nav>. No state; changing a pill is a normal page navigation.

## SYSTEM DESIGN PRINCIPLE
DRY; the URL is the state (shareable, back button works); presentational component.

## RULES
the pill whose key equals `current` is lit and has aria-current="page". The row scrolls sideways on a small phone instead of wrapping.

## DECISIONS
links, not buttons, so the filter is in the address bar and the back button works.

## WHERE USED
the Stock page; Orders and Products can adopt it.

## TRADEOFFS
each click reloads the list from the server (that is what keeps numbers true).

## HOW TO USE
<FilterPills label="Filter the stock" items={[{ key: "all", label: "All 24", href: "/stock" }]} current="all" />

## REUSE IN FUTURE PROJECTS
1) A school fee tracker: use it for the fees list the same way, changing only the words you pass in. 2) A salon booking app: same on the Bookings page. Rahisisha-specific: the brand colours (set in tailwind.config.js and theme.js). General: all of the structure. Copy checklist: this file, theme.js, tailwind.config.js brand colours.

## WHEN SOMETHING GOES WRONG
two pills lit -> two items share a key. A pill does nothing -> its href is empty.

## EXPLAINED PIECE BY PIECE
one nav, one Link per item, lit or resting look picked from `current`.

## LINE BY LINE
```jsx
<nav aria-label={label} className="flex gap-2 overflow-x-auto whitespace-nowrap">
```
A navigation area named for screen readers. The row scrolls sideways on a narrow phone instead of wrapping.
```js
const on = item.key === current;
```
The pill whose key matches the current filter is the lit one.
```jsx
<Link key={item.key} href={item.href} aria-current={on ? 'page' : undefined} className={`${THEME.pill} ${on ? THEME.pillOn : THEME.pillOff}`}>
```
Each pill is a link to a page address that already keeps your search, category and sort. Lit = light orange with an orange outline; resting = white with a grey outline.

## IF YOU ONLY READ THIS PART
`<FilterPills label items current />`. Pills are links, the lit one is light orange. Build each href so it keeps search, category and sort.

## UPDATE (6 Dec, phone fix): hidden scrollbar

Added `[scrollbar-width:none] [&::-webkit-scrollbar]:hidden` to the row so the thick grey scrollbar no longer shows under the pills on a phone. The row still scrolls sideways by swiping.
