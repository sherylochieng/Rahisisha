# AutoMpesaPanel.js

**FILE: apps/web/src/components/owner/AutoMpesaPanel.js** 

This guide is generated from the file's own header and the comment above every piece of code, so the two always agree. If you change the code, change its comments and re-read this guide.

## RELATED FILES

- [src/components/owner/AutoMpesaPanel.js](../../../../src/components/owner/AutoMpesaPanel.js) : the code itself.
- [apps/web/docs/src/components/owner/AutoMpesaPanel.md](AutoMpesaPanel.md) : the guide for this file.
- [apps/web/src/lib/setupGuide.js](../../../../src/lib/setupGuide.js) : AUTO_MPESA (the words) and supportHref (the WhatsApp link).
- [apps/web/src/components/owner/BuyingForm.js](../../../../src/components/owner/BuyingForm.js) : opens and closes it with useDisclosure.
- [apps/web/src/hooks/useDisclosure.js](../../../../src/hooks/useDisclosure.js) : the open/closed switch.
- [apps/web/tests/setupLayout.test.mjs](../../../../tests/setupLayout.test.mjs) : checks that it asks for no secrets and offers the contact button.

## WHY THIS FILE EXISTS

owners ask "how do I get automatic M-Pesa?". This panel answers: what to prepare, and how to reach Rahisisha for help.

## WHY IMPORTANT

automatic M-Pesa needs the owner's Daraja keys. Those must never travel through chat; this panel says so and sends them to a safe setup.

## DANGER

1) there must be NO input box here: it is information only. A box for keys on this page would store or send secrets without the encryption and review the real
     key-entry page will have. 2) the contact link must not include anything secret (it includes only the shop name).

## WHAT IT SOLVES

the owner taps Automatic M-Pesa, reads the three things to prepare, taps "Contact Rahisisha for help" and WhatsApp opens with the message typed.

## SYSTEM DESIGN PRINCIPLE

least privilege (collects nothing), separation of concerns (words in setupGuide.js), accessibility (a labelled region).

## SYSTEM DESIGN

layer = component (no state). Flow: BuyingForm -> [AutoMpesaPanel] -> wa.me link. Out: HTML. Must never: save anything or call the API.

## RULES

1) no inputs. 2) the contact link opens in a new tab with rel noopener. 3) "Use a till for now" only closes the panel.

## PRACTICAL EXAMPLE

{panel.open && <AutoMpesaPanel shopName={shopName} onClose={panel.hide} />}

## HOW TO USE

render it when open; pass the shop name and an onClose function.

## REUSE IN FUTURE PROJECTS

1) Salon app: a "Card payments" help panel naming what the owner needs from their bank. 2) Farm marketplace: a "Bank transfer" panel. Change the words in setupGuide.js and the topic.

## WHEN SOMETHING GOES WRONG

contact button does nothing -> the support number in setupGuide.js SUPPORT is not a valid 254 number (supportHref gives an empty link, so no button). Panel will not close -> onClose was not passed.

## LINE BY LINE

Each block below is the real code. The plain-words explanation is the comment that sits above it in the file.

```js
import { AUTO_MPESA, supportHref } from '../../lib/setupGuide';
```

Plain words: this block is explained by the comments written inside it (see the code above).

```js
export default function AutoMpesaPanel({ shopName, onClose }) {
  const href = supportHref('automatic M-Pesa', shopName);
  return (
    <section aria-labelledby="auto-mpesa-title" className="rounded-xl border border-gray-200 bg-white p-4">
      <div className="flex items-center gap-2">
        <h3 id="auto-mpesa-title" className="text-sm font-bold text-brand-navy">{AUTO_MPESA.title}</h3>
        <span className="rounded-full bg-blue-50 px-2 py-0.5 text-xs font-semibold text-blue-700">{AUTO_MPESA.badge}</span>
      </div>
      <p className="mt-2 text-sm text-gray-600">{AUTO_MPESA.intro}</p>
      <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-brand-navy">
        {AUTO_MPESA.needs.map((n) => <li key={n}>{n}</li>)}
      </ul>
      <p className="mt-3 text-xs text-gray-500">{AUTO_MPESA.safety}</p>
      <div className="mt-3 flex flex-wrap gap-2">
        {href && (
          <a href={href} target="_blank" rel="noopener noreferrer" className="rounded-lg bg-brand-navy px-3 py-1.5 text-sm font-semibold text-white hover:opacity-90">
            {AUTO_MPESA.contactLabel}
          </a>
        )}
        <button type="button" onClick={onClose} className="rounded-lg border border-gray-300 bg-white px-3 py-1.5 text-sm font-semibold text-brand-navy hover:bg-gray-50">
          {AUTO_MPESA.backLabel}
        </button>
      </div>
    </section>
  );
}
```

Plain words: this block is explained by the comments written inside it (see the code above).

## WHEN SOMETHING GOES WRONG / WHEN A TEST FAILS

contact button does nothing -> the support number in setupGuide.js SUPPORT is not a valid 254 number (supportHref gives an empty link, so no button). Panel will not close -> onClose was not passed.

## If you only read this part

- **Why This File Exists:** owners ask "how do I get automatic M-Pesa?". This panel answers: what to prepare, and how to reach Rahisisha for help.
- **What It Solves:** the owner taps Automatic M-Pesa, reads the three things to prepare, taps "Contact Rahisisha for help" and WhatsApp opens with the message typed.
- **How To Use:** render it when open; pass the shop name and an onClose function.

## Week 31 Day 4 update

Header completion (Week 31 Day 4): this file's header was topped up with the missing sections (WHY IT IS USED, PRACTICAL EXAMPLE, DECISIONS, WHERE USED, TRADEOFFS, EXPLAINED PIECE BY PIECE); nothing was removed.
