'use client';

/**
 * FILE: apps/web/src/hooks/useSavePayment.js   (Week 31 Day 2, Setup checklist: the state and saving of the payment choice form)
 *
 * RELATED FILES:
 *  - apps/web/docs/src/hooks/useSavePayment.md : the guide for this file.
 *  - apps/web/src/components/owner/PaymentChoiceForm.js : the only caller.
 *  - apps/web/src/lib/setupView.js : paymentDraft, paymentProblems, paymentBody, apiProblems (all the rules live there).
 *  - apps/web/src/hooks/useFormState.js : loading and error state.
 *  - apps/web/src/lib/apiClient.js : request().
 *  - apps/api/src/controllers/setup.controller.js : putPayment, the other end.
 *
 * WHY THIS FILE EXISTS: the form has choices, three boxes, quick checks, a save and a "saved" message. Keeping that state in a hook leaves the form as
 *      drawing only, and the decisions stay in setupView.js where they are tested.
 * WHY IMPORTANT: this is where a till number leaves the browser. A bug here saves the wrong thing or saves nothing while looking saved.
 * DANGER: never mark "saved" before the API answers OK. The API check is the real one; the quick check is only for speed.
 * WHAT IT SOLVES: owner picks Till, types 5123456, taps Save -> checked, sent, "Saved" shown, setup card re-reads.
 * SYSTEM DESIGN: layer = hook. Flow: form -> [useSavePayment] -> PUT /v1/setup/payment -> router.refresh().
 * SYSTEM DESIGN PRINCIPLE: functional core + thin hook (rules in setupView.js), defence in depth (quick check, API check, database check), one job per hook.
 * RULES: 1) quick-check first, send only if clean. 2) API boxes errors go to the right box. 3) any edit clears the "Saved" message.
 * HOW TO USE: const f = useSavePayment(initialPayment);  f.draft, f.setChoice('manual'), f.setField('number', '5123456'), f.submit(event)
 * REUSE IN FUTURE PROJECTS: 1) Salon app: how clients pay a deposit. 2) Farm marketplace: how buyers pay a farmer. Swap the lib functions and the path.
 * WHEN SOMETHING GOES WRONG: "Saved" never appears -> read f.error (the API message). A box stays red -> the API named it in details.
 */

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { request } from '../lib/apiClient';
import { useFormState } from './useFormState';
import { SETUP_PAYMENT_API_PATH, paymentDraft, paymentProblems, paymentBody, apiProblems } from '../lib/setupView';

export function useSavePayment(initialPayment) {
  const router = useRouter();
  const { error, loading, startSubmit, failSubmit, resetSubmit } = useFormState();
  // WHAT THIS IS: the form's values, started from what the shop saved before.
  const [draft, setDraft] = useState(() => paymentDraft(initialPayment));
  // WHAT THIS IS: red messages under boxes, keyed by box name (number, account).
  const [problems, setProblems] = useState({});
  const [saved, setSaved] = useState(false);

  // Any change clears old red messages and the "Saved" note (it is no longer true).
  function change(next) {
    setDraft((d) => ({ ...d, ...next }));
    setProblems({});
    setSaved(false);
  }

  // Real life: tapping "My till, paybill or number" shows the boxes.
  const setChoice = (choice) => change({ choice });
  // Real life: typing in the number box.
  const setField = (name, value) => change({ [name]: value });

  async function submit(event) {
    event?.preventDefault?.();
    const quick = paymentProblems(draft);
    if (Object.keys(quick).length > 0) { setProblems(quick); return; }
    startSubmit();
    try {
      await request(SETUP_PAYMENT_API_PATH, { method: 'PUT', body: JSON.stringify(paymentBody(draft)) });
      setSaved(true);
      resetSubmit();
      router.refresh();
    } catch (err) {
      const boxes = apiProblems(err.details);
      setProblems(boxes);
      failSubmit(Object.keys(boxes).length > 0 ? 'Please fix the box marked in red.' : err.message);
    }
  }

  return { draft, problems, saved, error, loading, setChoice, setField, submit };
}
