# PlanBoxes.js

**FILE: apps/web/src/components/site/sell/PlanBoxes.js** 

This guide is generated from the file's own header and the comment above every piece of code, so the two always agree. If you change the code, change its comments and re-read this guide.

---

## RELATED FILES

- [src/components/site/sell/PlanBoxes.js](../../../../../src/components/site/sell/PlanBoxes.js) : the code itself.
- [apps/web/docs/src/components/site/sell/PlanBoxes.md](PlanBoxes.md) : the guide for this file
- [apps/web/src/lib/plansView.js](../../../../../src/lib/plansView.js) : planCards, DEFAULT_BILLING
- [apps/web/src/lib/sellContent.js](../../../../../src/lib/sellContent.js) : PLANS.cta (the Start free link)
- [apps/web/src/components/shared/PlanBox.js](../../../../../src/components/shared/PlanBox.js) : draws each box
- [apps/web/src/components/shared/BillingSwitch.js](../../../../../src/components/shared/BillingSwitch.js) : the Monthly / 6 months switch
- [apps/web/src/components/site/sell/PlansSection.js](../../../../../src/components/site/sell/PlansSection.js) : the section that places this
- [apps/web/tests/plansLayout.test.mjs](../../../../../tests/plansLayout.test.mjs) : checks the wiring

---

## WHY THIS FILE EXISTS

A visitor on /sell should see the three plans side by side and be able to flip between monthly and 6-months prices. The flip needs a bit of state, so this part is a client component, while the rest of the section stays server-side.

---

## WHY IMPORTANT

It is the public price list. A wrong or confusing price here loses a sign-up before it starts.

---

## DANGER

It must never call the API or change anything. It only shows prices and links to sign up. While plans are free to test, the section above it (PlansSection) says so.

---

## WHAT IT SOLVES

Real life: Mercy compares Duka, Biashara and Pro on her phone, flips to '6 months, 1 free', sees the totals change, and taps Start free.

---

## SYSTEM DESIGN PRINCIPLE

Single source of truth, separation of concerns, DRY (one place for each job).

---

## SYSTEM DESIGN

Layer: component (client).

  Flow: sell/page.js -> PlansSection -> [PlanBoxes: state billing] -> BillingSwitch + three PlanBox -> Link to /signup.
  It must never fetch private data or change anything.

---

## RULES

1. Prices only from plansView. 2. The link target and label from PLANS.cta in sellContent. 3. State starts on DEFAULT_BILLING. 4. One column on a phone, three from md.

---

## WHY IT IS USED

Used by PlansSection.

---

## PRACTICAL EXAMPLE

<PlanBoxes />

---

## DECISIONS

Make the whole PlansSection a client component, or only this part? Only this part: the section heading and the Coming next row stay server-rendered and light.

---

## WHERE USED

PlansSection.

---

## TRADEOFFS

Gain: small client code. Cost: two files (section and boxes). Change when: a plan comparison table is wanted.

---

## HOW TO USE

Render <PlanBoxes /> inside a section. Nothing to pass.

---

## REUSE IN FUTURE PROJECTS

1. Salon booking app: same component, change the plan words in plansView.

  2. School fee tracker: same, with your own plans.

  Copy checklist: copy PlanBoxes.js, PlanBox.js, BillingSwitch.js and plansView.js; first test: node --test tests/plansLayout.test.mjs. Rahisisha-specific: the wording and brand colours. General: the structure.

---

## WHEN SOMETHING GOES WRONG

Symptom: prices do not change on tap. Cause: the switch is not passed setBilling. Fix: check onChange.
  Symptom: a box says Start free but billing should have started. Cause: wording lives in sellContent PLANS.cta. Fix there.

---

## EXPLAINED PIECE BY PIECE

State for the billing choice; the switch; a grid of three PlanBox, each with a Start free link.

'use client';

---

## LINE BY LINE

Each block below is the real code. The plain-words explanation is the comment that sits above it in the file.

```js
import { useState } from 'react';
import Link from 'next/link';
import PlanBox from '../../shared/PlanBox';
import BillingSwitch from '../../shared/BillingSwitch';
import { PLANS } from '../../../lib/sellContent';
import { DEFAULT_BILLING, planCards } from '../../../lib/plansView';
```

Plain words: this block is explained by the comments written inside it (see the code above).

```js
export default function PlanBoxes() {
  // Which way the visitor wants to see prices: 'monthly' or 'sixMonths'. Starts on monthly.
  const [billing, setBilling] = useState(DEFAULT_BILLING);

  // The three boxes for that choice. Recalculated each time the choice changes (cheap, three items).
  const cards = planCards(billing);

  return (
    <div>
      {/* The switch, centred above the boxes. */}
      <div className="flex justify-center">
        <BillingSwitch value={billing} onChange={setBilling} />
      </div>

      {/* The boxes: one column on a phone, three side by side from tablet size. pt-3 leaves room for the Most popular badge. */}
      <div className="mt-8 grid gap-6 pt-3 md:grid-cols-3">
        {cards.map((card) => (
          <PlanBox key={card.key} card={card}>
            {/* The call to action. Everything is free while we test, so the honest button is Start free. */}
            <Link
              href={PLANS.cta.href}
              className="block rounded-lg bg-brand-orange py-3 text-center text-sm font-semibold text-white transition-all hover:-translate-y-0.5 hover:bg-brand-orange-dark"
            >
              {PLANS.cta.label}
            </Link>
          </PlanBox>
        ))}
      </div>
    </div>
  );
}
```

PlanBoxes() -> the switch and the three boxes. Real life: the part of /sell that answers "what does it cost?".

---

## WHEN SOMETHING GOES WRONG / WHEN A TEST FAILS

Symptom: prices do not change on tap. Cause: the switch is not passed setBilling. Fix: check onChange.
  Symptom: a box says Start free but billing should have started. Cause: wording lives in sellContent PLANS.cta. Fix there.

---

## If you only read this part

- **Why This File Exists:**   A visitor on /sell should see the three plans side by side and be able to flip between monthly and 6-months prices. The flip needs a bit of state, so this part is a client component, while the rest of the section stays server-side.
- **What It Solves:**   Real life: Mercy compares Duka, Biashara and Pro on her phone, flips to '6 months, 1 free', sees the totals change, and taps Start free.
- **How To Use:**   Render <PlanBoxes /> inside a section. Nothing to pass.

---

## UPDATE (Week 31 Day 5, DRY: one shared look)

The Start free link now takes its look from `THEME.ctaButton` (full-width orange) instead of its own class string. Same look; one place to change it.
