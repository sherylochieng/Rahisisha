# MyPlanView.js

**FILE: apps/web/src/components/owner/MyPlanView.js** 

This guide is generated from the file's own header and the comment above every piece of code, so the two always agree. If you change the code, change its comments and re-read this guide.

---

## RELATED FILES

- [src/components/owner/MyPlanView.js](../../../../src/components/owner/MyPlanView.js) : the code itself.
- [apps/web/docs/src/components/owner/MyPlanView.md](MyPlanView.md) : the guide for this file
- [apps/web/src/app/(authed)/settings/plan/page.js](../../../../src/app/%28authed%29/settings/plan/page.js) : loads GET /v1/plan and hands the answer here
- [apps/api/src/services/plan.service.js](../../../../../api/src/services/plan.service.js) : readMyPlan builds the data this screen shows
- [apps/web/src/lib/plansView.js](../../../../src/lib/plansView.js) : planOf, usageView, productLimitNotice, kes, PLAN_FEATURES
- [apps/web/src/components/owner/PlanUsageBar.js](../../../../src/components/owner/PlanUsageBar.js) : the Products and Shops bars
- [apps/web/src/components/owner/UpgradeCard.js](../../../../src/components/owner/UpgradeCard.js) : the next plan and the billing switch
- [apps/web/src/components/shared/SectionCard.js](../../../../src/components/shared/SectionCard.js) : the cards
- [apps/web/tests/plansLayout.test.mjs](../../../../tests/plansLayout.test.mjs) : checks the wiring and the honest words

---

## WHY THIS FILE EXISTS

An owner needs one place to see which plan they are on, how much of it they have used, and what the next plan would give. This is that screen, built from the answer of GET /v1/plan.

---

## WHY IMPORTANT

It is the first screen where a shop owner meets limits. The words must be calm and honest: existing products stay visible, and nothing is blocked while we test.

---

## DANGER

Presentation only: it never changes a plan and never charges. It trusts the API's numbers. If the API answer is missing parts, the screen falls back to Duka and zero use rather than crashing.

---

## WHAT IT SOLVES

Real life: Mercy opens Settings, Plan and billing, sees Duka with a 'Free while testing' tag, Products 10 of 10 in red, the sentence 'You've added 10 of 10 products. Upgrade to Biashara to add up to 100.', and 'Your existing products stay visible to customers'.

---

## SYSTEM DESIGN PRINCIPLE

Single source of truth, separation of concerns, DRY (one place for each job).

---

## SYSTEM DESIGN

Layer: component.

  Flow: Browser -> settings/plan/page.js -> serverGet('/plan') -> [MyPlanView(data)] -> SectionCards, PlanUsageBar x2, UpgradeCard.
  It must never fetch private data or change anything.

---

## RULES

1. Server component: no state here (the only state, the billing switch, is inside UpgradeCard). 2. Bad or missing data gives Duka and 0 used. 3. Always say existing products stay visible when a limit is reached. 4. While limits are not enforced, say nothing is blocked while we test.

---

## WHY IT IS USED

Used by settings/plan/page.js.

---

## PRACTICAL EXAMPLE

<MyPlanView data={{ plan: { key: 'starter' }, usage: { products: { limit: 10, used: 10 }, shops: { limit: 1, used: 1 } }, next: { key: 'growth' }, limitsEnforced: false, freeWhileTesting: true }} />

---

## DECISIONS

Compute things in the page or in this component? Here, from the data prop, so the page stays two lines and tests can feed the component any shape.

---

## WHERE USED

settings/plan/page.js.

---

## TRADEOFFS

Gain: a thin page, a testable view. Cost: none worth noting. Change when: billing starts (the Free while testing tag and the disabled upgrade button change).

---

## HOW TO USE

const data = await serverGet('/plan'); return <MyPlanView data={data} />;

---

## REUSE IN FUTURE PROJECTS

1. Salon booking app: same screen, with 'staff' and 'bookings' instead of products and shops.

  2. School fee tracker: same, with pupils.

  Copy checklist: copy MyPlanView.js with plansView.js, PlanUsageBar.js, UpgradeCard.js and the API route; first test: node --test tests/plansLayout.test.mjs. Rahisisha-specific: the wording and brand colours. General: the structure.

---

## WHEN SOMETHING GOES WRONG

Symptom: the screen shows Duka for a shop that is on Biashara. Cause: the API answer has no plan.key, so the fallback was used. Fix: check GET /v1/plan.
  Symptom: the limit sentence is missing at 10 of 10. Cause: usage.products.limit or used is not a whole number. Fix: check the API answer.

---

## EXPLAINED PIECE BY PIECE

Your plan card (name, tags, price, feature list), the What you are using card (two bars and the limit notice) and the upgrade card or a 'top plan' note.

---

## LINE BY LINE

Each block below is the real code. The plain-words explanation is the comment that sits above it in the file.

