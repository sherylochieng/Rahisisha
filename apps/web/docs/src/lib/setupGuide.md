# setupGuide.js

**FILE: apps/web/src/lib/setupGuide.js** 

This guide is generated from the file's own header and the comment above every piece of code, so the two always agree. If you change the code, change its comments and re-read this guide.

## RELATED FILES

- [src/lib/setupGuide.js](../../../src/lib/setupGuide.js) : the code itself.
- [apps/web/docs/src/lib/setupGuide.md](setupGuide.md) : the guide for this file.
- [apps/web/tests/setupGuide.test.mjs](../../../tests/setupGuide.test.mjs) : tests every function here.
- [apps/web/src/lib/setupView.js](../../../src/lib/setupView.js) : STEPS and setupStepsView (which steps exist and which are done). This file READS them and never ticks a step itself.
- [apps/web/src/lib/shopContacts.js](../../../src/lib/shopContacts.js) : whatsappHref (builds the wa.me link).
- [apps/web/src/components/owner/SetupTracker.js](../../../src/components/owner/SetupTracker.js) : SetupTrackerLoader.js : draw what trackerView decides.
- [apps/web/src/components/owner/NextStepBanner.js](../../../src/components/owner/NextStepBanner.js) : draws what nextStepView decides.
- [apps/web/src/components/owner/AutoMpesaPanel.js](../../../src/components/owner/AutoMpesaPanel.js) : draws AUTO_MPESA and the support link.
- [apps/web/src/components/owner/BuyingForm.js](../../../src/components/owner/BuyingForm.js) : apps/web/src/app/(authed)/setup/buying/page.js : the callers.

## WHY THIS FILE EXISTS

an owner who finishes one setup step should see (1) where they are in the four steps and (2) what to do next, without
     hunting through the menu. It also holds the plain-words help for Automatic M-Pesa and the one place the support WhatsApp number lives.
     Pure functions, no React, so every rule is tested with plain node.

## WHY IMPORTANT

a wrong "next" sends a new owner to the wrong page; a wrong support number sends their questions (and nearly their M-Pesa keys)
     to a stranger.

## DANGER

1) SUPPORT_WHATSAPP is shown to every owner: a typo here misdirects every help request. 2) The tick comes ONLY from the API's done flags
     (setupStepsView); never mark a step done here, or the tracker would tick for a step the API still sees as open. 3) The help text must never
     ask an owner to send keys, passkeys or passwords by chat.

## WHAT IT SOLVES

setup {profile done, product done, payment open, share open}, current page "payment" -> tracker [done, done, current, todo];
     after saving, the banner says "Next: Share your shop link" with a button to /setup#share.

## SYSTEM DESIGN PRINCIPLE

single source of truth (done flags from the API), functional core and imperative shell, DRY (reuses STEPS and
     setupStepsView instead of a second list of steps), least privilege (the help text asks for no secrets).

## SYSTEM DESIGN

layer = lib (functional core). Flow: API /v1/setup -> page or SetupTrackerLoader (server) -> [trackerView / nextStepView] -> SetupTracker / NextStepBanner.

## RULES

1) unknown or missing setup answer gives null (draw nothing). 2) a finished shop gives no tracker. 3) the banner never points back to the
     step just saved. 4) the support number is a Kenyan 254 number, checked by whatsappHref (a bad number gives an empty link, so no button).

## DECISIONS

the support number is one constant (not an env variable yet) so you change it in one line; email and other channels are added to
     SUPPORT later without touching the components.

## TRADEOFFS

a constant means a redeploy to change the number; gain: nothing to configure, easy to test. Move it to an env variable when support has more than one number.

## HOW TO USE

const tracker = trackerView(setup, { current: 'payment' });   // <SetupTracker tracker={tracker} />
     const next = nextStepView(setup, { saved: 'payment' });        // <NextStepBanner next={next} savedText="How customers buy saved" show={saved} />
     const href = supportHref('automatic M-Pesa', shopName);        // <a href={href}>Contact Rahisisha for help</a>

## REUSE IN FUTURE PROJECTS

1) Salon booking app: change SHORT_LABELS to "Services, Hours, Deposits, Share" and the support number; the tracker and banner work as they are.
     2) School fee tracker: same, with "Add classes, Add fee items, Link M-Pesa, Invite parents". Checklist: copy this file, its test, the three components; change SHORT_LABELS and SUPPORT.
     Specific to Rahisisha: the Daraja wording and the Kenyan number. General: tracker and next-step rules.

## WHEN SOMETHING GOES WRONG

tracker never shows -> setup answer missing or shop complete (by design). A step does not tick after saving -> the API still says
     not done (look at GET /v1/setup). Banner points at the page you are on -> the current key was not passed to nextStepView.

## LINE BY LINE

Each block below is the real code. The plain-words explanation is the comment that sits above it in the file.

```js
import { setupStepsView, SETUP_PAGE_HREF } from './setupView.js';
import { whatsappHref } from './shopContacts.js';
```

Plain words: this block is explained by the comments written inside it (see the code above).

```js
export const SUPPORT = Object.freeze({ whatsapp: '254729940486' });
```

SUPPORT: where owners reach a human at Rahisisha. WhatsApp only for now; email and others are added here later. Real life: the owner taps "Contact Rahisisha for help" and WhatsApp opens a chat to this number with the message already typed.

