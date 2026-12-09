# PaymentsCards.js

**FILE: apps/web/src/components/owner/payments/PaymentsCards.js** 

This guide is generated from the file's own header and the comment above every piece of code, so the two always agree. If you change the code, change its comments and re-read this guide.

## RELATED FILES

- [src/components/owner/payments/PaymentsCards.js](../../../../../src/components/owner/payments/PaymentsCards.js) : the code itself.
- [apps/web/docs/src/components/owner/payments/PaymentsCards.md](PaymentsCards.md) : its own guide
- [apps/web/src/lib/paymentsView.js](../../../../../src/lib/paymentsView.js) : summaryCardsView decides every word and link on the cards
- [apps/web/src/app/(authed)/payments/page.js](../../../../../src/app/%28authed%29/payments/page.js) : reads GET /v1/payments/summary and draws this above every Payments view
- [apps/api/src/services/paymentsSummary.service.js](../../../../../../api/src/services/paymentsSummary.service.js) : the numbers behind the cards
- [apps/web/src/components/shared/StatTile.js](../../../../../src/components/shared/StatTile.js) : the shared tile this file now draws with (new tone dashed added Week 31 Day 4)
- [apps/web/tests/setupLayout2.test.mjs](../../../../../tests/setupLayout2.test.mjs) : apps/web/tests/paymentsPage.test.mjs  check the wiring

## WHY THIS FILE EXISTS

The owner opening Payments should see at once: where customers pay, what waits for them to confirm, and what they received this week.

## WHY IMPORTANT

It is the first thing on the money page. A card that links to the wrong place, or hides "waiting" when money is waiting, makes an owner miss a payment to confirm.

## DANGER

1. The pay-to card shows the owner's till or paybill. This component must only ever render inside the signed-in owner pages, never on a public page.
  2. It must draw only what summaryCardsView gives it. Never total money here.

## WHAT IT SOLVES

Real life: Amina opens Payments and sees "Paybill 123456 / Account: Zawadi", "2 orders KES 4,720.00" outlined in orange, and "KES 12,300.00 from 5 paid orders".

## SYSTEM DESIGN PRINCIPLE

Thin component (rules in paymentsView.js), single source of truth (the API number is printed as given), accessibility (each card is one link with all its words).

## SYSTEM DESIGN

Architecture: server-safe presentational component. Layer: component.
  Flow: Owner browser -> payments/page.js -> GET /v1/payments/summary -> [summaryCardsView] -> [PaymentsCards] -> HTML.
  In: cards from summaryCardsView (or null). Out: three linked cards or nothing. Must never: fetch, add up money, or hold state.
  Scale: three small boxes per page view.

## RULES

1. null in, nothing out. 2. The whole card is the link. 3. The attention outline is orange; the not-set card is dashed. 4. Same card style as the Orders overview.

## WHY IT IS USED

Without it the Payments page would repeat this markup for each of its three views.

## PRACTICAL EXAMPLE

<PaymentsCards cards={summaryCardsView(summary)} />

## DECISIONS

One shared component above all three views so the cards never disappear when the owner switches tabs. Uses the shared StatTile (the same tile as Orders and Overview) so the cards match the theme. (Week 31 Day 4) The first version drew its own tile with copied colours; it now uses StatTile, with a new tone 'dashed' added to StatTile and THEME.statTileDashed for the Not set yet card.

## WHERE USED

apps/web/src/app/(authed)/payments/page.js.

## TRADEOFFS

Gain: one place for the cards. Cost: StatTile gained one small tone ('dashed'); other screens can use it too.

## HOW TO USE

const cards = summaryCardsView(await serverGet('/payments/summary').catch(() => null));
  <PaymentsCards cards={cards} />

## REUSE IN FUTURE PROJECTS

1. Salon app: cards "Deposit goes to", "Bookings waiting", "Received this week". 2. School fee app: "Fees paid to", "Waiting for bursar", "Collected this week". Change the words in the view file only.

## WHEN SOMETHING GOES WRONG

No cards -> the summary request failed or returned an unexpected shape (the page passes null on purpose, so the rest of Payments still works). A card links to the wrong place -> check summaryCardsView href values.

## EXPLAINED PIECE BY PIECE

Card draws one linked box with title, value and sub-line. PaymentsCards puts three of them in a grid: two columns on a small screen, three on a larger one.

## LINE BY LINE

Each block below is the real code. The plain-words explanation is the comment that sits above it in the file.

```js
import StatTile from '../../shared/StatTile';
```

Plain words: this block is explained by the comments written inside it (see the code above).

```js
function Card({ card }) {
  const tone = card.attention ? 'attention' : card.dashed ? 'dashed' : 'plain';
  return <StatTile label={card.title} value={card.value} hint={card.sub} href={card.href} tone={tone} />;
}
```

Card: one tile, drawn by the shared StatTile so it follows the theme (borders, radius, number size). dashed = "not set yet" (tone dashed); attention = the orange tile for "money is waiting for you" (tone attention). title becomes the label, value the big number, sub the small line under it.

```js
export default function PaymentsCards({ cards }) {
  if (!cards) return null;
  return (
    <section aria-label="Your payments at a glance" className="grid gap-3 sm:grid-cols-3">
      <Card card={cards.payTo} />
      <Card card={cards.waiting} />
      <Card card={cards.received} />
    </section>
  );
}
```

PaymentsCards: the three cards in a grid, one column on a phone and three on a larger screen. Draws nothing when the summary failed.

## WHEN SOMETHING GOES WRONG / WHEN A TEST FAILS

No cards -> the summary request failed or returned an unexpected shape (the page passes null on purpose, so the rest of Payments still works). A card links to the wrong place -> check summaryCardsView href values.

## If you only read this part

- **Why This File Exists:**   The owner opening Payments should see at once: where customers pay, what waits for them to confirm, and what they received this week.
- **What It Solves:**   Real life: Amina opens Payments and sees "Paybill 123456 / Account: Zawadi", "2 orders KES 4,720.00" outlined in orange, and "KES 12,300.00 from 5 paid orders".
- **How To Use:**   const cards = summaryCardsView(await serverGet('/payments/summary').catch(() => null));   <PaymentsCards cards={cards} />

## Week 31 Day 4 update: shared pills and one header

Each card can be active: the card for the tab you are on (Waiting or Received) is lit with the orange outline, like the stat tiles on Orders. The Waiting card is also orange when something is waiting.
