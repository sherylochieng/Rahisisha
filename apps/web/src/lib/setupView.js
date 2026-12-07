/**
 * FILE: apps/web/src/lib/setupView.js   (Week 31 Day 2, Setup checklist: the words and rules of the web side)
 *
 * RELATED FILES:
 *  - apps/web/docs/src/lib/setupView.md : the guide for this file.
 *  - apps/web/tests/setupView.test.mjs : tests every function here (and checks the word lists against the API).
 *  - apps/api/src/services/setup.service.js, setupParams.js : the API this reads and the checks it mirrors.
 *  - apps/web/src/components/owner/SetupCard.js, SetupLine.js, PaymentChoiceForm.js : the pieces that draw what this decides.
 *  - apps/web/src/hooks/useSavePayment.js : sends the body this builds.
 *  - apps/web/src/app/(authed)/dashboard/page.js, (authed)/layout.js, setup/page.js, setup/payment/page.js : the callers.
 *
 * UPDATE (after feedback): no page but /setup shows the big card. Every other page, Overview included, shows the thin setupLineView line, which opens
 *      /setup ("Set up my shop"), where the full card and every step live.
 * WHY THIS FILE EXISTS: the API says WHICH steps are done; this file decides the WORDS, the links, the progress bar and the customer wording.
 *      Pure functions, no React, so every rule is tested with plain node.
 * WHY IMPORTANT: the card is the first thing a new owner sees. A wrong "next step" or a wrong preview sends them to the wrong page, or promises a
 *      customer wording that is not true.
 * DANGER: PAY_METHODS and PAY_KINDS must equal the API's lists, and the number rules must equal setupParams.js (a test checks the lists). A looser rule
 *      here only shows an error late (the API refuses it); a stricter rule would block a valid till. Never put money or secrets in here.
 * WHAT IT SOLVES: setup {doneCount 2, total 4} -> "2 of 4 done", a 50% bar, the next step highlighted; payment choice till 5123456 -> a "Pay to" preview.
 * SYSTEM DESIGN: layer = lib (functional core). Flow: API /v1/setup -> page (server) -> [setupView] -> SetupCard / SetupLine; form -> [paymentBody] -> API.
 * SYSTEM DESIGN PRINCIPLE: single source of truth (the API decides done/not done; this file never ticks a step), functional core, defence in depth
 *      (client check for quick feedback, API check and database check for safety), DRY (card and line share one next-step rule).
 * RULES: 1) unknown steps from the API are ignored. 2) a missing or complete setup gives null (nothing drawn). 3) numbers are checked like the API.
 *      4) the preview is only wording; it never saves.
 * HOW TO USE: const card = setupCardView(await serverGet(SETUP_API_PATH));  if (card) <SetupCard card={card} />
 * REUSE IN FUTURE PROJECTS: 1) Salon app: STEPS become "add a service, set hours, choose deposits, share booking link". 2) Farm marketplace: "add produce,
 *      pick a pickup point". Checklist: copy this file and its test; change STEPS and the preview words.
 * WHEN SOMETHING GOES WRONG: card shows for a finished shop -> the API's complete flag is false (a step lost its data, for example a product was hidden).
 *      "2 of 3" instead of 4 -> the API sent an unknown step key (it is ignored here).
 */

// -----------------------------------------------------------------------------
// WHAT THIS IS: the API paths. The (authed) pages call them through serverGet / request (API_URL already ends in /v1).
// -----------------------------------------------------------------------------
export const SETUP_API_PATH = '/setup';
// The page that holds the whole setup (the button and the thin line both open it).
export const SETUP_PAGE_HREF = '/setup';
export const SETUP_PAYMENT_API_PATH = '/setup/payment';
export const SETUP_SHARED_API_PATH = '/setup/shared';

// WHAT THIS IS: the allowed words, equal to the API (tests/setupView.test.mjs reads the API file and compares).
export const PAY_METHODS = ['whatsapp', 'manual'];
export const PAY_KINDS = ['till', 'paybill', 'send'];

// -----------------------------------------------------------------------------
// STEPS: the four steps in the agreed order (easy wins first), with their words and where each one is done.
// Real life: "Choose how customers pay you" opens /setup/payment; "Share your shop link" opens the link card on /setup.
// -----------------------------------------------------------------------------
export const STEPS = {
  profile: { title: 'Add how customers reach you', hint: 'A WhatsApp or call number', href: '/shop-profile', cta: 'Add contact' },
  product: { title: 'Add your first product', hint: 'Active, with a photo and stock', href: '/products/new', cta: 'Add product' },
  payment: { title: 'Choose how customers pay you', hint: 'WhatsApp, your till, or a number', href: '/setup/payment', cta: 'Choose' },
  share: { title: 'Share your shop link', hint: 'Send it to your first customers', href: '/setup#share', cta: 'Share' },
};