```js
export function supportHref(topic, shopName) {
  const what = String(topic || '').trim() || 'my shop';
  const shop = String(shopName || '').trim();
  const message = `Hello Rahisisha, I need help with ${what}${shop ? ` for my shop (${shop})` : ''}.`;
  return whatsappHref(SUPPORT.whatsapp, message);
}
```

supportHref(topic, shopName) -> a wa.me link with a short message already typed, or '' if the support number is bad. Real life: supportHref('automatic M-Pesa', "Amina's Boutique") opens WhatsApp with   "Hello Rahisisha, I need help with automatic M-Pesa for my shop (Amina's Boutique)." The message names the shop so support knows who is asking. It never contains a secret.

```js
export const AUTO_MPESA = Object.freeze({
  title: 'Automatic M-Pesa',
  badge: 'Premium',
  intro: 'Customers get a payment prompt on their phone and orders are marked paid for you. To set it up you will need:',
  needs: Object.freeze([
    'A registered business with a Safaricom till or paybill',
    'A Daraja app on the Safaricom developer portal: its consumer key and consumer secret',
    'Your shortcode and your passkey',
  ]),
  safety: 'Never send your keys or passkey in a chat. We will set this up with you safely.',
  contactLabel: 'Contact Rahisisha for help',
  backLabel: 'Use a till for now',
  openLabel: 'Automatic M-Pesa (premium)',
});
```

AUTO_MPESA: the words of the information-only panel. Nothing here is saved or sent anywhere. Real life: the owner taps "Automatic M-Pesa" and reads what to prepare before talking to us. The safety line is the important one: owners must never paste keys into a chat.

```js
const SHORT_LABELS = Object.freeze({ profile: 'Contact', product: 'Product', payment: 'How customers buy', share: 'Share link' });
```

SHORT_LABELS: one or two words per step, small enough for a phone-wide strip. Real life: the long title "Choose how customers pay you" would wrap and break the strip.

```js
export function trackerView(setup, { current } = {}) {
  const view = setupStepsView(setup);
  if (!view || view.complete) return null;
  const open = view.steps.find((s) => !s.done);
  const here = current && view.steps.some((s) => s.key === current && !s.done) ? current : open?.key;
  return {
    doneText: view.doneText,
    steps: view.steps.map((s) => ({
      key: s.key,
      label: SHORT_LABELS[s.key] ?? s.title,
      href: s.href,
      state: s.done ? 'done' : s.key === here ? 'current' : 'todo',
    })),
  };
}
```

trackerView(setup, { current }) -> { doneText, steps: [{ key, label, href, state }] } or null. state is 'done' (the API says it is done), 'current' (the page the owner is on, not done yet) or 'todo'. With no current key, the first open step is the current one (used on pages that belong to no step). Real life: profile and product done, owner on How customers buy -> done, done, current, todo. Returns null when the answer is unreadable or the shop is complete: a finished shop needs no tracker.

```js
export function nextStepView(setup, { saved } = {}) {
  const view = setupStepsView(setup);
  if (!view) return null;
  if (view.complete) {
    return { kind: 'ready', title: 'Your shop is ready', hint: 'Customers can find you and buy.', href: '/dashboard', cta: 'Go to overview' };
  }
  const next = view.steps.find((s) => !s.done && s.key !== saved);
  if (!next) return null;
  return { kind: 'next', title: `Next: ${next.title}`, hint: next.hint, href: next.href, cta: next.cta };
}
```

nextStepView(setup, { saved }) -> { kind, title, hint, href, cta } or null. What to offer right after a step is saved. kind 'next'  -> the first open step that is NOT the one just saved ("Next: Share your shop link"). kind 'ready' -> every step is done: point to the Overview. null         -> nothing to offer (unreadable answer, or the only open step is the one just saved). Real life: saved How customers buy, share link still open -> "Next: Share your shop link" with a Share button.

```js
export const ALL_STEPS_HREF = SETUP_PAGE_HREF;
```

ALL_STEPS_HREF: the "see every step" link used beside the tracker.

## WHEN SOMETHING GOES WRONG / WHEN A TEST FAILS

tracker never shows -> setup answer missing or shop complete (by design). A step does not tick after saving -> the API still says
     not done (look at GET /v1/setup). Banner points at the page you are on -> the current key was not passed to nextStepView.

## If you only read this part

- **Why This File Exists:** an owner who finishes one setup step should see (1) where they are in the four steps and (2) what to do next, without      hunting through the menu. It also holds the plain-words help for Automatic M-Pesa and the one place the support WhatsApp number lives.      Pure functions, no React, so every rule is tested with plain node.
- **What It Solves:** setup {profile done, product done, payment open, share open}, current page "payment" -> tracker [done, done, current, todo];      after saving, the banner says "Next: Share your shop link" with a button to /setup#share.
- **How To Use:**      const tracker = trackerView(setup, { current: 'payment' });   // <SetupTracker tracker={tracker} />      const next = nextStepView(setup, { saved: 'payment' });        // <NextStepBanner next={next} savedText="How customers buy saved" show={saved} />      const href = supportHref('automatic M-Pesa', shopName);        // <a href={href}>Contact Rahisisha for help</a>

## Week 31 Day 4 update

Header completion (Week 31 Day 4): this file's header was topped up with the missing sections (WHY IT IS USED, PRACTICAL EXAMPLE, DECISIONS, WHERE USED, TRADEOFFS, EXPLAINED PIECE BY PIECE); nothing was removed.
