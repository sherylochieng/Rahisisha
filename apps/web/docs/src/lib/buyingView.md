# buyingView.js

**FILE: apps/web/src/lib/buyingView.js** 

This guide is generated from the file's own header and the comment above every piece of code, so the two always agree. If you change the code, change its comments and re-read this guide.

## RELATED FILES

- [src/lib/buyingView.js](../../../src/lib/buyingView.js) : the code itself.
- [apps/web/docs/src/lib/buyingView.md](buyingView.md) : its own guide
- [apps/web/src/lib/setupView.js](../../../src/lib/setupView.js) : the till / paybill / number rules (paymentProblems, toLocal, payPreview) that this file reuses instead of copying
- [apps/web/src/hooks/useSaveBuying.js](../../../src/hooks/useSaveBuying.js) : the hook that holds the draft and saves it, using the functions below
- [apps/web/src/components/owner/BuyingForm.js](../../../src/components/owner/BuyingForm.js) : the form that draws the switches, the pay box and the preview
- [apps/web/src/app/(authed)/setup/buying/page.js](../../../src/app/%28authed%29/setup/buying/page.js) : the page that loads the saved settings
- [apps/api/src/services/buyingParams.js](../../../../api/src/services/buyingParams.js) : the API rules this file mirrors (the API is the real gate; this file only gives kind early messages)
- [apps/api/src/controllers/buying.controller.js](../../../../api/src/controllers/buying.controller.js) : GET and PUT /v1/buying
- [apps/web/tests/buyingView.test.mjs](../../../tests/buyingView.test.mjs) : tests every function here (the buying, Mark as paid, Payments and Waiting rules all live in this one test file)

## WHY THIS FILE EXISTS

The owner chooses how customers buy from her shop: Order now, Ask on WhatsApp, Call shop, or any mix. Everything the form needs to DECIDE (what the draft looks like, what is wrong with it, what to send to the API, which buttons the shopper will see) is pure logic. It lives here, away from React, so it can be tested in milliseconds and reused.

## WHY IMPORTANT

A wrong rule here means an owner can press Save on a shop with no way to sell, or a customer is shown a button that goes nowhere.

## DANGER

If these checks drift from the API's (apps/api/src/services/buyingParams.js), the owner may see a green form and then a red error from the server, or the other way round. The API always wins, because it is the real gate; this file only saves the owner a round trip.

## WHAT IT SOLVES

Real life: Mama Mboga has no WhatsApp. She switches on only Call shop. This file says "fine, and the shopper will see one button". Zawadi switches on Order now but leaves the till box empty: "A till number is 5 to 7 digits" appears under the box before anything is sent.

## SYSTEM DESIGN PRINCIPLE

Functional core / imperative shell, DRY (the pay rules are reused from setupView.js, not copied), defence in depth (these quick checks, then the API, then database CHECKs), single source of truth (the three switch names live in SWITCHES only).

## SYSTEM DESIGN

Architecture: functional core (pure functions) with a thin React shell around it (the hook and the form). Layer: lib.
  Flow: Owner phone -> BuyingForm -> useSaveBuying -> [buyingView: draft, problems, body] -> PUT /v1/buying -> API rules -> Postgres.
  In: plain objects from the API. Out: plain objects and strings. Must never: call fetch, touch React, read cookies, throw for bad input.
  Dependants: useSaveBuying.js, BuyingForm.js, the tests. A changed shape of buyingDraft means changing the hook and the form.
  Scale and safety: runs in the browser on one small object; nothing here is expensive. Bad input is turned into messages, never an exception.
  Position: sits beside setupView.js (the setup checklist) and mirrors apps/api/src/services/buyingParams.js.

## RULES

1. Three switches: checkout, inquiry, call. At least one must be on.
  2. Order now on means a till, paybill or phone number is required (the same rules as the setup page).
  3. Ask on WhatsApp needs a WhatsApp number in the shop profile; Call shop needs a call number there.
  4. When Order now is off, no pay details are sent (the API clears them).
  5. The shopper preview shows only the buttons that are on, Order now first (orange), the others as outline buttons.

## WHY IT IS USED

The hook and the form call these functions on every keystroke and on Save. Without them the logic would be copied into the component.

## PRACTICAL EXAMPLE

const draft = buyingDraft({ checkout: true, inquiry: false, call: true, pay: { kind: 'till', number: '5123456' } });
  buyingProblems(draft, { hasWhatsapp: false, hasCallNumber: true }) -> {}
  buyingBody(draft) -> { checkout: true, inquiry: false, call: true, pay: { kind: 'till', number: '5123456' } }

## DECISIONS

