# **apps/web/src/components/shared/SectionCard.js**: the titled box

*(Week 31 Day 1, Overview in the shared look)*

**RELATED FILES**
- [apps/web/src/components/shared/SectionCard.js](../../../../src/components/shared/SectionCard.js): the code this guide explains.
- [apps/web/src/lib/theme.js](../../../../src/lib/theme.js) (guide [theme.md](../../lib/theme.md)): `THEME.sectionCard` is the box, `THEME.panelTitle` the heading.
- [apps/web/src/app/(authed)/dashboard/page.js](../../../../src/app/%28authed%29/dashboard/page.js): Sales this week, Best sellers and Latest products sit inside it.
- [apps/web/src/components/owner/BestEarners.js](../../../../src/components/owner/BestEarners.js): the Best earners card is built on it.
- [apps/web/tests/overviewLayout.test.mjs](../../../../tests/overviewLayout.test.mjs): test 11 checks it.

## WHY THIS FILE EXISTS
Every Overview box repeated the same long class text and its own heading. This is the one titled box in the Stock and Products look (grey-200 border, no shadow), with an optional small thing on the right of the heading.

## WHY IMPORTANT
Change the look once here and every card follows.

## DANGER
It only draws what it is given. Do not fetch or add state inside it; the page fetches and passes data down. Two cards with the same title get the same id (bad for screen readers), so give each card its own title.

## WHAT IT SOLVES
"Overview cards look different from Stock cards." Example: "Sales this week" with a "This week" tag on the right, bars underneath.

## SYSTEM DESIGN
Layer: shared component. Flow: `page -> [SectionCard] -> children`. In: `title`, `aside`, `className`, `children`. Out: a `<section>` labelled by its heading. No state, no JavaScript sent to the phone. One shop or 10,000: no cost.

## SYSTEM DESIGN PRINCIPLE
DRY, composition (children inside), accessibility (`aria-labelledby`).

## RULES
`title` is required text. `aside` is optional (right of the heading). `className` is **added** to the box (for example `lg:col-span-2`), it never replaces the look.

## DECISIONS
A new shared file instead of copying the box into each card. Heading uses `THEME.panelTitle` (16px display font).

## WHERE USED
Overview now; Sales, Inbox and Payments later, mockup first each.

## TRADEOFFS
Two box looks exist until the other pages move across.

## HOW TO USE
```jsx
<SectionCard title="Best sellers" aside={<TagPill tag={{ text: 'This week', tone: 'blue' }} />}>
  ...rows...
</SectionCard>
```

## REUSE IN FUTURE PROJECTS
1. **School fee tracker:** `<SectionCard title="Unpaid fees">` on the home page. 2. **Salon app:** `<SectionCard title="Today's bookings" aside="12 booked">`. Copy checklist: this file, `theme.js`, brand colours in `tailwind.config.js`; first check: `node --test tests/overviewLayout.test.mjs`.

## LINE BY LINE
```js
function idFromTitle(title) { return 'card-' + String(title).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, ''); }
```
"Best sellers" becomes `card-best-sellers`. Anything that is not a letter or digit turns into one dash; dashes at the ends are trimmed. Used so the heading and the box can point at each other.
```jsx
<section aria-labelledby={headingId} className={`${THEME.sectionCard} ${className}`.trim()}>
```
The box. `aria-labelledby` makes a screen reader announce "Best sellers, region". `.trim()` removes the extra space when `className` is empty.
```jsx
<div className="flex items-center justify-between gap-2"><h2 id={headingId} ...>{title}</h2>{aside}</div>
```
Heading row: title left, `aside` right, centred vertically so a tag sits level with the words.
```jsx
<div className="mt-3">{children}</div>
```
The content, with the same gap under every heading.

## WHEN SOMETHING GOES WRONG
| Symptom | Likely cause | Fix |
|---|---|---|
| Box has no border | file outside tailwind `content`, or `THEME.sectionCard` edited | check `tailwind.config.js` and theme test 7 |
| Two cards share an id | same title used twice | give distinct titles |
| Card too narrow/wide | `className` span missing | pass `lg:col-span-2` |

## IF YOU ONLY READ THIS PART
`<SectionCard title aside className>children</SectionCard>`: the one shared titled box. No state, no fetching.
