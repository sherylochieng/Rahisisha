# UnpaidRows.js

**FILE: apps/web/src/components/owner/reports/UnpaidRows.js** 

This guide is generated from the file's own header and the comment above every piece of code, so the two always agree. If you change the code, change its comments and re-read this guide.

## RELATED FILES

- [src/components/owner/reports/UnpaidRows.js](../../../../../src/components/owner/reports/UnpaidRows.js) : the code itself.
- [apps/web/docs/src/components/owner/reports/UnpaidRows.md](UnpaidRows.md) : its own guide
- [apps/web/src/lib/reportsView.js](../../../../../src/lib/reportsView.js) : unpaidReportView makes the rows
- [apps/web/src/lib/paymentReminder.js](../../../../../src/lib/paymentReminder.js) : reminderHref
- [apps/web/src/lib/theme.js](../../../../../src/lib/theme.js) : THEME.card, THEME.cardName, THEME.cardMeta
- [apps/web/src/components/owner/buttonStyles.js](../../../../../src/components/owner/buttonStyles.js) : BTN
- [apps/web/src/app/(authed)/reports/unpaid/page.js](../../../../../src/app/%28authed%29/reports/unpaid/page.js) : uses it

## WHY THIS FILE EXISTS

Lists each order still waiting for payment, oldest first, with how long it has waited and two buttons: Confirm payment and Remind on WhatsApp.

## WHY IMPORTANT

This is the report that gets money in: the owner sees who owes and chases them in one tap.

## DANGER

The Remind link opens WhatsApp with a ready message; nothing is sent until the owner presses send. No button when the customer has no valid phone.

## WHAT IT SOLVES

Real life: Wanjiru, KES 3,500, 5 days: Amina taps Remind on WhatsApp and the message is ready.

## SYSTEM DESIGN PRINCIPLE

Human in the loop; DRY (THEME and BTN shared).

## SYSTEM DESIGN

Layer: component. Flow: reportsView rows -> [UnpaidRows] -> reminderHref. Must never: send a message or change an order.

## RULES

Oldest first (the API orders them). A customer who says they paid shows "Says they paid". Confirm payment goes to the waiting list on Payments.

## WHY IT IS USED

Used by the Unpaid orders page.

## PRACTICAL EXAMPLE

<UnpaidRows rows={view.rows} shopName={shop.name} />

## DECISIONS

Confirm links to /payments?view=waiting rather than marking paid here: money changes stay on one screen with its safeguards.

## WHERE USED

See RELATED FILES.

## TRADEOFFS

Gain: one place for money changes. Cost: one extra tap to confirm.

## HOW TO USE

Pass the rows and the shop name.

## REUSE IN FUTURE PROJECTS

1. A salon booking app: the Takings and Unpaid deposits pages. 2. A school fee tracker: Fees received and Outstanding pages. Copy the file, change the words and the API path.

## WHEN SOMETHING GOES WRONG

No Remind button -> no valid phone on the order. Wrong shop name -> the page passed the wrong value.

## EXPLAINED PIECE BY PIECE

A card per row: name and order, amount, days, then the buttons.

## LINE BY LINE

Each block below is the real code. The plain-words explanation is the comment that sits above it in the file.

```js
import Link from 'next/link';
import { THEME } from '../../../lib/theme';
import { BTN } from '../buttonStyles';
import { reminderHref } from '../../../lib/paymentReminder';
```

Plain words: this block is explained by the comments written inside it (see the code above).

```js
export default function UnpaidRows({ rows, shopName }) {
  return (
    <ul className="space-y-2">
      {rows.map((r) => {
        // The WhatsApp link, or '' (then no button is drawn).
        const remind = reminderHref(r.row, shopName);
        return (
          <li key={r.key} className={`${THEME.card} p-3`}>
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className={`${THEME.cardName} truncate`}>{r.name}</p>
                <p className={THEME.cardMeta}>{r.ref} · waiting {r.daysText}</p>
                {r.saidPaid && <p className="mt-1 text-xs font-semibold text-orange-800">Says they paid</p>}
              </div>
              <p className="shrink-0 text-sm font-bold text-brand-navy">{r.amount}</p>
            </div>
            <div className="mt-3 flex flex-wrap gap-2">
              <Link href="/payments?view=waiting" className={BTN.neutral}>Confirm payment</Link>
              {remind && (
                <a href={remind} target="_blank" rel="noopener noreferrer" className={BTN.primary}>Remind on WhatsApp</a>
              )}
            </div>
          </li>
        );
      })}
    </ul>
  );
}
```

UnpaidRows: the list. shopName is only used inside the reminder text.

## WHEN SOMETHING GOES WRONG / WHEN A TEST FAILS

No Remind button -> no valid phone on the order. Wrong shop name -> the page passed the wrong value.

## If you only read this part

- **Why This File Exists:**   Lists each order still waiting for payment, oldest first, with how long it has waited and two buttons: Confirm payment and Remind on WhatsApp.
- **What It Solves:**   Real life: Wanjiru, KES 3,500, 5 days: Amina taps Remind on WhatsApp and the message is ready.
- **How To Use:**   Pass the rows and the shop name.