Reuse paymentProblems and toLocal from setupView.js: one rule, applied everywhere.
  Ship a quick client check AND keep the API as the real gate, so a stale page can never save something the server refuses.

## WHERE USED

useSaveBuying.js, BuyingForm.js, apps/web/tests/buyingView.test.mjs.

## TRADEOFFS

Gain: instant, kind messages and a testable core. Cost: the rules exist twice (here and in the API). The API stays the real gate, and the tests on both sides name the same messages.

## HOW TO USE

import { buyingDraft, buyingProblems, buyingBody, buyingApiProblems, buttonsPreview } from '../lib/buyingView';
  const draft = buyingDraft(apiData);                       // initial state of the form
  const problems = buyingProblems(draft, apiData);          // { checkout?, inquiry?, call?, pay?, kind?, number?, account? }
  const body = buyingBody(draft);                           // what to PUT
  const buttons = buttonsPreview(draft);                    // what the shopper will see

## REUSE IN FUTURE PROJECTS

1. Salon booking app: switches "Book online / Message us / Call us"; rename the three keys in SWITCHES and drop the pay rules.
  2. Farm produce marketplace: "Order for delivery / Chat / Call the farm"; same switch list and the same at-least-one rule.
  Specific to Rahisisha: till / paybill / send and Kenyan numbers (all inside setupView.js). General: the switches-with-at-least-one-on pattern and the draft / problems / body / apiProblems four-function shape.
  Copy checklist: this file, setupView.js (or your own pay rules), the test file. First test to run: tests/buyingView.test.mjs.

## WHEN SOMETHING GOES WRONG

Symptom: Save shows "Turn on at least one way for customers to buy" but a switch looks on. Cause: the draft and the form disagree on a key name. Fix: use the names in SWITCHES.
  Symptom: the red message sits under the wrong box. Cause: buyingApiProblems did not map an API detail key. Fix: add the key to its list.
  Symptom: the preview shows a button the shopper does not get. Cause: the preview rule changed but the product page did not. Fix: both read the same rule (buttonsPreview).

## EXPLAINED PIECE BY PIECE

PIECE 1  constants and SWITCHES   the names and words used everywhere.
  PIECE 2  buyingDraft              API answer in, form state out.
  PIECE 3  buyingProblems           quick checks, one message per box.
  PIECE 4  buyingBody               form state in, API body out.
  PIECE 5  buyingApiProblems        API refusal in, messages under the right boxes out.
  PIECE 6  buttonsPreview           the shopper's buttons, from the draft.

## LINE BY LINE

Each block below is the real code. The plain-words explanation is the comment that sits above it in the file.

```js
import { paymentProblems, toLocal, PAY_KINDS } from './setupView.js';
```

Plain words: this block is explained by the comments written inside it (see the code above).

```js
export const BUYING_API_PATH = '/buying';
export const BUYING_PAGE_HREF = '/setup/buying';
```

PIECE 1: the address of the settings and the page.

```js
export const SWITCHES = [
  { key: 'checkout', title: 'Order now', hint: 'Shoppers order on your page and pay you.' },
  { key: 'inquiry', title: 'Ask on WhatsApp', hint: 'Opens a chat with the product link typed in.' },
  { key: 'call', title: 'Call shop', hint: 'Shows your call number before payment.' },
];
```

PIECE 1: the three switches, in the order the owner sees them. One list, used by the form and the preview. Real life: the three light switches in the shop's back room; each has a label and one line saying what it does.

```js
export function buyingDraft(data) {
  const d = data && typeof data === 'object' ? data : {};
  const pay = d.pay && typeof d.pay === 'object' ? d.pay : null;
  const kind = pay && PAY_KINDS.includes(pay.kind) ? pay.kind : 'till';
  return {
    checkout: d.checkout === undefined ? true : d.checkout === true,
    inquiry: d.inquiry === true,
    call: d.call === true,
    kind,
    number: pay ? (kind === 'send' ? toLocal(pay.number) : String(pay.number ?? '')) : '',
    account: pay ? String(pay.account ?? '') : '',
  };
}
```

PIECE 2: buyingDraft(data) -> the form's starting state. Real life: the clerk copies the saved settings onto a fresh form. A brand-new shop (no answer yet) starts with Order now on, like the API says.

