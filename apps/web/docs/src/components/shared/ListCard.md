# **apps/web/src/components/shared/ListCard.js**: one list card for every page

*(Week 30 Day 5, shared UI kit v1 + Batch C1c web)*

**RELATED FILES**
- [apps/web/src/components/shared/ListCard.js](../../../../src/components/shared/ListCard.js): the code this guide explains.

## WHY THIS FILE EXISTS
every list on the dashboard shows rows as rounded cards that turn orange when open (Orders, Stock, Products soon). This is that card, written once.

## WHY IMPORTANT
it is the single place that says what a resting, hovered and open card look like, so Orders and Stock can never drift apart again.

## DANGER
if someone writes the card classes by hand in a page instead, that page quietly stops matching. Keep using ListCard.

## WHAT IT SOLVES
"The open card is navy on Stock but orange on Orders." Both now read THEME.cardSelected.

## SYSTEM DESIGN
layer = component (shared, presentational). Flow: page -> row component -> [ListCard] -> THEME recipe -> Tailwind. In: selected (true/false), children, optional className. Out: one <li>. It holds no state and never fetches.

## SYSTEM DESIGN PRINCIPLE
DRY; presentational component; single source of truth for the card look.

## RULES
selected true = orange outline on a light orange fill; false = white with a grey outline that darkens on hover. overflow-hidden keeps an open panel inside the rounded corners.

## DECISIONS
renders an <li> because every list here is a <ul>; a page that needs a <div> can wrap it.

## WHERE USED
StockRow.js now; Orders, Products and Payments adopt it page by page.

## TRADEOFFS
one fixed look; a page wanting a different card adds its own recipe to theme.js instead of overriding here.

## HOW TO USE
<ul><ListCard selected={open}><div>...row...</div>{open && <OpenPanel>...</OpenPanel>}</ListCard></ul>

## REUSE IN FUTURE PROJECTS
1) A school fee tracker: use it for the fees list the same way, changing only the words you pass in. 2) A salon booking app: same on the Bookings page. Rahisisha-specific: the brand colours (set in tailwind.config.js and theme.js). General: all of the structure. Copy checklist: this file, theme.js, tailwind.config.js brand colours.

## WHEN SOMETHING GOES WRONG
the card is not orange when open -> the page passed selected={false}; check the open state. Corners look square -> something inside is wider than the card; keep overflow-hidden.

## EXPLAINED PIECE BY PIECE
one function: pick the recipe from `selected`, draw an <li>.

## LINE BY LINE
```js
export default function ListCard({ selected = false, className = '', children }) {
```
Props: `selected` (is this the open card), `className` (optional extras such as spacing), `children` (the row and its panel).
```js
const look = selected ? THEME.cardSelected : THEME.card;
```
Picks the recipe from theme.js: orange outline on light orange when open, white with a grey outline otherwise. Real life: tap a product and its card turns orange.
```js
return <li className={`overflow-hidden ${look} ${className}`.trim()}>{children}</li>;
```
Draws the list item. `overflow-hidden` makes an open panel follow the rounded corners; `.trim()` removes the stray space when `className` is empty.

## IF YOU ONLY READ THIS PART
`<ListCard selected={open}>` gives the Orders card look. Open means orange. Never write card classes by hand.
