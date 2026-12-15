# ShopPlanBox.js

**FILE: apps/web/src/components/admin/ShopPlanBox.js** 

This guide is generated from the file's own header and the comment above every piece of code, so the two always agree. If you change the code, change its comments and re-read this guide.

---

## RELATED FILES

- [src/components/admin/ShopPlanBox.js](../../../../src/components/admin/ShopPlanBox.js) : the code itself.
- [apps/web/docs/src/components/admin/ShopPlanBox.md](ShopPlanBox.md) : the guide for this file
- [apps/web/src/app/admin/(panel)/shops/[id]/ShopDetail.js](../../../../src/app/admin/%28panel%29/shops/[id]/ShopDetail.js) : renders this box under Actions and reloads the shop when it finishes
- [apps/web/src/lib/shopPlanView.js](../../../../src/lib/shopPlanView.js) : the choices, the form check and the Last change line
- [apps/web/src/lib/admin/reasonRules.js](../../../../src/lib/admin/reasonRules.js) : the shared reason limit
- [apps/web/src/lib/admin/adminApi.js](../../../../src/lib/admin/adminApi.js) : changeShopPlan, the call to the API
- [apps/web/src/components/admin/ShopActions.js](../../../../src/components/admin/ShopActions.js) : the sibling box (suspend, verify) this one sits beside
- [apps/web/src/components/admin/AdminField.js](../../../../src/components/admin/AdminField.js) : and AdminButton.js  .. the shared field and button
- [apps/api/src/routes/adminShops.routes.js](../../../../../api/src/routes/adminShops.routes.js) : POST /v1/admin/shops/:id/plan
- [apps/web/tests/shopPlanBoxWiring.test.mjs](../../../../tests/shopPlanBoxWiring.test.mjs) : proves the box is wired to the shared pieces

---

## WHY THIS FILE EXISTS

Head office needs one place on the shop's page to move a shop between Duka, Biashara and Pro and to write down why. Until automatic payments exist, this box is how a paid plan becomes real.

---

## WHY IMPORTANT

It is the only way a shop's plan changes. If it is wrong, a paying shop stays on a small plan, or a shop gets a bigger plan with no record.

---

## DANGER

The box is only safe because the page is behind the admin login and the API checks the admin again. Never render it on a page a shop owner can open. The reason is shown as plain text only (React escapes it). It moves no money.

---

## WHAT IT SOLVES

Real life: a trader sends KES 499 by M-Pesa and WhatsApps you. You open her shop, tick Biashara, write "Paid KES 499 by M-Pesa 15 Dec", press Save plan, and her product limit rises at once.

---

## SYSTEM DESIGN PRINCIPLE

Single source of truth, separation of concerns, DRY (one place for each job).

---

## SYSTEM DESIGN

Layer: component (client).

  Flow: Admin browser -> ShopDetail -> ShopPlanBox -> adminApi.changeShopPlan -> POST /v1/admin/shops/:id/plan -> requirePlatformAdmin -> changeShopPlan -> Postgres (tenants + audit_logs, one transaction).

  Layer: component (client). It holds only the form's own state; every rule lives in shopPlanView.js and reasonRules.js.
  It must never fetch private data or change anything.

---

## RULES

1. Check first with checkPlanForm, then call the API; the API repeats every rule. 2. On 401 go to login; on 409 or 404 reload so the screen tells the truth. 3. A deleted shop shows no box. 4. Plain text only.

---

## WHY IT IS USED

Used by ShopDetail.js (the admin shop page).

---

## PRACTICAL EXAMPLE

<ShopPlanBox shop={shop} onDone={reload} />   // inside ShopDetail, next to <ShopActions />

---

## DECISIONS

An inline form (the layout you chose, option A) versus opening the shared reason dialog: inline shows the choices and the reason together. The reason rule is still shared through reasonRules.js, so nothing is copied.

---

## WHERE USED

