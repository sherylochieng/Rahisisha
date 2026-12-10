# MobileBottomBar.js

**FILE: apps/web/src/components/owner/MobileBottomBar.js** 

This guide is generated from the file's own header and the comment above every piece of code, so the two always agree. If you change the code, change its comments and re-read this guide.

## RELATED FILES

- [src/components/owner/MobileBottomBar.js](../../../../src/components/owner/MobileBottomBar.js) : the code itself.
- [apps/web/docs/src/components/owner/MobileBottomBar.md](MobileBottomBar.md) : .. the guide for this file
- [apps/web/src/lib/mobileNav.js](../../../../src/lib/mobileNav.js) : .. decides the four tabs and which is lit
- [apps/web/src/components/owner/MoreSheet.js](../../../../src/components/owner/MoreSheet.js) : .. the sheet this bar opens
- [apps/web/src/components/owner/Sidebar.js](../../../../src/components/owner/Sidebar.js) : .. NAV_ITEMS (labels, addresses, icons)
- [apps/web/src/components/owner/NavIcon.js](../../../../src/components/owner/NavIcon.js) : .. the icons
- [apps/web/src/app/(authed)/layout.js](../../../../src/app/%28authed%29/layout.js) : .. draws this bar on phones
- [apps/web/src/components/owner/MobileNav.js](../../../../src/components/owner/MobileNav.js) : .. the old top chip row this replaces (kept, no longer drawn)
- [apps/web/tests/mobileNav.test.mjs](../../../../tests/mobileNav.test.mjs) : .. rules; tests/batch4Layout.test.mjs checks the wiring

## WHY THIS FILE EXISTS

On a phone the old menu was a row of chips you scrolled sideways, hiding most pages. This is the bar fixed to the bottom of the screen with the four pages you use all day, and a More button for the rest.

## WHY IMPORTANT

It is how an owner moves around the app on a phone. If it broke, phone users could not reach any page except by typing addresses.

## DANGER

It is fixed to the bottom, so page content can hide behind it; the layout adds a spacer for that. It must only show on phones (md:hidden), or desktops would show two menus.

## WHAT IT SOLVES

Real life: Mama Achieng taps Orders with her thumb without scrolling anything, then Payments, then More to reach Customers.

## SYSTEM DESIGN PRINCIPLE

Thin shell over pure rules (mobileNav.js). DRY: the same NAV_ITEMS list as the sidebar.

## SYSTEM DESIGN

Layer: component (client, because it reads the page address and opens the sheet).
  Flow: layout -> [MobileBottomBar] -> mobileNav rules -> links; More -> MoreSheet.
  In: setupNav, todayBadge from the layout. Out: a nav element. Never fetches data.
  Scaling: five buttons.

## RULES

- Phones only (md:hidden).
  - Four tabs then More.
  - The lit tab is the best match for the page; More is lit when the page lives inside it.
  - Each tab is at least 44px tall for a thumb.
  - More is a button with aria-expanded.

## WHY IT IS USED

Drawn once by the owner layout.

## PRACTICAL EXAMPLE

<MobileBottomBar todayBadge={todayBadge} setupNav={setupNav} />

## DECISIONS

A white bar with an orange lit tab (as in the mockup you approved) rather than navy, so it reads as a different thing from the top header.

## WHERE USED

apps/web/src/app/(authed)/layout.js.

## TRADEOFFS

Gain: thumb reach. Cost: about 60px of screen height, handled by a spacer.

## HOW TO USE

Render it once inside the owner layout and add a spacer of the same height after the page.

## REUSE IN FUTURE PROJECTS

