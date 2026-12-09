# PayDetailsFields.js

**FILE: apps/web/src/components/owner/PayDetailsFields.js** 

This guide is generated from the file's own header and the comment above every piece of code, so the two always agree. If you change the code, change its comments and re-read this guide.

## RELATED FILES

- [src/components/owner/PayDetailsFields.js](../../../../src/components/owner/PayDetailsFields.js) : the code itself.
- [apps/web/docs/src/components/owner/PayDetailsFields.md](PayDetailsFields.md) : the guide for this file.
- [apps/web/src/components/owner/BuyingForm.js](../../../../src/components/owner/BuyingForm.js) : uses it (idPrefix "buy").
- [apps/web/src/components/owner/PaymentChoiceForm.js](../../../../src/components/owner/PaymentChoiceForm.js) : uses it (idPrefix "pay"), the older setup form.
- [apps/web/src/lib/setupView.js](../../../../src/lib/setupView.js) : KIND_CHOICES (the words and placeholders).
- [apps/web/src/lib/theme.js](../../../../src/lib/theme.js) : THEME field classes.
- [apps/web/src/components/shared/FormError.js](../../../../src/components/shared/FormError.js) : the red message.
- [apps/web/tests/buyingLayout.test.mjs](../../../../tests/buyingLayout.test.mjs) : checks both forms use this one component.

## WHY THIS FILE EXISTS

two forms ask the same three questions (what to pay to, the number, the paybill account). One component means one place to change them (DRY).

## WHY IMPORTANT

the boxes decide where money is sent; if two copies drift, one form could accept what the other refuses.

## DANGER

ids must stay unique per form (idPrefix), or labels point at the wrong box.

## WHAT IT SOLVES

Zawadi sees identical boxes whether she is in setup or in How customers buy.

## SYSTEM DESIGN PRINCIPLE

DRY, controlled component, state stays in the hook.

## SYSTEM DESIGN

layer = component (presentational, no state). Flow: form -> hook state -> [PayDetailsFields] props -> onChange back to the hook.

## RULES

1) draft has kind, number, account. 2) the account box shows only for paybill. 3) errors come in as problems.number / problems.account.

## HOW TO USE

<PayDetailsFields idPrefix="buy" draft={f.draft} problems={f.problems} onChange={f.setField} />

## REUSE IN FUTURE PROJECTS

any form that asks for a mobile-money destination: salon deposits, school fees. Change KIND_CHOICES.

## WHEN SOMETHING GOES WRONG

clicking a label focuses the wrong box -> two forms on one page share an idPrefix.

## LINE BY LINE

Each block below is the real code. The plain-words explanation is the comment that sits above it in the file.

```js
import { KIND_CHOICES } from '../../lib/setupView';
import { THEME } from '../../lib/theme';
import FormError from '../shared/FormError';
```

Plain words: this block is explained by the comments written inside it (see the code above).

```js
export default function PayDetailsFields({ idPrefix, draft, problems, onChange }) {
  const kind = KIND_CHOICES.find((k) => k.id === draft.kind) ?? KIND_CHOICES[0];
  return (
    <>
      <div>
        <label htmlFor={`${idPrefix}-kind`} className={THEME.fieldLabel}>What will customers pay to?</label>
        <select id={`${idPrefix}-kind`} value={draft.kind} onChange={(e) => onChange('kind', e.target.value)} className={`mt-1 w-full ${THEME.field}`}>
          {KIND_CHOICES.map((k) => <option key={k.id} value={k.id}>{k.title}</option>)}
        </select>
      </div>
      <div>
        <label htmlFor={`${idPrefix}-number`} className={THEME.fieldLabel}>{kind.label}</label>
        <input
          id={`${idPrefix}-number`}
          inputMode="numeric"
          autoComplete="off"
          placeholder={kind.placeholder}
          value={draft.number}
          onChange={(e) => onChange('number', e.target.value)}
          aria-invalid={problems.number ? 'true' : 'false'}
          aria-describedby={problems.number ? `${idPrefix}-number-error` : undefined}
          className={`mt-1 w-full ${THEME.field}`}
        />
        <FormError id={`${idPrefix}-number-error`} message={problems.number} className="mt-2" />
      </div>
      {draft.kind === 'paybill' && (
        <div>
          <label htmlFor={`${idPrefix}-account`} className={THEME.fieldLabel}>Account name customers should type</label>
          <input
            id={`${idPrefix}-account`}
            autoComplete="off"
            maxLength={30}
            placeholder="Your shop name"
            value={draft.account}
            onChange={(e) => onChange('account', e.target.value)}
            aria-invalid={problems.account ? 'true' : 'false'}
            aria-describedby={problems.account ? `${idPrefix}-account-error` : undefined}
            className={`mt-1 w-full ${THEME.field}`}
          />
          <FormError id={`${idPrefix}-account-error`} message={problems.account} className="mt-2" />
        </div>
      )}
    </>
  );
}
```

Plain words: this block is explained by the comments written inside it (see the code above).

## WHEN SOMETHING GOES WRONG / WHEN A TEST FAILS

clicking a label focuses the wrong box -> two forms on one page share an idPrefix.

## If you only read this part

- **Why This File Exists:** two forms ask the same three questions (what to pay to, the number, the paybill account). One component means one place to change them (DRY).
- **What It Solves:** Zawadi sees identical boxes whether she is in setup or in How customers buy.
- **How To Use:** <PayDetailsFields idPrefix="buy" draft={f.draft} problems={f.problems} onChange={f.setField} />
