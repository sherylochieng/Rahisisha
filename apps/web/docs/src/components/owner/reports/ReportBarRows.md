# ReportBarRows.js

**FILE: apps/web/src/components/owner/reports/ReportBarRows.js** 

This guide is generated from the file's own header and the comment above every piece of code, so the two always agree. If you change the code, change its comments and re-read this guide.

## RELATED FILES

- [src/components/owner/reports/ReportBarRows.js](../../../../../src/components/owner/reports/ReportBarRows.js) : the code itself.
- [apps/web/docs/src/components/owner/reports/ReportBarRows.md](ReportBarRows.md) : its own guide
- [apps/web/src/lib/reportsView.js](../../../../../src/lib/reportsView.js) : makes the rows and the percent
- [apps/web/src/components/shared/SectionCard.js](../../../../../src/components/shared/SectionCard.js) : the titled box
- [apps/web/src/app/(authed)/reports/payments/page.js](../../../../../src/app/%28authed%29/reports/payments/page.js) : By day and By way of paying
- [apps/web/src/app/(authed)/reports/sales/page.js](../../../../../src/app/%28authed%29/reports/sales/page.js) : By category

## WHY THIS FILE EXISTS

Draws the list rows of a report: name, small line, amount, and a thin orange bar when the row has a percent.

## WHY IMPORTANT

The bar shows at a glance which way of paying or which category is biggest.

## DANGER

The bar width comes from percent; a wrong percent misleads, so it is calculated in reportsView and tested.

## WHAT IT SOLVES

Real life: Till KES 3,000 with a full bar and Number KES 2,000 with a 67% bar.

## SYSTEM DESIGN PRINCIPLE

DRY: one row look for three lists; functional core (percent from lib).

## SYSTEM DESIGN

Layer: component. Flow: reportsView -> rows -> [ReportBarRows]. Must never: calculate percent.

## RULES

A row without percent draws no bar.

## WHY IT IS USED

Used by Payments (day, method) and Sales (category).

## PRACTICAL EXAMPLE

<ReportBarRows rows={view.methodRows} />

## DECISIONS

Bars are plain divs with a width style, no chart library: nothing to install and it prints well.

## WHERE USED

See RELATED FILES.

## TRADEOFFS

Gain: tiny and fast. Cost: no hover numbers. Change if you need real charts.

## HOW TO USE

Pass rows with key, label, amount and optional orders, units, percent.

## REUSE IN FUTURE PROJECTS

1. A salon booking app: the Takings and Unpaid deposits pages. 2. A school fee tracker: Fees received and Outstanding pages. Copy the file, change the words and the API path.

## WHEN SOMETHING GOES WRONG

Bar missing -> percent is 0 or absent.

## EXPLAINED PIECE BY PIECE

One li per row: words on the left, amount on the right, bar under.

ReportBarRows: one list item per row. The sub line is orders or units, whichever the row has.

## LINE BY LINE

Each block below is the real code. The plain-words explanation is the comment that sits above it in the file.

```js
export default function ReportBarRows({ rows }) {
  return (
    <ul className="divide-y divide-gray-100">
      {rows.map((r) => (
        <li key={r.key} className="py-2.5">
          <div className="flex items-baseline justify-between gap-3">
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-brand-navy">{r.label}</p>
              <p className="text-xs text-gray-500">{r.orders || r.units || ''}</p>
            </div>
            <p className="shrink-0 text-sm font-bold text-brand-navy">{r.amount}</p>
          </div>
          {/* The bar: its width is the percent worked out in reportsView. aria-hidden because the amount already says it in words. */}
          {typeof r.percent === 'number' && r.percent > 0 && (
            <div aria-hidden="true" className="mt-1.5 h-1.5 rounded-full bg-gray-100">
              <div className="h-1.5 rounded-full bg-brand-orange" style={{ width: `${r.percent}%` }} />
            </div>
          )}
        </li>
      ))}
    </ul>
  );
}
```

Plain words: this block is explained by the comments written inside it (see the code above).

## WHEN SOMETHING GOES WRONG / WHEN A TEST FAILS

Bar missing -> percent is 0 or absent.

## If you only read this part

- **Why This File Exists:**   Draws the list rows of a report: name, small line, amount, and a thin orange bar when the row has a percent.
- **What It Solves:**   Real life: Till KES 3,000 with a full bar and Number KES 2,000 with a 67% bar.
- **How To Use:**   Pass rows with key, label, amount and optional orders, units, percent.