ShopDetail.js (the admin shop page).

---

## TRADEOFFS

Gain: one clear box, same look as the Actions box. Cost: one more form state. When automatic payments arrive, this box stays as the manual override.

---

## HOW TO USE

import ShopPlanBox from '../../../../../components/admin/ShopPlanBox';
  <ShopPlanBox shop={shop} onDone={reload} />
  shop must carry id, plan, status and receipts (GET /v1/admin/shops/:id gives all four).

---

## REUSE IN FUTURE PROJECTS

1. Salon booking app: head office moves a salon to a bigger tier after a bank transfer; copy the box and change the choices.

  2. School fee tracker: head office moves a school between tiers; same box, a different price list.

  Copy checklist: copy ShopPlanBox.js, shopPlanView.js, reasonRules.js and their tests; add changeShopPlan to your admin API client; first test: node --test tests/shopPlanBoxWiring.test.mjs. Rahisisha-specific: the wording and brand colours. General: the structure.

---

## WHEN SOMETHING GOES WRONG

Symptom: Save plan says 'Choose a different one'. Cause: the same plan as today is ticked, which is correct.

  Symptom: 401 and you land on the login page. Cause: the admin session ended; sign in again.

  Symptom: 'This shop is already on that plan' after you clicked once. Cause: someone else changed it first; the page reloads to show the truth.

  Symptom: the box does not appear. Cause: the shop is deleted, or the page did not render ShopPlanBox.

---

## EXPLAINED PIECE BY PIECE

State (chosen plan, reason, busy, error, notice); save() which checks, calls the API and reloads; then the form: three plan radios, the reason box, the message lines and the Save button; last, the Last change line.

'use client';

---

## LINE BY LINE

Each block below is the real code. The plain-words explanation is the comment that sits above it in the file.

```js
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { adminApi } from '../../lib/admin/adminApi';
import { redirectIfSignedOut } from '../../lib/admin/adminSession';
import { REASON_MAX } from '../../lib/admin/reasonRules';
import { PLAN_CHOICES, checkPlanForm, lastPlanChange, planName } from '../../lib/shopPlanView';
import { formatNairobiDate } from '../../lib/format';
import AdminButton from './AdminButton';
import AdminField from './AdminField';
import FormError from '../shared/FormError';
```

Plain words: this block is explained by the comments written inside it (see the code above).