```js
import SectionCard from '../shared/SectionCard';
import PlanUsageBar from './PlanUsageBar';
import UpgradeCard from './UpgradeCard';
import { THEME, TONES } from '../../lib/theme';
import { PLAN_FEATURES, PLAN_ORDER, kes, nextPlanKeyFor, planOf, productLimitNotice, usageView } from '../../lib/plansView';
```

Plain words: this block is explained by the comments written inside it (see the code above).

```js
export default function MyPlanView({ data }) {
  // The shop's plan row. A missing or odd plan word gives Duka (the same fallback as the API).
  const plan = planOf(data?.plan?.key);

  // The two bars' numbers. Missing parts become 0 used, never NaN.
  const products = usageView(data?.usage?.products);
  // Shops: being at 1 of 1 is normal for a one-shop plan, so its bar stays calm orange (never red). Only products get the warning colours.
  const shops = { ...usageView(data?.usage?.shops), tone: 'ok' };

  // The limit sentence ('' when the shop is not at its limit).
  const notice = productLimitNotice(plan.key, data?.usage?.products);

  // The next plan: what the API says, else worked out here. null on Pro.
  const apiNext = data?.next?.key;
  const nextKey = PLAN_ORDER.includes(apiNext) ? apiNext : nextPlanKeyFor(plan.key);

  // True during testing: nothing is charged and nothing is blocked.
  const free = data?.freeWhileTesting === true;
  const enforced = data?.limitsEnforced === true;

  return (
    <div className="space-y-5">
      {/* CARD 1: which plan, with the Free while testing tag and the price it will have. */}
      <SectionCard title="Your plan" aside={free ? <span className={`${THEME.statusTag} ${TONES.green}`}>Free while testing</span> : null}>
        <p className="font-display text-2xl font-bold text-brand-navy">{plan.name}</p>
        <p className={THEME.hint}>
          {kes(plan.monthlyKes)} a month{free ? ' once billing starts. You pay nothing while we test.' : '.'}
        </p>

        {/* What this plan includes. Unbuilt things carry a Coming soon tag, so we never promise what does not work. */}
        <ul className="mt-3 space-y-1.5 text-sm">
          {PLAN_FEATURES[plan.key].map((feature) => (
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
      </SectionCard>

      {/* CARD 2: what the shop has used, and the friendly note when a limit is reached. */}
      <SectionCard title="What you are using">
        <div className="space-y-4">
          <PlanUsageBar label="Products" view={products} />
          <PlanUsageBar label="Shops" view={shops} hint={plan.shops > 1 ? 'Adding more shops is coming soon.' : ''} />
        </div>

        {/* The limit note: calm amber, never red alarm. Existing products always stay visible. */}
        {notice ? (
          <div role="status" className="mt-4 rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">
            <p className="font-semibold">{notice}</p>
            <p className="mt-1">Your existing products stay visible to customers.</p>
            {enforced ? null : <p className="mt-1">Nothing is blocked while we test.</p>}
          </div>
        ) : null}
      </SectionCard>

      {/* CARD 3: the next plan, or a note on the top plan. */}
      {nextKey ? (
        <UpgradeCard nextKey={nextKey} />
      ) : (
        <SectionCard title="You are on our top plan">
          <p className="text-sm text-gray-600">You already have everything we offer. Thank you for growing with us.</p>
        </SectionCard>
      )}
    </div>
  );
}
```

MyPlanView({ data }) -> the whole My plan screen. data is the "data" part of the answer of GET /v1/plan.

---

## WHEN SOMETHING GOES WRONG / WHEN A TEST FAILS

Symptom: the screen shows Duka for a shop that is on Biashara. Cause: the API answer has no plan.key, so the fallback was used. Fix: check GET /v1/plan.
  Symptom: the limit sentence is missing at 10 of 10. Cause: usage.products.limit or used is not a whole number. Fix: check the API answer.

---

## If you only read this part

- **Why This File Exists:**   An owner needs one place to see which plan they are on, how much of it they have used, and what the next plan would give. This is that screen, built from the answer of GET /v1/plan.
- **What It Solves:**   Real life: Mercy opens Settings, Plan and billing, sees Duka with a 'Free while testing' tag, Products 10 of 10 in red, the sentence 'You've added 10 of 10 products. Upgrade to Biashara to add up to 100.', and 'Your existing products stay visible to customers'.
- **How To Use:**   const data = await serverGet('/plan'); return <MyPlanView data={data} />;

---

## UPDATE (Week 31 Day 5, DRY: one shared look)

Two copies removed: the tick list is now the shared [PlanFeatureList.md](../shared/PlanFeatureList.md) (the Coming soon tag is drawn by TagPill, with the theme's grey), and the amber limit note uses `THEME.notice` instead of its own class string. One small visual difference: the tick lines are spaced the same as in the plan boxes (`space-y-2`). Test 8 in [plansLayout.test.md](../../../tests/plansLayout.test.md) guards both.