1. Salon booking app: same bottom bar with Today, Bookings, Clients, Payments and More; change the hrefs list only.
  2. School fee tracker: Overview, Students, Fees, Receipts and More.
  Copy checklist: the files named in RELATED FILES, Tailwind classes only (no extra packages), the NavIcon names you use. First test to run: the matching tests/*.test.mjs.
  Rahisisha-specific: the menu items and brand colours. General: the idea of four daily tabs plus a More sheet.

## WHEN SOMETHING GOES WRONG

Symptom: the bar covers the last card. Cause: spacer missing in the layout. Fix: add the h-20 md:hidden spacer.
  Symptom: two menus on desktop. Cause: md:hidden removed. Fix: restore it.

## EXPLAINED PIECE BY PIECE

It reads the address, asks mobileNav which tab is lit, draws four links and a More button, and shows MoreSheet when More is open.
'use client';

## LINE BY LINE

Each block below is the real code. The plain-words explanation is the comment that sits above it in the file.

```js
import Link from 'next/link';
import { usePathname } from 'next/navigation';
```

Plain words: this block is explained by the comments written inside it (see the code above).

```js
import { NAV_ITEMS } from './Sidebar';
import NavIcon from './NavIcon';
import MoreSheet from './MoreSheet';
import { useDisclosure } from '../../hooks/useDisclosure';
import { barItems, barActiveHref, isMoreActive } from '../../lib/mobileNav';
```

Plain words: this block is explained by the comments written inside it (see the code above).

```js
const TAB = 'flex min-h-[52px] flex-1 flex-col items-center justify-center gap-0.5 text-[11px]';
const LIT = 'font-semibold text-brand-orange';
const QUIET = 'text-gray-500';
```

Short class strings, written whole so Tailwind can see them. Lit = orange text, quiet = grey.

```js
export default function MobileBottomBar({ todayBadge = null, setupNav = null }) {
  const pathname = usePathname();
  const more = useDisclosure(false);

  // Which tab is lit, and whether More is lit (the page lives inside More).
  const litHref = barActiveHref(pathname, NAV_ITEMS);
  const moreLit = isMoreActive(pathname, NAV_ITEMS) || more.open;

  return (
    <>
      {/* md:hidden: phones only. The desktop keeps the sidebar. pb-[env(safe-area-inset-bottom)] keeps the tabs clear of the phone's home bar. */}
      <nav aria-label="Main menu" className="fixed inset-x-0 bottom-0 z-40 flex border-t border-gray-200 bg-white pb-[env(safe-area-inset-bottom)] md:hidden">
        {barItems(NAV_ITEMS).map((item) => (
          <Link key={item.href} href={item.href} className={`${TAB} ${item.href === litHref ? LIT : QUIET}`}>
            <NavIcon name={item.icon} className="h-[22px] w-[22px]" />
            {item.label}
          </Link>
        ))}
        <button type="button" onClick={more.toggle} aria-expanded={more.open} aria-haspopup="dialog" className={`${TAB} ${moreLit ? LIT : QUIET}`}>
          <NavIcon name="dots" className="h-[22px] w-[22px]" />
          More
        </button>
      </nav>
      <MoreSheet open={more.open} onClose={more.hide} pathname={pathname} todayBadge={todayBadge} setupNav={setupNav} />
    </>
  );
}
```

MobileBottomBar({ todayBadge, setupNav }) -> the bar fixed to the bottom of a phone screen. todayBadge and setupNav are passed on to the sheet, which shows them (the Today count and the Set up my shop button).

## WHEN SOMETHING GOES WRONG / WHEN A TEST FAILS

Symptom: the bar covers the last card. Cause: spacer missing in the layout. Fix: add the h-20 md:hidden spacer.
  Symptom: two menus on desktop. Cause: md:hidden removed. Fix: restore it.

## If you only read this part

- **Why This File Exists:**   On a phone the old menu was a row of chips you scrolled sideways, hiding most pages. This is the bar fixed to the bottom of the screen with the four pages you use all day, and a More button for the rest.
- **What It Solves:**   Real life: Mama Achieng taps Orders with her thumb without scrolling anything, then Payments, then More to reach Customers.
- **How To Use:**   Render it once inside the owner layout and add a spacer of the same height after the page.

## UPDATE (Week 31 Day 5, phone bar colour and hover)

The bar is now navy (brand-navy) with soft white tabs and an orange lit tab, so it is easy to see. Quiet tabs get a light hover and a pressed colour. The old white look is noted beside the class strings. Nothing else was removed.
