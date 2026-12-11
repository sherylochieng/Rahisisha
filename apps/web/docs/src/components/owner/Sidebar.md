# Sidebar.js

**FILE:** `apps/web/src/components/owner/Sidebar.js` (Week 30 Day 3, Cleanup C1)

## WHY THIS FILE EXISTS
The blue menu down the left side of every signed-in owner page on a laptop: logo, shop name and the links (Dashboard, Inbox, Payments, Products, Orders, Wallet; Settings is marked soon). Real life: the signboard at the shop door listing every department.

## WHY IMPORTANT
It is how an owner moves between the parts of the app. The current page is highlighted in orange.

## DANGER
It must keep its full height (see the `md:flex` wrapper in `(authed)/layout.js`). A link with `ready: false` is drawn greyed out and cannot be clicked, so unfinished pages never lead to an error page.

## WHAT IT SOLVES
One place that lists the owner's menu (`NAV_ITEMS`), so the laptop sidebar and the phone menu (`MobileNav`) show the same items.

## SYSTEM DESIGN PRINCIPLE
Data-driven UI: the menu is a list, not repeated markup. Add an item by adding one row.

## RULES
Hidden on phones (MobileNav is used there). Mark a page `ready: true` only when it exists. Never show a technical error here.

## WHERE USED
`app/(authed)/layout.js` (laptops) and `MobileNav` (reuses `NAV_ITEMS`).

## TRADEOFFS
+ Simple and consistent. - The menu does not stay in view on a very long page.

## HOW TO USE
`<Sidebar shopName={tenant.name} />` inside the signed-in layout.

## UPDATE (Batch 4b)
A new menu row, **Shop profile** (`/shop-profile`), sits between Wallet and Settings. It opens the owner's business card page. Nothing else in this file changed.

## UPDATE (Week 30 Day 5, products page revamp, batch A): the menu is sticky
**What changed:** the `<aside>` went from `min-h-screen` to `sticky top-0 h-screen self-start overflow-y-auto` (plus the same width and colours). The old TRADEOFFS line "the menu does not stay in view on a very long page" is now fixed.
**Why each class:** `sticky top-0` keeps the bar at the top of the window while the page scrolls. `h-screen` makes it exactly one screen tall. `self-start` stops the flex row stretching it to the whole page height (a stretched bar can never stick). `overflow-y-auto` lets a long menu scroll inside the bar on a short laptop screen.
**Where the full-height navy went:** the wrapper in [layout.js](../../../../src/app/%28authed%29/layout.js) now has `bg-brand-navy`, so the navy still runs to the bottom of a long page behind the sticky bar.
**Phones:** unchanged (`MobileNav`).
**If something looks wrong:** the bar scrolls away again = a parent got `overflow: hidden/auto` (sticky stops working inside those); a white gap under the bar = `bg-brand-navy` is missing on the layout wrapper.
**Real life:** a sign bolted to the wall at eye level instead of one that walks away when you scroll. Nothing was removed.

## UPDATE (Week 30 Day 5)
The first menu row is now called Overview (same address, /dashboard) and a new row, Sales (/sales), sits right under it. The phone menu reuses the same list, so it changed too. Nothing else changed.

## UPDATE (Week 30 Day 5, Batch C1)
A new menu row, **Stock** (`/stock`), sits right after Products. The phone menu reuses the same list, so it changed too. Nothing else changed. See [stock.page.md](../../app/stock.page.md).

## UPDATE (Week 31 Day 1, the "Needs you today" page)
`NAV_ITEMS` gained **Today** (`/today`, ready) right after Overview, and `Sidebar` takes an optional `todayBadge` (default `null`). On the Today item it draws [NavBadge](NavBadge.md): the count of things waiting, white while Today is the lit item. `(authed)/layout.js` builds the text with `navBadge()` from [todayView.md](../../lib/todayView.md). Nothing else changed. Tests: [todayLayout.test.md](../../../tests/todayLayout.test.md) (1, 2).

