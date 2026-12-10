# page.js

**FILE: apps/web/src/app/(authed)/settings/page.js** 

This guide is generated from the file's own header and the comment above every piece of code, so the two always agree. If you change the code, change its comments and re-read this guide.

## RELATED FILES

- [src/app/(authed)/settings/page.js](../../../src/app/%28authed%29/settings/page.js) : the code itself.
- [apps/web/docs/src/app/settings.page.md](settings.page.md) : .. the guide for this file
- [apps/web/src/lib/settingsView.js](../../../src/lib/settingsView.js) : .. the rows
- [apps/web/src/components/owner/LogoutButton.js](../../../src/components/owner/LogoutButton.js) : .. the Log out button
- [apps/web/src/components/shared/PageHeader.js](../../../src/components/shared/PageHeader.js) : SectionCard.js  .. the shared page kit
- [apps/web/src/components/owner/NavIcon.js](../../../src/components/owner/NavIcon.js) : .. icons
- [apps/web/src/components/owner/Sidebar.js](../../../src/components/owner/Sidebar.js) : .. the menu line that opens this page
- [apps/web/tests/batch4Layout.test.mjs](../../../tests/batch4Layout.test.mjs) : .. checks this page

## WHY THIS FILE EXISTS

The Settings menu line had no page behind it. This page is the one place to reach your shop profile, how customers buy, payment details and the guide, and to log out.

## WHY IMPORTANT

It is where later batches (automatic M-Pesa, plans and billing) will plug in, and where an owner leaves the app.

## DANGER

It must stay a simple server page; moving forms in here would duplicate pages that already exist.

## WHAT IT SOLVES

Real life: you cannot remember where your till number lives; Settings, Payment details.

## SYSTEM DESIGN PRINCIPLE

Menu page over existing pages (DRY); server-first.

## SYSTEM DESIGN

Layer: page (server).
  Flow: menu -> [settings page] -> settingsGroups -> links.
  In: nothing. Out: the page. Never fetches data.

## RULES

- Rows come only from settingsGroups.
  - Soon rows are not links.
  - Log out is the last thing on the page.

## WHY IT IS USED

Linked from the sidebar and the phone More sheet.

## PRACTICAL EXAMPLE

Open /settings.

## DECISIONS

Grouped cards like the other pages, using SectionCard and the same text sizes.

## WHERE USED

Route /settings.

## TRADEOFFS

A menu of links rather than one long form.

## HOW TO USE

Open Settings, tap a row.

## REUSE IN FUTURE PROJECTS

1. Salon app: copy page, change settingsGroups.
  2. School fee tracker: same.
  Copy checklist: the files in RELATED FILES; no extra packages. First test to run: the matching tests/*.test.mjs. Rahisisha-specific: the rows and wording. General: one list that drives a grouped settings page.

## WHEN SOMETHING GOES WRONG

Symptom: 404 on /settings. Cause: page missing or not deployed. Symptom: row opens a 404. Cause: wrong href in settingsView.js.

## EXPLAINED PIECE BY PIECE

For each group a card; for each row a link (or a greyed row); then the Log out button.

## LINE BY LINE

Each block below is the real code. The plain-words explanation is the comment that sits above it in the file.

```js
import Link from 'next/link';
import PageHeader from '../../../components/shared/PageHeader';
import SectionCard from '../../../components/shared/SectionCard';
import NavIcon from '../../../components/owner/NavIcon';
import LogoutButton from '../../../components/owner/LogoutButton';
import { settingsGroups } from '../../../lib/settingsView';
```

Plain words: this block is explained by the comments written inside it (see the code above).

```js
const ROW = 'flex min-h-[56px] items-center gap-3 border-t border-gray-100 px-1 py-2 first:border-t-0';
```

One row's look, written whole so Tailwind sees it.

```js
export default function SettingsPage() {
  return (
    <div className="space-y-5">
      <PageHeader title="Settings" subtitle="Your shop, your money and your account in one place." />

      {settingsGroups().map((group) => (
        <SectionCard key={group.id} title={group.label}>
          {group.rows.map((row) => {
            const inner = (
              <>
                <NavIcon name={row.icon} className="h-5 w-5 text-gray-500" />
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-semibold text-brand-navy">{row.label}</span>
                  <span className="block text-xs text-gray-500">{row.hint}</span>
                </span>
                {row.soon ? (
                  <span className="rounded-full bg-gray-100 px-2 py-0.5 text-[11px] text-gray-500">Coming soon</span>
                ) : (
                  <NavIcon name="chevron" className="h-4 w-4 text-gray-400" />
                )}
              </>
            );
            return row.soon ? (
              <div key={row.key} className={`${ROW} opacity-70`}>{inner}</div>
            ) : (
              <Link key={row.key} href={row.href} className={`${ROW} hover:bg-gray-50`}>{inner}</Link>
            );
          })}
        </SectionCard>
      ))}

      <SectionCard title="Account">
        <LogoutButton />
      </SectionCard>
    </div>
  );
}
```

The Settings page. A server page: no data to load, just the grouped rows.

## WHEN SOMETHING GOES WRONG / WHEN A TEST FAILS

Symptom: 404 on /settings. Cause: page missing or not deployed. Symptom: row opens a 404. Cause: wrong href in settingsView.js.

## If you only read this part

- **Why This File Exists:**   The Settings menu line had no page behind it. This page is the one place to reach your shop profile, how customers buy, payment details and the guide, and to log out.
- **What It Solves:**   Real life: you cannot remember where your till number lives; Settings, Payment details.
- **How To Use:**   Open Settings, tap a row.
