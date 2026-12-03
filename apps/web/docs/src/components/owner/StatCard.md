# StatCard.js: one small number card

**FILE:** `apps/web/src/components/owner/StatCard.js`   **Added in:** Week 30 Day 5

**RELATED FILES**
- [StatCard.js](../../../../src/components/owner/StatCard.js) (the code)
- [dashboard/page.js](../../../../src/app/%28authed%29/dashboard/page.js) (four cards) and [sales/page.js](../../../../src/app/%28authed%29/sales/page.js) (three cards)
- [salesView.js](../../../../src/lib/salesView.js) (makes the words and tones it shows)
- [RestockCard.js](../../../../src/components/owner/RestockCard.js) (the older, similar card)

## WHY THIS FILE EXISTS / WHY IMPORTANT
Seven cards across two pages look the same: a label, a big number, a small line. One component keeps them identical (DRY); changing the card's look is one edit.

## DANGER
It only draws what it is given. A wrong number here means the page passed a wrong number. If `href` is set the whole card is a link, so do not put another link inside.

## WHAT IT SOLVES
"Sales today KES 8,450, +KES 2,100 more than yesterday" in one tap-friendly box.

## SYSTEM DESIGN
Layer: component (server-safe, no state).
```
page.js -> salesView words -> StatCard (YOU ARE HERE) -> HTML
```
In: `label`, `value`, optional `note`, `hint`, `hintTone` (up, down, flat), `tone` (plain, attention), `href`. Out: a box or a link. Never: fetch or calculate.

## SYSTEM DESIGN PRINCIPLE / RULES
DRY and thin shell. Unknown tones fall back to plain and flat so a typo cannot crash. `attention` is the soft-orange card (orders waiting when above 0).

## HOW TO USE
```jsx
<StatCard label="Sales today" value="KES 8,450" hint="+KES 2,100 more than yesterday" hintTone="up" href="/sales?period=today" />
```

## REUSE IN FUTURE PROJECTS
A salon app: `<StatCard label="Bookings today" value="12" href="/bookings" />`. A school fee tracker: "Fees collected". Copy the file; it only needs Tailwind and `next/link` (swap for `<a>` elsewhere). Brand classes `brand-navy` and `brand-orange` are Rahisisha specific.

## WHEN SOMETHING GOES WRONG
Card not clickable: `href` missing. Hint not coloured: `hintTone` is not `up`/`down`. Looks different from others: someone copied the markup instead of using this.

## LINE BY LINE
`const HINT_COLOURS = {...}` maps a tone to green, red or grey text. `const TONES = {...}` maps `plain` to white and `attention` to soft orange. `inside` is the shared inner markup (label, number, optional note, optional hint). `box` is the outer classes. `href ? <Link> : <div>` makes the whole card a link only when asked, with an orange border on hover.

## IF YOU ONLY READ THIS PART
One card, used everywhere. Give it words, it draws them.

## UPDATE (Week 30 Day 5)
The attention tone now has a thin orange outline (border-brand-orange) instead of the faint peach one, so cards that need you (Orders waiting, Messages) stand out. Nothing else changed.

## UPDATE (Week 30 Day 5)
The attention tone now has a thin orange outline (border-brand-orange) instead of the faint peach one, so cards that need you (Orders waiting, Messages) stand out. Nothing else changed.
