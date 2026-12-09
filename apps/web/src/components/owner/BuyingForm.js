'use client';

/**
 * FILE: apps/web/src/components/owner/BuyingForm.js   (Week 31 Day 3, How customers buy: the three switches, the pay box and the shopper preview)
 * ALSO RELATED (Week 31 Day 4): apps/web/src/components/owner/NextStepBanner.js, AutoMpesaPanel.js, apps/web/src/hooks/useDisclosure.js, apps/web/src/lib/setupGuide.js : the banner, the Automatic M-Pesa panel, the open/closed hook and the words (added Week 31 Day 4).
 *
 * RELATED FILES:
 *  - apps/web/docs/src/components/owner/BuyingForm.md : the guide for this file.
 *  - apps/web/src/hooks/useSaveBuying.js : the state and the save.
 *  - apps/web/src/lib/buyingView.js : SWITCHES (the words), buttonsPreview.
 *  - apps/web/src/components/owner/PayDetailsFields.js : the shared till / paybill / number boxes (also used by PaymentChoiceForm).
 *  - apps/web/src/lib/setupView.js : payPreview (the pay words, reused).
 *  - apps/web/src/app/(authed)/setup/buying/page.js : loads the saved settings and the shop name.
 *  - apps/web/src/components/shared/FormError.js, SectionCard.js : shared pieces.
 *  - apps/web/tests/buyingLayout.test.mjs : checks the switches, the pay box and the preview.
 *
 * WHY THIS FILE EXISTS: the owner decides how customers buy: Order now, Ask on WhatsApp, Call shop, any mix. A live preview shows the buttons the shopper gets.
 * WHY IMPORTANT: it decides whether a shopper can order, chat or call. All three off is blocked.
 * DANGER: the preview uses EXAMPLE amounts, marked as examples. Pay details appear only while Order now is on.
 * WHAT IT SOLVES: Zawadi turns on Order now (till 5123456) and Ask on WhatsApp, and sees an orange Order now over an outline Ask on WhatsApp.
 * SYSTEM DESIGN: layer = component (client form). Flow: page -> [BuyingForm] -> useSaveBuying -> PUT /v1/buying.
 * SYSTEM DESIGN PRINCIPLE: thin component (rules in buyingView.js, state in the hook), labels tied to controls, errors beside the box (aria-describedby), DRY (pay words from setupView.js).
 * RULES: 1) switches are real checkboxes with role="switch". 2) pay boxes only while Order now is on. 3) errors in red under the box. 4) Order now is the only orange button in the preview.
 * HOW TO USE: <BuyingForm buying={data} shopName={shop.name} />
 * REUSE IN FUTURE PROJECTS: 1) Salon app: booking options. 2) Farm marketplace: ordering options. Change SWITCHES and the preview words.
 * WHEN SOMETHING GOES WRONG: Save does nothing -> a red message is showing. Switch will not stay on -> the page re-read an older saved value; refresh.
 */

import { useSaveBuying } from '../../hooks/useSaveBuying';
import { SWITCHES } from '../../lib/buyingView';
import { payPreview } from '../../lib/setupView';
import SectionCard from '../shared/SectionCard';
import FormError from '../shared/FormError';
import PayDetailsFields from './PayDetailsFields';
// (Week 31 Day 4) next-step banner after a save, and the information-only Automatic M-Pesa panel (opened with the shared useDisclosure hook).
import NextStepBanner from './NextStepBanner';
import AutoMpesaPanel from './AutoMpesaPanel';
import { useDisclosure } from '../../hooks/useDisclosure';
import { AUTO_MPESA } from '../../lib/setupGuide';