// -----------------------------------------------------------------------------
// knownSteps: keep only the steps this file knows, in the API's order, each joined with its words.
// Why: a newer API with a fifth step must not crash an older page. Real life: an unknown "logo" step is simply not drawn.
// -----------------------------------------------------------------------------
function knownSteps(setup) {
  if (!setup || !Array.isArray(setup.steps)) return [];
  return setup.steps
    .filter((s) => s && STEPS[s.key])
    .map((s) => ({ key: s.key, done: s.done === true, ...STEPS[s.key] }));
}

// -----------------------------------------------------------------------------
// setupCardView: everything the Overview card needs, or null when there is nothing to show.
// Real life: 2 of 4 done -> { doneText: '2 of 4 done', percent: 50, steps: [...] } with the first undone step flagged isNext.
// -----------------------------------------------------------------------------
export function setupCardView(setup) {
  const view = setupStepsView(setup);
  return view && !view.complete ? view : null;
}

// -----------------------------------------------------------------------------
// setupStepsView: the same view, but ALSO when everything is done (complete: true). The "Set up my shop" page uses it, so an owner whose shop is
// ready can still open the four steps and change any of them. null only when there is no usable data.
// Real life: all four done -> { title: 'Your shop is ready', doneText: '4 of 4 done', complete: true } and every step offers a Change link.
// -----------------------------------------------------------------------------
export function setupStepsView(setup) {
  const steps = knownSteps(setup);
  if (steps.length === 0) return null;
  const done = steps.filter((s) => s.done).length;
  const complete = done === steps.length;
  const next = steps.find((s) => !s.done);
  return {
    title: complete ? 'Your shop is ready' : 'Get your shop ready',
    doneText: `${done} of ${steps.length} done`,
    percent: Math.round((done / steps.length) * 100),
    complete,
    steps: steps.map((s) => ({ ...s, isNext: next ? s.key === next.key : false })),
  };
}

// -----------------------------------------------------------------------------
// setupLineView: the thin line on every other page, or null. It points at the NEXT step, so one tap continues the setup.
// -----------------------------------------------------------------------------
export function setupLineView(setup) {
  const card = setupCardView(setup);
  if (!card) return null;
  // (Week 31 Day 2, changed after your feedback) the line opens the "Set up my shop" page, where everything lives; it no longer jumps to one step.
  return { text: `Finish setting up your shop (${card.doneText.replace(' done', '')})`, linkText: 'Set up my shop', href: SETUP_PAGE_HREF };
}

// -----------------------------------------------------------------------------
// -----------------------------------------------------------------------------
// setupNavView: the small "Set up my shop  2 of 4" button for the sidebar and the phone menu. It stays when the shop is ready (then it says "Ready"),
// so an owner can still change their setup. null only when the setup could not be read.
// Real life: the same count as the thin line, always one tap from the setup page.
// -----------------------------------------------------------------------------
export function setupNavView(setup) {
  const view = setupStepsView(setup);
  if (!view) return null;
  // (changed after feedback) the button stays when the shop is ready, so owners can still change their setup. It then says "Ready".
  return { text: 'Set up my shop', count: view.complete ? 'Ready' : view.doneText.replace(' done', ''), href: SETUP_PAGE_HREF, complete: view.complete };
}

// -----------------------------------------------------------------------------
// hideSetupLine: the line is not drawn on the Set up my shop pages themselves (they hold the full card). Overview shows it like every other page.
// -----------------------------------------------------------------------------
export function hideSetupLine(pathname) {
  const p = typeof pathname === 'string' ? pathname : '';
  return p === '/setup' || p.startsWith('/setup/');
}

// -----------------------------------------------------------------------------
// The three choices on the payment page. "auto" is shown as coming soon and can never be chosen (it needs a Safaricom-verified till).
// -----------------------------------------------------------------------------
export const PAY_CHOICES = [
  { id: 'whatsapp', title: 'Pay on WhatsApp', hint: 'Customers message you to agree how to pay. Easiest to start.', disabled: false },
  { id: 'manual', title: 'My till, paybill or number', hint: 'Customers see where to pay, then send you their M-Pesa message on WhatsApp.', disabled: false },
  { id: 'auto', title: 'Automatic M-Pesa', hint: 'Coming soon. Needs a verified till or paybill.', disabled: true },
];

export const KIND_CHOICES = [
  { id: 'till', title: 'Till number', label: 'Till number', placeholder: '5123456' },
  { id: 'paybill', title: 'Paybill', label: 'Paybill number', placeholder: '123456' },
  { id: 'send', title: 'Phone number (send money)', label: 'M-Pesa phone number', placeholder: '0712 345 678' },
];

export const AUTO_NOTE = 'For a smoother experience, set up automatic M-Pesa when you are ready.';

