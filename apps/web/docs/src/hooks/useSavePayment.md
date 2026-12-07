**FILE: apps/web/src/hooks/useSavePayment.js (Week 31 Day 2, Setup checklist: payment form state and save)**

RELATED FILES
- [useSavePayment.js](../../../src/hooks/useSavePayment.js) : the code.
- [PaymentChoiceForm.md](../components/owner/PaymentChoiceForm.md) : the only caller.
- [setupView.md](../lib/setupView.md) : every rule it uses.
- useFormState (shared hook, no guide yet) : loading and error state.
- API: [setup.controller.md](../../../../api/docs/src/controllers/setup.controller.md) : `putPayment`.

## WHY THIS FILE EXISTS
The form has choices, boxes, quick checks, a save and a "Saved" note. The hook holds that state so the form only draws.

## WHY IMPORTANT / DANGER
A till number leaves the browser here. "Saved" must only show after the API said yes. The quick check is for speed; the API check is the real one.

## WHAT IT SOLVES
Owner picks Till, types 5123456, taps Save: checked, sent, "Saved", setup card refreshed.

## SYSTEM DESIGN
Layer: hook. `form -> [useSavePayment] -> PUT /v1/setup/payment -> router.refresh()`. Principles: functional core plus thin hook, defence in depth, one job.

## RULES
Quick check first; API box errors go to the right box; any edit clears the "Saved" note and old red messages.

## HOW TO USE
```js
const f = useSavePayment(setup.payment);
f.setChoice('manual'); f.setField('number', '5123456'); await f.submit(event);
```

## REUSE IN FUTURE PROJECTS
Salon app: how clients pay a deposit. Farm marketplace: how buyers pay a farmer. Swap the lib functions and the path.

## LINE BY LINE
`useFormState` gives `error`, `loading`, `startSubmit`, `failSubmit`, `resetSubmit`. `draft` starts from `paymentDraft(initialPayment)`. `change` merges values and clears `problems` and `saved`. `submit`: `preventDefault`; `paymentProblems(draft)`; if any, show them and stop; else `startSubmit`, `request(PUT, paymentBody(draft))`, `setSaved(true)`, `resetSubmit`, `router.refresh()`. In `catch`: `apiProblems(err.details)` fills the boxes and the banner says "Please fix the box marked in red." or the API message.

## WHEN SOMETHING GOES WRONG
Save does nothing: a red message is showing. A banner with the server's words: read it (500 means migration 044 is missing). "Saved" but step still open: refresh; see setup.service.md.

## IF YOU ONLY READ THIS PART
Check, send, then say Saved only on success.