## UPDATE (Week 31 Day 2, Reports)
`NAV_ITEMS` has a new item, Reports (`/reports`, ready), placed after Wallet. It opens the Reports hub (see [reports.page.md](../../app/reports.page.md)). The phone menu reuses the same list, so it appears there too. Test 8 in stockReportLayout.test.mjs guards it.

## UPDATE (Week 31 Day 2, Customers)
`NAV_ITEMS` has a new item, Customers (`/customers`, ready), between Orders and Wallet. It opens the [customers list](../../app/customers.page.md). The phone menu reuses the same list, so it appears there too. Test 6 in customersLayout.test.mjs guards the position.

## UPDATE (Week 31 Day 2, Sidebar groups)
The menu now sits under six headings with icons (Your day, Sell to customers, Your products, Track your money, Grow your business, My shop) and an orange "Set up my shop 2 of 4" button on top until the shop is ready. `NAV_ITEMS` (the flat list) is unchanged, so the phone menu works as before. New prop `setupNav` (default null). See [navGroups.md](../../lib/navGroups.md) and [NavIcon.md](NavIcon.md). Nothing removed.

## UPDATE (Week 31 Day 2, button always visible)
The "Set up my shop" button no longer disappears when the shop is ready: it turns quiet (white outline) and says "Ready", and still opens the setup page so settings can be changed. It is `null` (hidden) only when the setup request failed.

## Week 31 Day 3 additions (How customers buy)

NAV_ITEMS: added 'How customers buy' (/setup/buying) after Shop profile; removed 'Wallet' (it opens from Payments > Wallet; /wallet still redirects to /payments). tests/customersLayout.test.mjs test 6 now compares Customers with Reports.

## Week 31 Day 4 update

Menu label Inbox renamed Customer messages; the link still goes to /inbox.

## UPDATE (Week 31 Day 4, Interest and visits)

NAV_ITEMS has a new line Interest and visits (/reports/interest). The active line is now chosen by activeHref (apps/web/src/lib/navGroups.js) so Reports and Interest and visits are never both lit. The old test pathname === href || startsWith(href + '/') is replaced by that helper on one line; its rule is kept inside activeHref.

## UPDATE (Week 31 Day 5, owner menu, Settings and page intros)

Every menu line now has an icon (NavIcon) and the headings are words only. New lines Costs (/costs), Setup (/setup), Guide (/guide); Settings is now ready (/settings). Lines are drawn with <NavIcon name={item.icon} /> instead of the old indent. Nothing was removed except the group-heading icon.

## UPDATE (Week 31 Day 5, phone bar colour and hover)

Sidebar rows now tint orange on hover and deeper while pressed (old hover noted beside the class). Nothing was removed.

## UPDATE (Week 31 Day 5, your logo)

RELATED: [BrandLogo.js](../../../../src/components/shared/BrandLogo.js) ([guide](../shared/BrandLogo.md)) · [brandLogo.js](../../../../src/lib/brandLogo.js) · [wiring test](../../../../tests/brandLogoWiring.test.mjs)

**What changed.** The orange R circle is now your own logo, drawn by the shared BrandLogo component (tile).

**LINE BY LINE (the new code).**

```jsx
<BrandLogo variant="tile" height={28} decorative />
```

Reading it: `variant` chooses the picture for the background ('lockup' for white, 'tile' for navy), `height` is how tall it is in pixels (the width follows the real shape, so it is never stretched), `decorative` means the name is already written next to it so a screen reader does not say it twice, and `priority` loads the logo at once at the top of a page.

**Real life.** An owner opens the dashboard and sees your bag on a small white tile above their shop name.

**When something goes wrong.** Symptom: the logo is invisible. Cause: lockup was used on navy; use tile.

**Reuse in another project.** Use the same component with your own logo files; only brandLogo.js and the PNGs change.

Nothing was removed from this guide by this update. The removed lines in the code were the old text brand or orange R circle that the logo replaces.
