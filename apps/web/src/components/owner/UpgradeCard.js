// =============================================================================
// FILE: apps/web/src/components/owner/UpgradeCard.js   (Week 31 Day 5, Plans and billing, the upgrade card on My plan)
// =============================================================================
//
// RELATED FILES
//
//   apps/web/docs/src/components/owner/UpgradeCard.md  .. the guide for this file
//   apps/web/src/lib/plansView.js  .. planCards, DEFAULT_BILLING
//   apps/web/src/components/shared/PlanBox.js  .. draws the next plan
//   apps/web/src/components/shared/BillingSwitch.js  .. the Monthly / 6 months switch
//   apps/web/src/components/shared/SectionCard.js  .. the card around it
//   apps/web/src/components/owner/MyPlanView.js  .. places it when there is a next plan
//   apps/web/tests/plansLayout.test.mjs  .. checks the button is honest (disabled, "opens soon")
//
// -----------------------------------------------------------------------------
//
// WHY THIS FILE EXISTS
//
//   When a shop is on Duka or Biashara, the My plan screen shows what the next plan would give and what it costs, with the same billing switch as the public page.
//
// -----------------------------------------------------------------------------
//
// WHY IMPORTANT
//
//   It is where an owner decides to upgrade. It must not pretend a payment exists: nothing can be bought yet, so the button is disabled and says so.
//
// -----------------------------------------------------------------------------
//
// DANGER
//
//   Never make the button active until a real payment flow exists. A button that does nothing, or charges nothing but says 'upgraded', would mislead the owner.
//
// -----------------------------------------------------------------------------
//
// WHAT IT SOLVES
//
//   Real life: Mercy on Duka sees Biashara KES 499 a month, flips to 6 months and sees KES 2,495, and reads 'Upgrading opens soon. Plans are free while we test'.
//
// -----------------------------------------------------------------------------
//
// SYSTEM DESIGN
//
//   Layer: component (client).
//
//   Flow: MyPlanView -> [UpgradeCard(nextKey)] -> BillingSwitch + PlanBox (+ disabled button).
//   It must never fetch private data or change anything.
//
// -----------------------------------------------------------------------------
//
// SYSTEM DESIGN PRINCIPLE
//
//   Single source of truth, separation of concerns, DRY (one place for each job).
//
// -----------------------------------------------------------------------------
//
// RULES
//
//   1. No payment here. 2. The box is the same PlanBox as the public page, without the Most popular badge. 3. Nothing is drawn for an unknown plan word.
//
// -----------------------------------------------------------------------------
//
// WHY IT IS USED
//
//   Used by MyPlanView.
//
// -----------------------------------------------------------------------------
//
// PRACTICAL EXAMPLE
//
//   <UpgradeCard nextKey="growth" />
//
// -----------------------------------------------------------------------------
//
// DECISIONS
//
//   Show a disabled button or hide the card until billing exists? Show it: the owner sees the path and the price in advance; the honest word 'opens soon' sets expectations.
//
// -----------------------------------------------------------------------------
//
// WHERE USED
//
//   MyPlanView.
//
// -----------------------------------------------------------------------------
//
// TRADEOFFS
//
//   Gain: owners see the upgrade path now. Cost: the button changes later, when billing is built.
//
// -----------------------------------------------------------------------------
//
// HOW TO USE
//
//   <UpgradeCard nextKey={data.next.key} />
//
// -----------------------------------------------------------------------------
//
// REUSE IN FUTURE PROJECTS
//
//   1. Salon booking app: same component, change the plan words in plansView.
//
//   2. School fee tracker: same, with your own plans.
//
//   Copy checklist: copy UpgradeCard.js, PlanBox.js, BillingSwitch.js, plansView.js; first test: node --test tests/plansLayout.test.mjs. Rahisisha-specific: the wording and brand colours. General: the structure.
//
// -----------------------------------------------------------------------------
//
// WHEN SOMETHING GOES WRONG
//
//   Symptom: card is missing. Cause: nextKey is null (Pro) or not a plan word. Fix: expected on Pro.
//   Symptom: the button can be tapped. Cause: disabled removed. Fix: restore it until billing exists.
//
// -----------------------------------------------------------------------------
//
// UPDATE (Week 31 Day 5, DRY)
//   The greyed button now uses the shared THEME.ctaButtonOff recipe.
//
// EXPLAINED PIECE BY PIECE
//
//   Billing state, the switch, the next plan's box with a disabled button and a note.
//
// =============================================================================
'use client';

import { useState } from 'react';
import SectionCard from '../shared/SectionCard';
import PlanBox from '../shared/PlanBox';
import BillingSwitch from '../shared/BillingSwitch';
import { DEFAULT_BILLING, planCards } from '../../lib/plansView';
import { THEME } from '../../lib/theme';

// UpgradeCard({ nextKey }) -> the next plan, with the billing switch. Draws nothing when nextKey is not a plan.
export default function UpgradeCard({ nextKey }) {
  // Monthly or 6 months. Starts on monthly.
  const [billing, setBilling] = useState(DEFAULT_BILLING);

  // Find the next plan's box among the three. No match (null on Pro, or a made-up word) means no card.
  const card = planCards(billing).find((c) => c.key === nextKey);
  if (!card) return null;

  return (
    <SectionCard title={`Upgrade to ${card.name}`}>
      {/* The switch above the box. */}
      <div className="mb-4">
        <BillingSwitch value={billing} onChange={setBilling} />
      </div>

      {/* The same box as the public page, but without the Most popular badge (it is not a sales page here). */}
      <PlanBox card={{ ...card, popular: false }}>
        {/* A disabled button, because nothing can be bought yet. Honest words, not a button that does nothing silently. */}
        <button type="button" disabled className={THEME.ctaButtonOff}>
          Upgrading opens soon
        </button>
        <p className="mt-2 text-center text-xs text-gray-500">Plans are free while we test. We will tell you well before anything changes.</p>
      </PlanBox>
    </SectionCard>
  );
}
