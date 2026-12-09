/**
 * FILE: apps/web/src/components/owner/AutoMpesaPanel.js   (Week 31 Day 4, information-only help for Automatic M-Pesa)
 *
 * RELATED FILES:
 *  - apps/web/docs/src/components/owner/AutoMpesaPanel.md : the guide for this file.
 *  - apps/web/src/lib/setupGuide.js : AUTO_MPESA (the words) and supportHref (the WhatsApp link).
 *  - apps/web/src/components/owner/BuyingForm.js : opens and closes it with useDisclosure.
 *  - apps/web/src/hooks/useDisclosure.js : the open/closed switch.
 *  - apps/web/tests/setupLayout.test.mjs : checks that it asks for no secrets and offers the contact button.
 *
 * WHY THIS FILE EXISTS: owners ask "how do I get automatic M-Pesa?". This panel answers: what to prepare, and how to reach Rahisisha for help.
 * WHY IMPORTANT: automatic M-Pesa needs the owner's Daraja keys. Those must never travel through chat; this panel says so and sends them to a safe setup.
 * DANGER: 1) there must be NO input box here: it is information only. A box for keys on this page would store or send secrets without the encryption and review the real
 *      key-entry page will have. 2) the contact link must not include anything secret (it includes only the shop name).
 * WHAT IT SOLVES: the owner taps Automatic M-Pesa, reads the three things to prepare, taps "Contact Rahisisha for help" and WhatsApp opens with the message typed.
 * SYSTEM DESIGN: layer = component (no state). Flow: BuyingForm -> [AutoMpesaPanel] -> wa.me link. Out: HTML. Must never: save anything or call the API.
 * SYSTEM DESIGN PRINCIPLE: least privilege (collects nothing), separation of concerns (words in setupGuide.js), accessibility (a labelled region).
 * RULES: 1) no inputs. 2) the contact link opens in a new tab with rel noopener. 3) "Use a till for now" only closes the panel.
 * PRACTICAL EXAMPLE: {panel.open && <AutoMpesaPanel shopName={shopName} onClose={panel.hide} />}
 * HOW TO USE: render it when open; pass the shop name and an onClose function.
 * REUSE IN FUTURE PROJECTS: 1) Salon app: a "Card payments" help panel naming what the owner needs from their bank. 2) Farm marketplace: a "Bank transfer" panel. Change the words in setupGuide.js and the topic.
 * WHEN SOMETHING GOES WRONG: contact button does nothing -> the support number in setupGuide.js SUPPORT is not a valid 254 number (supportHref gives an empty link, so no button). Panel will not close -> onClose was not passed.
 *
 * WHY IT IS USED:
 *      BuyingForm shows it when the owner taps Automatic M-Pesa (premium).
 *
 * DECISIONS:
 *      Information only for now, with a human contact, because the real key-entry page needs encryption and review (a later batch). WhatsApp link first, email later.
 *
 * WHERE USED:
 *      apps/web/src/components/owner/BuyingForm.js (opened with useDisclosure).
 *
 * TRADEOFFS:
 *      Gain: owners learn what is needed without anything risky happening. Cost: a person at Rahisisha does the setup by hand until the key page exists.
 *
 * EXPLAINED PIECE BY PIECE:
 *      supportHref builds the WhatsApp link. The panel shows the title and badge, the intro, the list of what to prepare, the safety line, then the contact link and the Use a till for now button.
 */

import { AUTO_MPESA, supportHref } from '../../lib/setupGuide';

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