```js
export default function ShopPlanBox({ shop, onDone }) {
  const router = useRouter();
  // The plan the admin has ticked. Starts on the shop's current plan, so nothing looks changed until they pick another.
  const [chosen, setChosen] = useState(shop.plan);
  // The written reason.
  const [reason, setReason] = useState('');
  // True while the request is on its way (locks the button).
  const [busy, setBusy] = useState(false);
  // One plain sentence when something is wrong (from our check or from the API).
  const [error, setError] = useState('');
  // The green "done" line after a save.
  const [notice, setNotice] = useState('');

  // A deleted shop has no plan to change (the API refuses too). Show nothing instead of a box that can only fail.
  if (shop.status === 'deleted') return null;

  // The newest plan change in the receipts, for the small "Last change" line, or null.
  const last = lastPlanChange(shop.receipts);

  // Pressing Save plan.
  async function save(event) {
    event.preventDefault();
    setNotice('');
    // Our own check first (friendly, no network). The API repeats every rule.
    const problem = checkPlanForm({ currentKey: shop.plan, chosenKey: chosen, reason });
    if (problem) {
      setError(problem);
      return;
    }
    setBusy(true);
    setError('');
    try {
      await adminApi.changeShopPlan(shop.id, chosen, reason.trim());
    } catch (err) {
      // Signed out: go to the login page.
      if (redirectIfSignedOut(err, router)) return;
      // The shop changed under us (already on that plan, deleted): refresh so the screen tells the truth.
      if (err.status === 409 || err.status === 404) onDone();
      setError(err.message);
      setBusy(false);
      return;
    }
    // Success: clear the form, say so, and refresh the shop and its receipts.
    setBusy(false);
    setReason('');
    setNotice(`Plan changed to ${planName(chosen)}.`);
    onDone();
  }

  return (
    <section aria-labelledby="plan-heading" className="space-y-4 rounded-xl border border-slate-200 bg-white p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 id="plan-heading" className="text-lg font-bold text-brand-navy">Plan</h2>
        <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-700">
          Current: {planName(shop.plan)}
        </span>
      </div>

      <form onSubmit={save} className="space-y-4" noValidate>
        {/* One radio group: the admin ticks exactly one plan. */}
        <fieldset className="space-y-2">
          <legend className="sr-only">Choose a plan</legend>
          {PLAN_CHOICES.map((plan) => (
            <label
              key={plan.key}
              className={`flex cursor-pointer items-center gap-3 rounded-lg border px-3 py-2.5 text-sm ${
                chosen === plan.key ? 'border-brand-orange bg-orange-50' : 'border-slate-200'
              }`}
            >
              <input
                type="radio"
                name="plan"
                value={plan.key}
                checked={chosen === plan.key}
                onChange={() => setChosen(plan.key)}
              />
              <span className="font-semibold text-brand-navy">{plan.name}</span>
              <span className="ml-auto text-xs text-slate-600">{plan.price} a month</span>
            </label>
          ))}
        </fieldset>

        <AdminField
          id="plan-reason"
          name="reason"
          label="Reason (required)"
          multiline
          maxLength={REASON_MAX}
          placeholder="Paid KES 499 by M-Pesa"
          value={reason}
          onChange={(e) => setReason(e.target.value)}
        />

        <FormError message={error} />
        {notice && <p role="status" className="text-sm font-semibold text-brand-navy">{notice}</p>}

        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-xs text-slate-600">Moves no money. Saved in the receipts below.</p>
          <AdminButton type="submit" loading={busy} loadingText="Saving...">
            Save plan
          </AdminButton>
        </div>
      </form>

      {/* Last change, from the receipts. Plain text only. */}
      {last && (
        <p className="border-t border-slate-200 pt-3 text-xs text-slate-600">
          Last change: {last.text}, by {last.by}, {formatNairobiDate(last.at)}
        </p>
      )}
    </section>
  );
}
```

THE PLAN BOX on a shop's page (head office only; the page sits behind the admin login). Props: shop = the shop file from GET /v1/admin/shops/:id (needs id, plan, status, receipts); onDone = reload the shop after a change. Real life: a shop paid KES 499 by M-Pesa; you open its page, pick Biashara, write why, press Save plan.

---

## WHEN SOMETHING GOES WRONG / WHEN A TEST FAILS

Symptom: Save plan says 'Choose a different one'. Cause: the same plan as today is ticked, which is correct.

  Symptom: 401 and you land on the login page. Cause: the admin session ended; sign in again.

  Symptom: 'This shop is already on that plan' after you clicked once. Cause: someone else changed it first; the page reloads to show the truth.

  Symptom: the box does not appear. Cause: the shop is deleted, or the page did not render ShopPlanBox.

---

## If you only read this part

- **Why This File Exists:**   Head office needs one place on the shop's page to move a shop between Duka, Biashara and Pro and to write down why. Until automatic payments exist, this box is how a paid plan becomes real.
- **What It Solves:**   Real life: a trader sends KES 499 by M-Pesa and WhatsApps you. You open her shop, tick Biashara, write "Paid KES 499 by M-Pesa 15 Dec", press Save plan, and her product limit rises at once.
- **How To Use:**   import ShopPlanBox from '../../../../../components/admin/ShopPlanBox';   <ShopPlanBox shop={shop} onDone={reload} />   shop must carry id, plan, status and receipts (GET /v1/admin/shops/:id gives all four).