```js
export function buyingProblems(draft, facts) {
  const out = {};
  const d = draft && typeof draft === 'object' ? draft : {};
  const f = facts && typeof facts === 'object' ? facts : {};

  // Rule 1: at least one way to buy.
  if (!d.checkout && !d.inquiry && !d.call) out.checkout = 'Turn on at least one way for customers to buy.';

  // Rule 3: the chat and call buttons need a number to open.
  if (d.inquiry && f.hasWhatsapp === false) out.inquiry = 'Add a WhatsApp number in your shop profile first.';
  if (d.call && f.hasCallNumber === false) out.call = 'Add a call number in your shop profile first.';

  // Rule 2: Order now needs somewhere to pay. The rules come from the setup page (reused, not copied).
  if (d.checkout) {
    const pay = paymentProblems({ choice: 'manual', kind: d.kind, number: d.number, account: d.account });
    if (pay.number) out.number = pay.number;
    if (pay.account) out.account = pay.account;
  }
  return out;
}
```

PIECE 3: buyingProblems(draft, facts) -> { boxName: message }. facts = { hasWhatsapp, hasCallNumber } from the API. Real life: the clerk reads the form and writes a note beside every box that is wrong. An empty object means "all good".

```js
export function buyingBody(draft) {
  const d = draft && typeof draft === 'object' ? draft : {};
  const body = { checkout: d.checkout === true, inquiry: d.inquiry === true, call: d.call === true };
  if (body.checkout) {
    body.pay = { kind: d.kind, number: String(d.number ?? '').trim() };
    if (d.kind === 'paybill') body.pay.account = String(d.account ?? '').trim();
  }
  return body;
}
```

PIECE 4: buyingBody(draft) -> what the page sends to PUT /v1/buying. Real life: the clerk copies only the filled boxes onto the envelope. With Order now off, no pay details go (rule 4).

```js
export function buyingApiProblems(details) {
  const out = {};
  if (!details || typeof details !== 'object') return out;
  const map = { checkout: 'checkout', inquiry: 'inquiry', call: 'call', pay: 'number', 'pay.kind': 'kind', 'pay.number': 'number', 'pay.account': 'account' };
  for (const [key, box] of Object.entries(map)) {
    if (typeof details[key] === 'string') out[box] = details[key];
  }
  return out;
}
```

PIECE 5: buyingApiProblems(details) -> { boxName: message }. Real life: the bank's reply says "pay.number is wrong"; we write that note beside the number box. API keys pay.kind / pay.number / pay.account map to kind / number / account.

```js
export function buttonsPreview(draft) {
  const d = draft && typeof draft === 'object' ? draft : {};
  const out = [];
  if (d.checkout) out.push({ id: 'checkout', label: 'Order now', style: 'primary' });
  if (d.inquiry) out.push({ id: 'inquiry', label: 'Ask on WhatsApp', style: 'outline' });
  if (d.call) out.push({ id: 'call', label: 'Call shop', style: 'outline' });
  return out;
}
```

PIECE 6: buttonsPreview(draft) -> the shopper's buttons, in order. Order now is the one orange button; the others are outline buttons. Real life: the sign in the shop window shows only the doors that are open.

## WHEN SOMETHING GOES WRONG / WHEN A TEST FAILS

Symptom: Save shows "Turn on at least one way for customers to buy" but a switch looks on. Cause: the draft and the form disagree on a key name. Fix: use the names in SWITCHES.
  Symptom: the red message sits under the wrong box. Cause: buyingApiProblems did not map an API detail key. Fix: add the key to its list.
  Symptom: the preview shows a button the shopper does not get. Cause: the preview rule changed but the product page did not. Fix: both read the same rule (buttonsPreview).

## If you only read this part

- **Why This File Exists:**   The owner chooses how customers buy from her shop: Order now, Ask on WhatsApp, Call shop, or any mix. Everything the form needs to DECIDE (what the draft looks like, what is wrong with it, what to send to the API, which buttons the shopper will see) is pure logic. It lives here, away from React, so it can be tested in milliseconds and reused.
- **What It Solves:**   Real life: Mama Mboga has no WhatsApp. She switches on only Call shop. This file says "fine, and the shopper will see one button". Zawadi switches on Order now but leaves the till box empty: "A till number is 5 to 7 digits" appears under the box before anything is sent.
- **How To Use:**   import { buyingDraft, buyingProblems, buyingBody, buyingApiProblems, buttonsPreview } from '../lib/buyingView';   const draft = buyingDraft(apiData);                       // initial state of the form   const problems = buyingProblems(draft, apiData);          // { checkout?, inquiry?, call?, pay?, kind?, number?, account? }   const body = buyingBody(draft);                           // what to PUT   const buttons = buttonsPreview(draft);                    // what the shopper will see

## Week 31 Day 3 additions (shopper side of How customers buy)

`buyingProblems(draft, facts)` and `buyingBody(draft, facts)` now read `facts.hasMpesaKeys`: a shop with automatic M-Pesa may leave the till empty (a typed till is still checked). Test 7b in tests/buyingView.test.mjs.
