# PlanBox.js

**FILE: apps/web/src/components/shared/PlanBox.js** 

This guide is generated from the file's own header and the comment above every piece of code, so the two always agree. If you change the code, change its comments and re-read this guide.

---

## RELATED FILES

- [src/components/shared/PlanBox.js](../../../../src/components/shared/PlanBox.js) : the code itself.
- [apps/web/docs/src/components/shared/PlanBox.md](PlanBox.md) : the guide for this file
- [apps/web/src/lib/plansView.js](../../../../src/lib/plansView.js) : planCards() makes the card this box draws
- [apps/web/src/components/site/sell/PlanBoxes.js](../../../../src/components/site/sell/PlanBoxes.js) : three boxes with a Start free link on /sell
- [apps/web/src/components/owner/UpgradeCard.js](../../../../src/components/owner/UpgradeCard.js) : one box with a disabled Upgrade button on My plan
- [apps/web/tests/plansLayout.test.mjs](../../../../tests/plansLayout.test.mjs) : checks the Most popular badge and the Coming soon tag are drawn

---

## WHY THIS FILE EXISTS

The public page and the owner's upgrade card show the same plan box. One component draws it, and the caller puts its own button inside (children).

---

## WHY IMPORTANT

This is where a promise is made to a person who may pay. It must show the Coming soon tag on every unbuilt feature, so nothing is promised that does not work.

---

## DANGER

It shows exactly what the card says. If a card wrongly has soon: false for an unbuilt feature, this box promises it. Fix the data in plansView, not here.

---

## WHAT IT SOLVES

Real life: Mercy sees Biashara with 'Automatic M-Pesa payments' and a small grey Coming soon tag, so she knows it is planned, not live.

---

## SYSTEM DESIGN PRINCIPLE

Single source of truth, separation of concerns, DRY (one place for each job).

---

## SYSTEM DESIGN

Layer: component.

  Flow: plansView.planCards -> [PlanBox(card, children)] -> one card. In: card and an optional button. Out: markup only.
  It must never fetch private data or change anything.

---

## RULES

1. No state, no fetch. 2. Every soon feature gets the tag. 3. Most popular badge only when card.popular. 4. The button is passed in, so this file never decides where it goes.

---

## WHY IT IS USED

Used by PlanBoxes, UpgradeCard.

---

## PRACTICAL EXAMPLE

<PlanBox card={planCards('monthly')[1]}><Link href="/signup">Start free</Link></PlanBox>

---

## DECISIONS

Put the button inside the box (children) or have a fixed button? Children: the public page links to sign up, the owner card shows 'opens soon'.

---

## WHERE USED

PlanBoxes, UpgradeCard.

---

## TRADEOFFS

Gain: one design. Cost: a new box layout means editing one file, which is the point.

---

## HOW TO USE

Pass a card from planCards(billing) and, if you want a button, put it between the tags.

---

## REUSE IN FUTURE PROJECTS

1. Salon booking app: same component, change the plan words in plansView.

  2. School fee tracker: same, with your own plans.

  Copy checklist: copy PlanBox.js and plansView.js, first test: node --test tests/plansLayout.test.mjs. Rahisisha-specific: the wording and brand colours. General: the structure.

---

## WHEN SOMETHING GOES WRONG

Symptom: the badge or tag is missing. Cause: card.popular or feature.soon is false in plansView. Fix there.
  Symptom: boxes have different heights. Cause: h-full or flex-1 removed. Fix: keep them.

---

## EXPLAINED PIECE BY PIECE

Outer box (orange ring when popular), badge, name and blurb, price line, 'you save' note, the feature list with a green tick and an optional Coming soon tag, and the button slot at the bottom.

PlanBox({ card, children }) -> one plan box. card = one item from planCards(); children = the button (optional).

---

## LINE BY LINE

Each block below is the real code. The plain-words explanation is the comment that sits above it in the file.

```js
export default function PlanBox({ card, children = null }) {
  // The popular box gets an orange ring so the eye lands on it first.
  const frame = card.popular ? 'border-brand-orange ring-2 ring-brand-orange' : 'border-gray-200';
  return (
    // The box. flex-col with h-full makes all three boxes the same height, with the button at the bottom.
    <div className={`relative flex h-full flex-col rounded-2xl border bg-white p-5 ${frame}`}>
      {/* The Most popular badge sits on the top edge. Only the popular card has it. */}
      {card.popular && (
        <span className="absolute -top-3 left-5 rounded-full bg-brand-orange px-3 py-0.5 text-[11px] font-bold text-white">Most popular</span>
      )}

      {/* The plan name and the one-line "who it is for". */}
      <h3 className="font-display text-lg font-bold text-brand-navy">{card.name}</h3>
      <p className="text-xs text-gray-500">{card.blurb}</p>

      {/* The price: the big number and the small unit beside it. Example: KES 499 a month. */}
      <p className="mt-4">
        <span className="font-display text-3xl font-bold text-brand-navy">{card.price.main}</span>{' '}
        <span className="text-sm text-gray-500">{card.price.unit}</span>
      </p>

      {/* The 'you save' line for 6 months. min-h keeps the boxes level when this line is empty (monthly). */}
      <p className="mt-1 min-h-[1rem] text-xs font-medium text-green-700">{card.price.note}</p>

      {/* The feature lines. flex-1 pushes the button to the bottom. A soon line gets a small grey Coming soon tag. */}
      <ul className="mt-4 flex-1 space-y-2 text-sm">
        {card.features.map((feature) => (
          <li key={feature.text} className="flex items-start gap-2">
            <span className="mt-0.5 text-green-600" aria-hidden="true">✓</span>
            <span className="min-w-0 flex-1 text-brand-navy">
              {feature.text}
              {feature.soon && (
                <span className="ml-2 inline-block whitespace-nowrap rounded-full bg-gray-100 px-2 py-0.5 text-[10px] font-bold text-gray-600">Coming soon</span>
              )}
            </span>
          </li>
        ))}
      </ul>

      {/* The button slot. Nothing is drawn when the caller passes no button. */}
      {children ? <div className="mt-5">{children}</div> : null}
    </div>
  );
}
```

Plain words: this block is explained by the comments written inside it (see the code above).

---

## WHEN SOMETHING GOES WRONG / WHEN A TEST FAILS

Symptom: the badge or tag is missing. Cause: card.popular or feature.soon is false in plansView. Fix there.
  Symptom: boxes have different heights. Cause: h-full or flex-1 removed. Fix: keep them.

---

## If you only read this part

- **Why This File Exists:**   The public page and the owner's upgrade card show the same plan box. One component draws it, and the caller puts its own button inside (children).
- **What It Solves:**   Real life: Mercy sees Biashara with 'Automatic M-Pesa payments' and a small grey Coming soon tag, so she knows it is planned, not live.
- **How To Use:**   Pass a card from planCards(billing) and, if you want a button, put it between the tags.

---

## UPDATE (Week 31 Day 5, DRY: one shared look)

The feature list (ticks and the hand-written Coming soon pill) moved out into the shared [PlanFeatureList.md](PlanFeatureList.md), so the plan boxes and My plan draw the very same list. This file now has one import and one line `<PlanFeatureList features={card.features} className="mt-4 flex-1" />` where the list used to be. The look on screen is unchanged. Test 8 in [plansLayout.test.md](../../../tests/plansLayout.test.md) checks nobody copies the pill back in.