export default function BuyingForm({ buying, shopName, nextStep = null }) {
  const f = useSaveBuying(buying);
  // (Week 31 Day 4) open or closed state of the Automatic M-Pesa help panel.
  const auto = useDisclosure(false);
  const pay = payPreview({ choice: 'manual', kind: f.draft.kind, number: f.draft.number, account: f.draft.account }, shopName);

  return (
    <div className="grid gap-3 lg:grid-cols-2">
      <form onSubmit={f.submit} className="space-y-3" noValidate>
        <SectionCard title="How can customers buy from you?">
          {/* The three switches. Real life: three light switches in the back room; at least one stays on. */}
          <fieldset className="space-y-2">
            <legend className="sr-only">Ways to buy</legend>
            {SWITCHES.map((s) => (
              <div key={s.key}>
                <label
                  className={`flex cursor-pointer items-start gap-3 rounded-xl border p-3 ${
                    f.draft[s.key] ? 'border-brand-orange bg-orange-50' : 'border-gray-200 bg-white hover:border-gray-300'
                  }`}
                >
                  <input
                    type="checkbox"
                    role="switch"
                    checked={f.draft[s.key]}
                    onChange={() => f.toggle(s.key)}
                    aria-describedby={f.problems[s.key] ? `buy-${s.key}-error` : undefined}
                    className="mt-1"
                  />
                  <span>
                    <span className="block text-sm font-semibold text-brand-navy">{s.title}</span>
                    <span className="block text-xs text-gray-500">{s.hint}</span>
                  </span>
                </label>
                <FormError id={`buy-${s.key}-error`} message={f.problems[s.key]} className="mt-2" />
              </div>
            ))}
          </fieldset>

          {/* Pay boxes: only while Order now is on. */}
          {f.draft.checkout && (
            <div className="mt-4 space-y-3">
              <PayDetailsFields idPrefix="buy" draft={f.draft} problems={f.problems} onChange={f.setField} />
              <p className="text-xs text-gray-500">You mark an order as paid yourself once you see the money. (If automatic M-Pesa is connected for your shop, you can leave these boxes empty.) Check the name on your M-Pesa matches your shop.</p>
              {/* (Week 31 Day 4) Want payments marked for you? This only SHOWS what is needed and how to reach Rahisisha; nothing is saved. */}
              {auto.open ? (
                <AutoMpesaPanel shopName={shopName} onClose={auto.hide} />
              ) : (
                <button type="button" onClick={auto.show} className="rounded-lg border border-gray-300 bg-white px-3 py-1.5 text-sm font-semibold text-brand-navy hover:bg-gray-50">
                  {AUTO_MPESA.openLabel}
                </button>
              )}
            </div>
          )}

          <FormError message={f.error} className="mt-3" />
          {/* (Week 31 Day 4) after a good save: what was saved, and the one next step (nextStep comes from the freshly refreshed setup answer). */}
          <NextStepBanner show={f.saved} savedText="Saved. Your product pages now show these buttons." next={nextStep} />

          <button
            type="submit"
            disabled={f.loading}
            aria-busy={f.loading}
            className="mt-4 rounded-lg bg-brand-orange px-4 py-2 text-sm font-semibold text-white hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {f.loading ? 'Saving...' : 'Save'}
          </button>
        </SectionCard>
      </form>

      {/* Live preview: the buttons the shopper sees, then the Pay to card. */}
      <SectionCard title="What your customer will see">
        <div className="rounded-xl border border-gray-200 bg-gray-50 p-4" aria-live="polite">
          {f.preview.length === 0 ? (
            <p className="text-sm text-gray-600">No buttons yet. Turn on at least one way to buy.</p>
          ) : (
            <div className="space-y-2">
              {f.preview.map((b) => (
                <div
                  key={b.id}
                  className={`rounded-lg px-4 py-2 text-center text-sm font-semibold ${
                    b.style === 'primary' ? 'bg-brand-orange text-white' : 'border border-gray-300 bg-white text-brand-navy'
                  }`}
                >
                  {b.label}
                </div>
              ))}
            </div>
          )}
        </div>
        {f.draft.checkout && (
          <div className="mt-3 rounded-xl border border-gray-200 bg-white p-4">
            <p className="text-sm font-bold text-brand-navy">{pay.title}</p>
            <dl className="mt-2 space-y-1 text-sm">
              {pay.rows.map((r) => (
                <div key={r.label} className="flex justify-between gap-3">
                  <dt className="text-gray-500">{r.label}</dt>
                  <dd className="font-semibold text-brand-navy">{r.value}</dd>
                </div>
              ))}
            </dl>
          </div>
        )}
        <p className="mt-2 text-xs text-gray-400">The amount and order number are examples. Customers see their real ones.</p>
      </SectionCard>
    </div>
  );
}
