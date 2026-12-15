// =============================================================================
// FILE: apps/web/src/lib/settingsView.js   (Week 31 Day 5, Settings: the list of rows)
// =============================================================================
//
// RELATED FILES
//   apps/web/docs/src/lib/settingsView.md  .. the guide for this file
//   apps/web/tests/settingsView.test.mjs  .. tests every rule here
//   apps/web/src/app/(authed)/settings/page.js  .. draws these rows
//   apps/web/src/components/owner/NavIcon.js  .. the icon names used by the rows
//   apps/web/src/app/(authed)/shop-profile/page.js, setup/page.js, setup/buying/page.js, setup/payment/page.js, guide/page.js  .. the pages the rows open
//
// WHY THIS FILE EXISTS
//   The Settings page is a list of links to pages that already exist, plus two that are coming. This file is that list, written once, so the page only has to draw it.
//
// WHY IMPORTANT
//   A wrong address here sends the owner to a missing page. A 'soon' row that is a real link would open a page that does not exist yet.
//
// DANGER
//   Every address must be a real page. The test checks each against the app folder. Rows marked soon must never have an address.
//
// WHAT IT SOLVES
//   Real life: you tap Settings, Payment details, and land on /setup/payment where you choose till, paybill or number.
//
// SYSTEM DESIGN
//   Layer: lib (pure data and one function).
//   Flow: [settingsView] -> settings/page.js -> links.
//   In: nothing. Out: groups of rows. Never throws.
//   Scaling: a dozen rows.
//
// SYSTEM DESIGN PRINCIPLE
//   Single source of truth (the list), data not markup, functional core.
//
// RULES
//   - Three groups: Your shop, Money, Help.
//   - A row is a link or a 'soon' row, never both.
//   - Log out is not a row (it is a button with an action).
//
// WHY IT IS USED
//   The page and the test both read it.
//
// PRACTICAL EXAMPLE
//   settingsGroups()[1].rows[0].label -> 'Payment details'
//
// DECISIONS
//   Links to existing pages instead of copying their forms into Settings: nothing to keep in sync (DRY).
//
// WHERE USED
//   settings/page.js.
//
// TRADEOFFS
//   Gain: nothing duplicated. Cost: Settings is a menu, not one big form.
//
// HOW TO USE
//   Map settingsGroups() to cards; when batch 5 or 6 lands, change soon: true to an href.
//
// REUSE IN FUTURE PROJECTS
//   1. Salon app: rows Services, Opening hours, Staff, Payments.
//   2. School fee tracker: rows School profile, Fee items, Reminders, Receipts.
//   Copy checklist: the files in RELATED FILES; no extra packages. First test to run: the matching tests/*.test.mjs. Rahisisha-specific: the rows and wording. General: one list that drives a grouped settings page.
//
// WHEN SOMETHING GOES WRONG
//   Symptom: a row opens a 404. Cause: wrong address. Where: the test settingsView.test.mjs names it. Fix: correct the href.
//
// EXPLAINED PIECE BY PIECE
//   Each row has a key, label, hint, icon and either an href or soon. settingsGroups returns the three groups.
// =============================================================================
// settingsGroups() -> the three groups of rows on the Settings page. A row has { key, label, hint, icon } and EITHER an href (a real page)
// OR soon: true (a feature that is built in a later batch). Icons are names from NavIcon.js.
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
        // (Week 31 Day 5) the plan row is a real page now: your plan, what it includes and how much you use.
        { key: 'plan', label: 'Plan and billing', hint: 'Your plan, what it includes and how much you use', icon: 'tag', href: '/settings/plan' },
      ],
    },
    {
      id: 'help',
      label: 'Help',
      rows: [{ key: 'guide', label: 'Guide', hint: 'How to use Rahisisha to grow your shop', icon: 'book', href: '/guide' }],
    },
  ];
}
