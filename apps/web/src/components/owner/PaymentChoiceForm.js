'use client';

/**
 * FILE: apps/web/src/components/owner/PaymentChoiceForm.js   (Week 31 Day 2, Setup checklist: "Choose how customers pay you")
 *
 * RELATED FILES:
 *  - apps/web/docs/src/components/owner/PaymentChoiceForm.md : the guide for this file.
 *  - apps/web/src/hooks/useSavePayment.js : the state and the save.
 *  - apps/web/src/lib/setupView.js : PAY_CHOICES, KIND_CHOICES, payPreview, AUTO_NOTE (all the words).
 *  - apps/web/src/app/(authed)/setup/payment/page.js : the page that loads the saved choice and the shop name.
 *  - apps/web/src/components/shared/FormError.js, SubmitButton.js, SectionCard.js : the shared pieces.
 *  - apps/web/tests/setupLayout.test.mjs : checks the labels, the disabled option and the preview.
 *
 * WHY THIS FILE EXISTS: the owner chooses how customers will pay: WhatsApp, their own till/paybill/number, or (later) automatic M-Pesa. A live preview
 *      shows the customer's "Pay to" card while they type.
 * WHY IMPORTANT: this decides where a customer's money is sent. The preview lets the owner catch a wrong number before any customer sees it.
 * DANGER: "Automatic M-Pesa" is shown as coming soon and is disabled; it must never be choosable. The preview uses EXAMPLE amounts, marked as examples.
 * WHAT IT SOLVES: owner picks Till, types 5123456, sees "Pay to / Till number 5123456 / Zawadi Fashions", taps Save.
 * SYSTEM DESIGN: layer = component (client form). Flow: page -> [PaymentChoiceForm] -> useSavePayment -> PUT /v1/setup/payment.
 * SYSTEM DESIGN PRINCIPLE: thin component (rules in setupView.js, state in the hook), labels tied to boxes, errors next to the box (aria-describedby).
 * RULES: 1) radio group for the 3 choices, 2) the boxes appear only for "My till, paybill or number", 3) one box set per kind, 4) errors in red under the box.
 * HOW TO USE: <PaymentChoiceForm initialPayment={setup.payment} shopName={tenant.name} />
 * REUSE IN FUTURE PROJECTS: 1) Salon app: deposit payment choice. 2) Farm marketplace: how buyers pay. Change the choices and the preview words.
 * WHEN SOMETHING GOES WRONG: Save does nothing -> a red message is showing (fix the box). "Saved" but the step stays open -> refresh; see setup.service.md.
 */

import { useSavePayment } from '../../hooks/useSavePayment';
import { PAY_CHOICES, KIND_CHOICES, AUTO_NOTE, payPreview } from '../../lib/setupView';
import { THEME } from '../../lib/theme';
import SectionCard from '../shared/SectionCard';
import FormError from '../shared/FormError';

export default function PaymentChoiceForm({ initialPayment, shopName }) {
  const f = useSavePayment(initialPayment);
  const preview = payPreview(f.draft, shopName);
  const kind = KIND_CHOICES.find((k) => k.id === f.draft.kind) ?? KIND_CHOICES[0];

  return (
    <div className="grid gap-3 lg:grid-cols-2">
      <form onSubmit={f.submit} className="space-y-3" noValidate>
        <SectionCard title="How should customers pay you?">
          {/* The three choices. Real life: most new shops start with WhatsApp and add a till later. */}
          <fieldset className="space-y-2">
            <legend className="sr-only">Payment choice</legend>
            {PAY_CHOICES.map((c) => (
              <label
                key={c.id}
                className={`flex gap-3 rounded-xl border p-3 ${
                  c.disabled ? 'cursor-not-allowed border-gray-200 bg-gray-50 opacity-70'
                  : f.draft.choice === c.id ? 'cursor-pointer border-brand-orange bg-orange-50'
                  : 'cursor-pointer border-gray-200 bg-white hover:border-gray-300'
                }`}
              >
                <input
                  type="radio"
                  name="choice"
                  value={c.id}
                  checked={f.draft.choice === c.id}
                  disabled={c.disabled}
                  onChange={() => f.setChoice(c.id)}
                  className="mt-1"
                />
                <span>
                  <span className="block text-sm font-semibold text-brand-navy">{c.title}</span>
                  <span className="block text-xs text-gray-500">{c.hint}</span>
                </span>
              </label>
            ))}
          </fieldset>

          {/* Boxes for the till / paybill / number choice. */}
          {f.draft.choice === 'manual' && (
            <div className="mt-4 space-y-3">
              <div>
                <label htmlFor="pay-kind" className={THEME.fieldLabel}>What will customers pay to?</label>
                <select
                  id="pay-kind"
                  value={f.draft.kind}
                  onChange={(e) => f.setField('kind', e.target.value)}
                  className={`mt-1 w-full ${THEME.field}`}
                >
                  {KIND_CHOICES.map((k) => <option key={k.id} value={k.id}>{k.title}</option>)}
                </select>
              </div>
              <div>
                <label htmlFor="pay-number" className={THEME.fieldLabel}>{kind.label}</label>
                <input
                  id="pay-number"
                  inputMode="numeric"
                  autoComplete="off"
                  placeholder={kind.placeholder}
                  value={f.draft.number}
                  onChange={(e) => f.setField('number', e.target.value)}
                  aria-invalid={f.problems.number ? 'true' : 'false'}
                  aria-describedby={f.problems.number ? 'pay-number-error' : undefined}
                  className={`mt-1 w-full ${THEME.field}`}
                />
                <FormError id="pay-number-error" message={f.problems.number} className="mt-2" />
              </div>
              {f.draft.kind === 'paybill' && (
                <div>
                  <label htmlFor="pay-account" className={THEME.fieldLabel}>Account name customers should type</label>
                  <input
                    id="pay-account"
                    autoComplete="off"
                    maxLength={30}
                    placeholder="Your shop name"
                    value={f.draft.account}
                    onChange={(e) => f.setField('account', e.target.value)}
                    aria-invalid={f.problems.account ? 'true' : 'false'}
                    aria-describedby={f.problems.account ? 'pay-account-error' : undefined}
                    className={`mt-1 w-full ${THEME.field}`}
                  />
                  <FormError id="pay-account-error" message={f.problems.account} className="mt-2" />
                </div>
              )}
              <p className="text-xs text-gray-500">Check the name on your M-Pesa matches your shop, so customers trust the number.</p>
            </div>
          )}

          <p className="mt-4 text-xs text-gray-500">{AUTO_NOTE}</p>

          <FormError message={f.error} className="mt-3" />
          {f.saved && <p role="status" className="mt-3 text-sm font-semibold text-green-700">Saved. Your customers will see this at checkout.</p>}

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

      {/* The live preview: what your customer sees. */}
      <SectionCard title="What your customer will see">
        <div className="rounded-xl border border-gray-200 bg-gray-50 p-4" aria-live="polite">
          <p className="text-sm font-bold text-brand-navy">{preview.title}</p>
          {preview.rows.length > 0 && (
            <dl className="mt-2 space-y-1 text-sm">
              {preview.rows.map((r) => (
                <div key={r.label} className="flex justify-between gap-3">
                  <dt className="text-gray-500">{r.label}</dt>
                  <dd className="font-semibold text-brand-navy">{r.value}</dd>
                </div>
              ))}
            </dl>
          )}
          <p className="mt-3 text-xs text-gray-600">{preview.note}</p>
        </div>
        <p className="mt-2 text-xs text-gray-400">The amount and order number are examples. Customers see their real ones.</p>
      </SectionCard>
    </div>
  );
}
