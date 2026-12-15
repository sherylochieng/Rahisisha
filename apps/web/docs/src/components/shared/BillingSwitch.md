# BillingSwitch.js

**FILE: apps/web/src/components/shared/BillingSwitch.js** 

This guide is generated from the file's own header and the comment above every piece of code, so the two always agree. If you change the code, change its comments and re-read this guide.

---

## RELATED FILES

- [src/components/shared/BillingSwitch.js](../../../../src/components/shared/BillingSwitch.js) : the code itself.
- [apps/web/docs/src/components/shared/BillingSwitch.md](BillingSwitch.md) : the guide for this file
- [apps/web/src/lib/plansView.js](../../../../src/lib/plansView.js) : BILLING_CHOICES (the two words) and isBilling
- [apps/web/src/components/site/sell/PlanBoxes.js](../../../../src/components/site/sell/PlanBoxes.js) : uses it on the public /sell page
- [apps/web/src/components/owner/UpgradeCard.js](../../../../src/components/owner/UpgradeCard.js) : uses it on the owner upgrade card
- [apps/web/tests/plansLayout.test.mjs](../../../../tests/plansLayout.test.mjs) : checks it is used in both places

---

## WHY THIS FILE EXISTS

Two screens let the person choose between paying monthly and paying 6 months for the price of 5. One shared switch means the same look, the same words and the same keyboard behaviour in both.

---

## WHY IMPORTANT

It decides which price is shown. A switch that shows one thing and selects another would show the wrong price to a person deciding whether to pay.

---

## DANGER

It only reports the choice upward (onChange). It never stores anything and never charges. The parent owns the state; if the parent forgets to pass value, nothing looks selected.

---

## WHAT IT SOLVES

Real life: Wanjiru taps '6 months, 1 free' and every price on the page changes to 5 times the monthly price with the 'you save' line.

---

## SYSTEM DESIGN PRINCIPLE

Single source of truth, separation of concerns, DRY (one place for each job).

---

## SYSTEM DESIGN

Layer: component (client).

  Flow: PlanBoxes / UpgradeCard (state) -> [BillingSwitch(value, onChange)] -> two buttons. Out: onChange('monthly' or 'sixMonths').
  It must never fetch private data or change anything.

---

## RULES

1. Controlled: value in, onChange out. 2. aria-pressed on each button so a screen reader says which one is on. 3. type="button" so it never submits a form. 4. Words only from BILLING_CHOICES.

---

## WHY IT IS USED

Used by PlanBoxes (public /sell), UpgradeCard (My plan).

---

## PRACTICAL EXAMPLE

<BillingSwitch value={billing} onChange={setBilling} />

---

## DECISIONS

Two buttons (segmented) versus a toggle switch or a drop-down: two named choices are clearer than an unlabeled toggle, and there is room on a phone.

---

## WHERE USED

PlanBoxes (public /sell), UpgradeCard (My plan).

---

## TRADEOFFS

Gain: one look everywhere. Cost: a third choice (12 months) means editing BILLING_CHOICES and the price rules.

---

## HOW TO USE

const [billing, setBilling] = useState(DEFAULT_BILLING);
  <BillingSwitch value={billing} onChange={setBilling} />

---

## REUSE IN FUTURE PROJECTS

1. Salon booking app: same component, change the plan words in plansView.

  2. School fee tracker: same, with your own plans.

  Copy checklist: copy BillingSwitch.js and plansView.js (BILLING_CHOICES), first test to run: node --test tests/plansLayout.test.mjs. Rahisisha-specific: the wording and brand colours. General: the structure.

---

## WHEN SOMETHING GOES WRONG

Symptom: nothing looks selected. Cause: value is not 'monthly' or 'sixMonths'. Fix: start the state with DEFAULT_BILLING.
  Symptom: the page jumps to the top on tap. Cause: a button without type="button" inside a form. Fix: keep type="button".

---

## EXPLAINED PIECE BY PIECE

One row of two buttons. The button whose key equals value is filled navy; the other is plain. Tapping calls onChange with that key.

'use client';

---

## LINE BY LINE

Each block below is the real code. The plain-words explanation is the comment that sits above it in the file.

```js
import { BILLING_CHOICES } from '../../lib/plansView';
```

Plain words: this block is explained by the comments written inside it (see the code above).

```js
export default function BillingSwitch({ value, onChange, className = '' }) {
  return (
    // The pill-shaped holder. role="group" and the label tell a screen reader what these two buttons are for.
    <div role="group" aria-label="How often you pay" className={`inline-flex rounded-full border border-gray-200 bg-white p-1 ${className}`.trim()}>
      {BILLING_CHOICES.map((choice) => {
        // Is this the chosen one? Real life: the filled button is the price list you are looking at.
        const on = choice.key === value;
        return (
          // One button. min-h-[40px] keeps a comfortable tap size on a phone. aria-pressed says on or off to screen readers.
          <button
            key={choice.key}
            type="button"
            aria-pressed={on}
            onClick={() => onChange(choice.key)}
            className={`min-h-[40px] rounded-full px-4 text-xs font-semibold transition ${on ? 'bg-brand-navy text-white' : 'text-gray-600 hover:bg-gray-50'}`}
          >
            {choice.label}
          </button>
        );
      })}
    </div>
  );
}
```

BillingSwitch({ value, onChange, className }) -> the two-choice switch.   value = the chosen key now; onChange(key) = what to do when the person taps the other one.

---

## WHEN SOMETHING GOES WRONG / WHEN A TEST FAILS

Symptom: nothing looks selected. Cause: value is not 'monthly' or 'sixMonths'. Fix: start the state with DEFAULT_BILLING.
  Symptom: the page jumps to the top on tap. Cause: a button without type="button" inside a form. Fix: keep type="button".

---

## If you only read this part

- **Why This File Exists:**   Two screens let the person choose between paying monthly and paying 6 months for the price of 5. One shared switch means the same look, the same words and the same keyboard behaviour in both.
- **What It Solves:**   Real life: Wanjiru taps '6 months, 1 free' and every price on the page changes to 5 times the monthly price with the 'you save' line.
- **How To Use:**   const [billing, setBilling] = useState(DEFAULT_BILLING);   <BillingSwitch value={billing} onChange={setBilling} />

---

## UPDATE (Week 31 Day 5, yearly plan)

The switch now draws three buttons (Monthly, 6 months 1 free, Yearly 2 free) because `BILLING_CHOICES` has three items. Button padding went from `px-4` to `px-3` so all three fit on a 360 px phone; inside the narrow upgrade card the longer labels wrap onto two lines, which is fine. Where this guide says "two buttons", read "the buttons in BILLING_CHOICES".