// -----------------------------------------------------------------------------
// paymentDraft: turn what the API saved into the form's starting values. Nothing saved -> WhatsApp, the easy default.
// Real life: the owner who chose "till 5123456" last week opens the page and sees it filled in.
// -----------------------------------------------------------------------------
export function paymentDraft(payment) {
  const p = payment && typeof payment === 'object' ? payment : {};
  if (p.method === 'manual' && PAY_KINDS.includes(p.kind)) {
    return { choice: 'manual', kind: p.kind, number: p.kind === 'send' ? toLocal(p.number) : String(p.number ?? ''), account: String(p.account ?? '') };
  }
  return { choice: 'whatsapp', kind: 'till', number: '', account: '' };
}

// toLocal: 254712345678 -> "0712 345 678" (what an owner types and recognises). Anything else comes back as given.
export function toLocal(number) {
  const digits = String(number ?? '').replace(/\s+/g, '');
  const m = digits.match(/^(?:\+?254|0)([17]\d{8})$/);
  if (!m) return digits;
  const n = '0' + m[1];
  return `${n.slice(0, 4)} ${n.slice(4, 7)} ${n.slice(7)}`;
}

// -----------------------------------------------------------------------------
// paymentProblems: quick checks BEFORE sending, the same rules as the API, so a typo is told at once.
// Returns { number?, account? } (empty = fine). The API still checks again.
// -----------------------------------------------------------------------------
export function paymentProblems(draft) {
  const out = {};
  if (!draft || draft.choice !== 'manual') return out;
  const number = String(draft.number ?? '').replace(/\s+/g, '');
  if (draft.kind === 'send') {
    if (!/^(?:\+?254|0)[17]\d{8}$/.test(number)) out.number = 'Enter a Kenyan mobile number like 0712 345 678.';
  } else if (!/^\d{5,7}$/.test(number)) {
    out.number = draft.kind === 'till' ? 'A till number is 5 to 7 digits.' : 'A paybill number is 5 to 7 digits.';
  }
  if (draft.kind === 'paybill') {
    const account = String(draft.account ?? '').trim();
    if (account.length < 1 || account.length > 30) out.account = 'Add the account name customers should type (up to 30 characters).';
  }
  return out;
}

// -----------------------------------------------------------------------------
// paymentBody: the JSON the API wants. Only the fields the choice needs (the API refuses unknown fields).
// -----------------------------------------------------------------------------
export function paymentBody(draft) {
  if (!draft || draft.choice !== 'manual') return { method: 'whatsapp' };
  const body = { method: 'manual', kind: draft.kind, number: String(draft.number ?? '').trim() };
  if (draft.kind === 'paybill') body.account = String(draft.account ?? '').trim();
  return body;
}

// -----------------------------------------------------------------------------
// apiProblems: the API names the box in err.details ({ number: '...' }). Keep only boxes the form has.
// -----------------------------------------------------------------------------
export function apiProblems(details) {
  const out = {};
  if (details && typeof details === 'object') {
    for (const key of ['method', 'kind', 'number', 'account']) if (typeof details[key] === 'string') out[key] = details[key];
  }
  return out;
}

// -----------------------------------------------------------------------------
// payPreview: what the customer will see at checkout, so the owner can check it before saving. Wording only.
// Real life: till 5123456 for Zawadi Fashions -> a "Pay to" card: Till number 5123456, Zawadi Fashions, KES 1,500, order #A1B2C3.
// The numbers in the example rows are marked example so nobody thinks they are real.
// -----------------------------------------------------------------------------
export function payPreview(draft, shopName) {
  const shop = String(shopName ?? '').trim() || 'Your shop';
  if (!draft || draft.choice !== 'manual') {
    return { kind: 'whatsapp', title: 'Pay on WhatsApp', rows: [], note: `Customers will message ${shop} on WhatsApp to agree how to pay.` };
  }
  const number = String(draft.number ?? '').trim();
  const shown = number === '' ? '(your number)' : draft.kind === 'send' ? toLocal(number) : number;
  const where =
    draft.kind === 'till' ? { label: 'Till number', value: shown }
    : draft.kind === 'paybill' ? { label: 'Paybill', value: shown }
    : { label: 'Send money to', value: shown };
  const rows = [where];
  if (draft.kind === 'paybill') rows.push({ label: 'Account', value: String(draft.account ?? '').trim() || '(account name)' });
  rows.push({ label: 'Name', value: shop });
  rows.push({ label: 'Amount', value: 'KES 1,500 (example)' });
  rows.push({ label: 'Order', value: '#A1B2C3 (example)' });
  return { kind: 'manual', title: 'Pay to', rows, note: 'Then your customer sends you their M-Pesa message on WhatsApp.' };
}
