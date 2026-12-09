# useSaveBuying.js

**FILE: apps/web/src/hooks/useSaveBuying.js** 

This guide is generated from the file's own header and the comment above every piece of code, so the two always agree. If you change the code, change its comments and re-read this guide.

## RELATED FILES

- [src/hooks/useSaveBuying.js](../../../src/hooks/useSaveBuying.js) : the code itself.
- [apps/web/docs/src/hooks/useSaveBuying.md](useSaveBuying.md) : the guide for this file.
- [apps/web/src/components/owner/BuyingForm.js](../../../src/components/owner/BuyingForm.js) : the only caller; it only draws.
- [apps/web/src/lib/buyingView.js](../../../src/lib/buyingView.js) : buyingDraft, buyingProblems, buyingBody, buyingApiProblems, BUYING_API_PATH (every rule lives there).
- [apps/web/src/hooks/useFormState.js](../../../src/hooks/useFormState.js) : loading and error state.
- [apps/web/src/lib/apiClient.js](../../../src/lib/apiClient.js) : request().
- [apps/api/src/controllers/buying.controller.js](../../../../api/src/controllers/buying.controller.js) : PUT /v1/buying, the other end.
- [apps/web/tests/buyingView.test.mjs](../../../tests/buyingView.test.mjs) : tests the rules this hook calls.

## WHY THIS FILE EXISTS

the form has three switches, a pay box, quick checks, a save and a "Saved" note. Keeping that state here leaves the form as pure drawing.

## WHY IMPORTANT

this is where the owner's choice leaves the browser. A bug saves the wrong switches, or shows "Saved" when nothing was saved.

## DANGER

never set "saved" before the API answers OK. The quick check is only for speed; the API is the real gate.

## WHAT IT SOLVES

Mama Mboga flips on Call shop, flips off Order now, taps Save -> checked, sent, "Saved" shown, page re-reads.

## SYSTEM DESIGN PRINCIPLE

functional core + thin hook, one job per hook, defence in depth (quick check, API check, database CHECK).

## SYSTEM DESIGN

layer = hook. Flow: form -> [useSaveBuying] -> PUT /v1/buying -> router.refresh(). Scale: one small object per owner; no polling.

## RULES

1) quick-check first, send only if clean. 2) API box errors go to the right box. 3) any edit clears "Saved" and old red messages.

## HOW TO USE

const f = useSaveBuying(buying); f.draft, f.problems, f.toggle('call'), f.setField('number','5123456'), f.submit(event), f.preview

## REUSE IN FUTURE PROJECTS

1) Salon app: "Book online / Message / Call". 2) Farm marketplace: "Order / Chat / Call the farm". Swap the lib file and the path.

## WHEN SOMETHING GOES WRONG

"Saved" never appears -> read f.error (the API message). A box stays red -> the API named it in details.

## LINE BY LINE

Each block below is the real code. The plain-words explanation is the comment that sits above it in the file.

```js
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { request } from '../lib/apiClient';
import { useFormState } from './useFormState';
import { BUYING_API_PATH, buyingDraft, buyingProblems, buyingBody, buyingApiProblems, buttonsPreview } from '../lib/buyingView';
```

Plain words: this block is explained by the comments written inside it (see the code above).

```js
export function useSaveBuying(buying) {
  const router = useRouter();
  const { error, loading, startSubmit, failSubmit, resetSubmit } = useFormState();
  // WHAT THIS IS: the form's values, started from what the shop saved before.
  const [draft, setDraft] = useState(() => buyingDraft(buying));
  // WHAT THIS IS: red messages under boxes, keyed by box name.
  const [problems, setProblems] = useState({});
  const [saved, setSaved] = useState(false);

  // Any change clears old red messages and the "Saved" note (it is no longer true).
  function change(next) {
    setDraft((d) => ({ ...d, ...next }));
    setProblems({});
    setSaved(false);
  }

  // Real life: tapping the Call shop switch.
  const toggle = (key) => change({ [key]: !draft[key] });
  // Real life: typing in the till box.
  const setField = (name, value) => change({ [name]: value });

  async function submit(event) {
    event?.preventDefault?.();
    const quick = buyingProblems(draft, buying);
    if (Object.keys(quick).length > 0) { setProblems(quick); return; }
    startSubmit();
    try {
      await request(BUYING_API_PATH, { method: 'PUT', body: JSON.stringify(buyingBody(draft)) });
      setSaved(true);
      resetSubmit();
      router.refresh();
    } catch (err) {
      const boxes = buyingApiProblems(err.details);
      setProblems(boxes);
      failSubmit(Object.keys(boxes).length > 0 ? 'Please fix the box marked in red.' : err.message);
    }
  }

  return { draft, problems, saved, error, loading, toggle, setField, submit, preview: buttonsPreview(draft) };
}
```

buying = the saved answer from GET /v1/buying (switches, pay, hasWhatsapp, hasCallNumber).

## WHEN SOMETHING GOES WRONG / WHEN A TEST FAILS

"Saved" never appears -> read f.error (the API message). A box stays red -> the API named it in details.

## If you only read this part

- **Why This File Exists:** the form has three switches, a pay box, quick checks, a save and a "Saved" note. Keeping that state here leaves the form as pure drawing.
- **What It Solves:** Mama Mboga flips on Call shop, flips off Order now, taps Save -> checked, sent, "Saved" shown, page re-reads.
- **How To Use:** const f = useSaveBuying(buying); f.draft, f.problems, f.toggle('call'), f.setField('number','5123456'), f.submit(event), f.preview

## Week 31 Day 3 additions (shopper side of How customers buy)

`buyingBody(draft, buying)` now receives the saved answer so it can skip empty pay details for shops with automatic M-Pesa.
