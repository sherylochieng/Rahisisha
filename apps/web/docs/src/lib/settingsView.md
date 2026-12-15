# settingsView.js

**FILE: apps/web/src/lib/settingsView.js** 

This guide is generated from the file's own header and the comment above every piece of code, so the two always agree. If you change the code, change its comments and re-read this guide.

## RELATED FILES

- [src/lib/settingsView.js](../../../src/lib/settingsView.js) : the code itself.
- [apps/web/docs/src/lib/settingsView.md](settingsView.md) : .. the guide for this file
- [apps/web/tests/settingsView.test.mjs](../../../tests/settingsView.test.mjs) : .. tests every rule here
- [apps/web/src/app/(authed)/settings/page.js](../../../src/app/%28authed%29/settings/page.js) : .. draws these rows
- [apps/web/src/components/owner/NavIcon.js](../../../src/components/owner/NavIcon.js) : .. the icon names used by the rows
- [apps/web/src/app/(authed)/shop-profile/page.js](../../../src/app/%28authed%29/shop-profile/page.js) : setup/page.js, setup/buying/page.js, setup/payment/page.js, guide/page.js  .. the pages the rows open

## WHY THIS FILE EXISTS

The Settings page is a list of links to pages that already exist, plus two that are coming. This file is that list, written once, so the page only has to draw it.

## WHY IMPORTANT

A wrong address here sends the owner to a missing page. A 'soon' row that is a real link would open a page that does not exist yet.

## DANGER

Every address must be a real page. The test checks each against the app folder. Rows marked soon must never have an address.

## WHAT IT SOLVES

Real life: you tap Settings, Payment details, and land on /setup/payment where you choose till, paybill or number.

## SYSTEM DESIGN PRINCIPLE

Single source of truth (the list), data not markup, functional core.

## SYSTEM DESIGN

Layer: lib (pure data and one function).
  Flow: [settingsView] -> settings/page.js -> links.
  In: nothing. Out: groups of rows. Never throws.
  Scaling: a dozen rows.

## RULES

- Three groups: Your shop, Money, Help.
  - A row is a link or a 'soon' row, never both.
  - Log out is not a row (it is a button with an action).

## WHY IT IS USED

The page and the test both read it.

## PRACTICAL EXAMPLE

settingsGroups()[1].rows[0].label -> 'Payment details'

## DECISIONS

Links to existing pages instead of copying their forms into Settings: nothing to keep in sync (DRY).

## WHERE USED

settings/page.js.

## TRADEOFFS

Gain: nothing duplicated. Cost: Settings is a menu, not one big form.

## HOW TO USE

Map settingsGroups() to cards; when batch 5 or 6 lands, change soon: true to an href.

## REUSE IN FUTURE PROJECTS

1. Salon app: rows Services, Opening hours, Staff, Payments.
  2. School fee tracker: rows School profile, Fee items, Reminders, Receipts.
  Copy checklist: the files in RELATED FILES; no extra packages. First test to run: the matching tests/*.test.mjs. Rahisisha-specific: the rows and wording. General: one list that drives a grouped settings page.

## WHEN SOMETHING GOES WRONG

Symptom: a row opens a 404. Cause: wrong address. Where: the test settingsView.test.mjs names it. Fix: correct the href.

## EXPLAINED PIECE BY PIECE

Each row has a key, label, hint, icon and either an href or soon. settingsGroups returns the three groups.
settingsGroups() -> the three groups of rows on the Settings page. A row has { key, label, hint, icon } and EITHER an href (a real page)
OR soon: true (a feature that is built in a later batch). Icons are names from NavIcon.js.

## LINE BY LINE

Each block below is the real code. The plain-words explanation is the comment that sits above it in the file.

```js
export function settingsGroups() {
  return [
    {
      id: 'shop',
      label: 'Your shop',
      rows: [
        { key: 'profile', label: 'Shop profile', hint: 'Town, description, WhatsApp and call numbers, hours', icon: 'store', href: '/shop-profile' },
        { key: 'buying', label: 'How customers buy', hint: 'Order now, Ask on WhatsApp, Call shop', icon: 'cart', href: '/setup/buying' },
        { key: 'link', label: 'Shop link', hint: 'Copy or share your shop address', icon: 'rocket', href: '/setup' },
      ],
    },
    {
      id: 'money',
      label: 'Money',
      rows: [
        { key: 'payment', label: 'Payment details', hint: 'Your till, paybill or number', icon: 'cash', href: '/setup/payment' },
        { key: 'auto', label: 'Automatic M-Pesa', hint: 'Payments confirmed for you. Coming soon', icon: 'receipt', soon: true },
        { key: 'plan', label: 'Plan and billing', hint: 'Your plan and what it includes. Coming soon', icon: 'tag', soon: true },
      ],
    },
    {
      id: 'help',
      label: 'Help',
      rows: [{ key: 'guide', label: 'Guide', hint: 'How to use Rahisisha to grow your shop', icon: 'book', href: '/guide' }],
    },
  ];
}
```

Plain words: this block is explained by the comments written inside it (see the code above).

## WHEN SOMETHING GOES WRONG / WHEN A TEST FAILS

Symptom: a row opens a 404. Cause: wrong address. Where: the test settingsView.test.mjs names it. Fix: correct the href.

## If you only read this part

- **Why This File Exists:**   The Settings page is a list of links to pages that already exist, plus two that are coming. This file is that list, written once, so the page only has to draw it.
- **What It Solves:**   Real life: you tap Settings, Payment details, and land on /setup/payment where you choose till, paybill or number.
- **How To Use:**   Map settingsGroups() to cards; when batch 5 or 6 lands, change soon: true to an href.

---

## UPDATE (Week 31 Day 5, plans and billing)

The `plan` row (Plan and billing) is no longer "Coming soon": it now has `href: '/settings/plan'` and the hint "Your plan, what it includes and how much you use". It opens [settings.plan.page.md](../app/settings.plan.page.md). Only Automatic M-Pesa is still a soon row.
