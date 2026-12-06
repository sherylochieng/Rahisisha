# **apps/web/src/components/shared/OpenPanel.js**: the frame of every panel that opens under a row

*(Week 30 Day 5, shared UI kit v1 + Batch C1c web)*

**RELATED FILES**
- [apps/web/src/components/shared/OpenPanel.js](../../../../src/components/shared/OpenPanel.js): the code this guide explains.

## WHY THIS FILE EXISTS
every panel that opens under a row (Update stock, Count stock, History, later Order details) needs the same frame: a light blue area, a title, an X in the corner, and Esc to close.

## WHY IMPORTANT
it is the one exit you asked for: X, Cancel and Esc all end up closing the panel the same way.

## DANGER
onClose must also clear the panel's typed values (the hooks do this in toggle), or an old number appears next time.

## WHAT IT SOLVES
"Where do I exit?" The X is always top right and Esc works anywhere inside.

## SYSTEM DESIGN
layer = component (shared, presentational, tiny keyboard handler). Flow: row -> [OpenPanel(title, onClose)] -> panel content. In: title, onClose, children. Out: a section. No state of its own.

## SYSTEM DESIGN PRINCIPLE
DRY (three panels used to repeat the frame); accessibility (labelled region, Esc, close button label).

## RULES
colour comes from THEME.panel (light blue, as in the approved mockup; one line to change); X has aria-label "Close"; Esc stops the event so it does not also close something behind.

## DECISIONS
the frame lives here and each panel supplies only its content.

## WHERE USED
UpdateStockPanel, CountStockPanel, StockHistory.

## TRADEOFFS
every panel gets an X, even a short one; that is what you asked for.

## HOW TO USE
<OpenPanel title="History: Silk scarf" onClose={history.toggle}>...content...</OpenPanel>

## REUSE IN FUTURE PROJECTS
1) A school fee tracker: use it for the fees list the same way, changing only the words you pass in. 2) A salon booking app: same on the Bookings page. Rahisisha-specific: the brand colours (set in tailwind.config.js and theme.js). General: all of the structure. Copy checklist: this file, theme.js, tailwind.config.js brand colours.

## WHEN SOMETHING GOES WRONG
Esc does nothing -> focus is outside the panel; click inside once. The panel colour is wrong -> THEME.panel in theme.js.

## EXPLAINED PIECE BY PIECE
Esc handler, title row with the X, then the content.

## LINE BY LINE
```js
function onKeyDown(event) { if (event.key === 'Escape') { event.stopPropagation(); onClose(); } }
```
Pressing Esc anywhere inside the panel closes it. `stopPropagation` stops the same key from also closing something behind it.
```jsx
<section aria-label={title} onKeyDown={onKeyDown} className={`flex flex-col gap-3 p-4 ${THEME.panel}`}>
```
A labelled area with the light blue panel look from theme.js, padding and a gap between its parts.
```jsx
<h3 className={THEME.panelTitle}>{title}</h3>
<button type="button" onClick={onClose} aria-label="Close" ...>&times;</button>
```
The title on the left and the X on the right. `aria-label="Close"` gives the X a name for screen readers.
```jsx
{children}
```
Whatever the panel contains (tabs and boxes, the history list...).

## IF YOU ONLY READ THIS PART
`<OpenPanel title onClose>`: the one frame for every panel (light blue, title, X, Esc). Change the colour in THEME.panel.
