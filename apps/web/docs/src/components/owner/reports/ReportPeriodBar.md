# ReportPeriodBar.js

**FILE: apps/web/src/components/owner/reports/ReportPeriodBar.js** 

This guide is generated from the file's own header and the comment above every piece of code, so the two always agree. If you change the code, change its comments and re-read this guide.

## RELATED FILES

- [src/components/owner/reports/ReportPeriodBar.js](../../../../../src/components/owner/reports/ReportPeriodBar.js) : the code itself.
- [apps/web/docs/src/components/owner/reports/ReportPeriodBar.md](ReportPeriodBar.md) : its own guide
- [apps/web/src/lib/reportsView.js](../../../../../src/lib/reportsView.js) : REPORT_PERIOD_CHIPS, reportHref
- [apps/web/src/components/shared/FilterPills.js](../../../../../src/components/shared/FilterPills.js) : draws the pills
- [apps/web/src/lib/theme.js](../../../../../src/lib/theme.js) : THEME.field, THEME.fieldLabel
- [apps/web/src/app/(authed)/reports/payments/page.js](../../../../../src/app/%28authed%29/reports/payments/page.js) : uses it
- [apps/web/src/app/(authed)/reports/sales/page.js](../../../../../src/app/%28authed%29/reports/sales/page.js) : uses it

## WHY THIS FILE EXISTS

One bar every date-based report shares: This week, This month, Last month, Pick dates, and two day boxes when Pick dates is on.

## WHY IMPORTANT

Three reports use the same period words; if each drew its own, a pill would soon say one thing and do another.

## DANGER

The form is a plain GET form, so it works without JavaScript; the hidden fields must keep the other choices (period, view).

## WHAT IT SOLVES

Real life: Amina taps Pick dates, chooses 1 and 15 November, taps Show, and the address becomes ?period=custom&from=2026-11-01&to=2026-11-15.

## SYSTEM DESIGN PRINCIPLE

Single source of truth (the address); DRY (FilterPills, THEME and reportHref are shared).

## SYSTEM DESIGN

Layer: component (server, no state). Flow: page -> [ReportPeriodBar] -> address change -> page reads it again.
  In: base path, state. Out: pills and a form. Must never: fetch or format money.

## RULES

Pills are links; Pick dates shows the form only when lit; the form always sends period=custom.

## WHY IT IS USED

Used by the Payments report and the Sales by category report.

## PRACTICAL EXAMPLE

<ReportPeriodBar base="/reports/payments" state={state} />

## DECISIONS

A GET form instead of client state: refresh, back and share links all work, and nothing needs a hook.

## WHERE USED

See RELATED FILES.

## TRADEOFFS

Gain: no JavaScript and shareable links. Cost: the page reloads on Show. Fine for a report.

## HOW TO USE

Pass the page base path and the parsed state.

## REUSE IN FUTURE PROJECTS

1. A salon booking app: the Takings and Unpaid deposits pages. 2. A school fee tracker: Fees received and Outstanding pages. Copy the file, change the words and the API path.

## WHEN SOMETHING GOES WRONG

Pills do nothing -> check base. Form loses the view -> the hidden view field is missing.

## EXPLAINED PIECE BY PIECE

Pills first; then, only for custom, the two date boxes and a Show button.

## LINE BY LINE

Each block below is the real code. The plain-words explanation is the comment that sits above it in the file.

```js
import FilterPills from '../../shared/FilterPills';
import { THEME } from '../../../lib/theme';
import { BTN } from '../buttonStyles';
import { REPORT_PERIOD_CHIPS, reportHref } from '../../../lib/reportsView';
```

Plain words: this block is explained by the comments written inside it (see the code above).

```js
export default function ReportPeriodBar({ base, state }) {
  // One pill per period. The custom pill keeps any days already chosen.
  const items = REPORT_PERIOD_CHIPS.map((c) => ({
    key: c.key,
    label: c.label,
    href: reportHref(base, { ...state, period: c.key, from: state.from, to: state.to }),
  }));
  return (
    <div className="space-y-3">
      <FilterPills label="Choose a period" items={items} current={state.period} />
      {/* Pick dates: a plain GET form. The hidden fields keep period and view; the days come from the two boxes. */}
      {state.period === 'custom' && (
        <form method="get" action={base} className="flex flex-wrap items-end gap-3">
          <input type="hidden" name="period" value="custom" />
          {state.view !== 'day' && <input type="hidden" name="view" value={state.view} />}
          <label className="flex flex-col gap-1">
            <span className={THEME.fieldLabel}>From</span>
            <input type="date" name="from" defaultValue={state.from || ''} required className={THEME.field} />
          </label>
          <label className="flex flex-col gap-1">
            <span className={THEME.fieldLabel}>To</span>
            <input type="date" name="to" defaultValue={state.to || ''} required className={THEME.field} />
          </label>
          <button type="submit" className={BTN.primary}>Show</button>
        </form>
      )}
    </div>
  );
}
```

ReportPeriodBar: the pills, and the date form for Pick dates.

## WHEN SOMETHING GOES WRONG / WHEN A TEST FAILS

Pills do nothing -> check base. Form loses the view -> the hidden view field is missing.

## If you only read this part

- **Why This File Exists:**   One bar every date-based report shares: This week, This month, Last month, Pick dates, and two day boxes when Pick dates is on.
- **What It Solves:**   Real life: Amina taps Pick dates, chooses 1 and 15 November, taps Show, and the address becomes ?period=custom&from=2026-11-01&to=2026-11-15.
- **How To Use:**   Pass the page base path and the parsed state.
