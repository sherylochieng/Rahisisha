# MoreSheet.js

**FILE: apps/web/src/components/owner/MoreSheet.js** 

This guide is generated from the file's own header and the comment above every piece of code, so the two always agree. If you change the code, change its comments and re-read this guide.

## RELATED FILES

- [src/components/owner/MoreSheet.js](../../../../src/components/owner/MoreSheet.js) : the code itself.
- [apps/web/docs/src/components/owner/MoreSheet.md](MoreSheet.md) : .. the guide for this file
- [apps/web/src/components/owner/MobileBottomBar.js](../../../../src/components/owner/MobileBottomBar.js) : .. opens and closes this sheet
- [apps/web/src/lib/mobileNav.js](../../../../src/lib/mobileNav.js) : .. moreGroups gives the grouped pages
- [apps/web/src/lib/navGroups.js](../../../../src/lib/navGroups.js) : .. activeHref (which row is lit)
- [apps/web/src/components/owner/NavBadge.js](../../../../src/components/owner/NavBadge.js) : .. the Today count
- [apps/web/src/components/owner/NavIcon.js](../../../../src/components/owner/NavIcon.js) : .. the icons
- [apps/web/tests/batch4Layout.test.mjs](../../../../tests/batch4Layout.test.mjs) : .. checks the sheet is wired

## WHY THIS FILE EXISTS

The More button needs somewhere to show every page that is not on the bottom bar. This is the sheet that slides up, grouped like the sidebar, with the Set up my shop button on top when setup is not finished.

## WHY IMPORTANT

It is the only phone route to Customers, Stock, Reports, Costs, Settings and the rest.

## DANGER

Without closing on page change the sheet would stay open over the new page. Without the page-scroll lock the page behind would scroll while you scroll the sheet. Without Escape and a backdrop tap, a keyboard or screen reader user could be stuck in it.

## WHAT IT SOLVES

Real life: Mama Achieng taps More, taps Costs, the sheet closes and the Costs page opens.

## SYSTEM DESIGN PRINCIPLE

Thin shell over pure rules; accessibility by default (role dialog, Escape, labelled close).

## SYSTEM DESIGN

Layer: component (client).
  Flow: MobileBottomBar -> [MoreSheet] -> moreGroups(NAV_ITEMS) -> links.
  In: open, onClose, pathname, todayBadge, setupNav. Out: a dialog or nothing.
  Scaling: about 15 rows; the sheet scrolls inside itself.

## RULES

- Renders nothing while closed.
  - Closes on page change, Escape and a tap on the dark backdrop.
  - Locks the page scroll while open and puts it back after.
  - md:hidden: never on desktop.
  - Not-ready pages are shown greyed, not linked.

## WHY IT IS USED

Opened by the More button.

## PRACTICAL EXAMPLE

<MoreSheet open={open} onClose={hide} pathname={pathname} todayBadge="3" setupNav={null} />

## DECISIONS

A bottom sheet rather than a full page: you keep your place, and one tap closes it. No new hook: only this component needs the scroll lock and Escape, so a hook would be a file used once.

## WHERE USED

MobileBottomBar.js only.

## TRADEOFFS

Gain: familiar phone pattern. Cost: hides the page behind a dark layer while open.

## HOW TO USE

Give it open and onClose from useDisclosure, plus the current pathname.

## REUSE IN FUTURE PROJECTS

1. Salon booking app: same bottom bar with Today, Bookings, Clients, Payments and More; change the hrefs list only.
  2. School fee tracker: Overview, Students, Fees, Receipts and More.
  Copy checklist: the files named in RELATED FILES, Tailwind classes only (no extra packages), the NavIcon names you use. First test to run: the matching tests/*.test.mjs. The sheet needs no database; copy it with the rules file.
  Rahisisha-specific: the menu items and brand colours. General: the idea of four daily tabs plus a More sheet.

## WHEN SOMETHING GOES WRONG

Symptom: page behind scrolls. Cause: the scroll lock effect was removed. Symptom: sheet stays after tapping a link. Cause: the onClick={onClose} on each link was removed.

## EXPLAINED PIECE BY PIECE

While open it locks the page scroll and listens for Escape. It draws a backdrop and a panel with the setup button, then each group's heading and rows.
'use client';

## LINE BY LINE

Each block below is the real code. The plain-words explanation is the comment that sits above it in the file.

```js
import { useEffect } from 'react';
import Link from 'next/link';
```

Plain words: this block is explained by the comments written inside it (see the code above).

```js
import { NAV_ITEMS } from './Sidebar';
import NavIcon from './NavIcon';
import NavBadge from './NavBadge';
import { moreGroups } from '../../lib/mobileNav';
import { activeHref } from '../../lib/navGroups';
```

Plain words: this block is explained by the comments written inside it (see the code above).

```js
export default function MoreSheet({ open, onClose, pathname, todayBadge = null, setupNav = null }) {
  // While open: stop the page behind from scrolling, and let Escape close the sheet. The cleanup puts everything back.
  // Real life: you scroll the long list and the page underneath stays still.
  useEffect(() => {
    if (!open) return undefined;
    const before = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = before;
      window.removeEventListener('keydown', onKey);
    };
  }, [open, onClose]);

  // Close when the page changes (after tapping a row). pathname is the dependency, so it runs once per page.
  useEffect(() => { onClose(); }, [pathname]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!open) return null;
  const lit = activeHref(pathname, NAV_ITEMS);

  return (
    <div className="fixed inset-0 z-50 md:hidden" role="dialog" aria-modal="true" aria-label="More pages">
      {/* The dark backdrop: tap it to close. */}
      <button type="button" aria-label="Close" onClick={onClose} className="absolute inset-0 bg-black/40" />
      {/* The panel: slides up from the bottom, leaves room for the bar underneath it (bottom-[60px]). */}
      <div className="absolute inset-x-0 bottom-[60px] max-h-[75vh] overflow-y-auto rounded-t-2xl bg-white px-4 pb-4 pt-2 shadow-lg">
        <div className="mx-auto mb-2 h-1 w-9 rounded-full bg-gray-300" aria-hidden="true" />

        {/* The orange setup button, only while setup is not finished or when the owner wants to revisit it. */}
        {setupNav && (
          <Link href={setupNav.href} onClick={onClose} className={`mb-2 flex items-center justify-between rounded-lg border px-3 py-2.5 text-sm font-semibold ${setupNav.complete ? 'border-gray-200 text-gray-600' : 'border-brand-orange text-brand-orange'}`}>
            <span className="flex items-center gap-2"><NavIcon name="rocket" />{setupNav.text}</span>
            <span className="text-xs">{setupNav.count}</span>
          </Link>
        )}

        {moreGroups(NAV_ITEMS).map((group) => (
          <div key={group.id}>
            <p className="px-1 pb-1 pt-3 text-[11px] font-semibold uppercase tracking-wide text-gray-400">{group.label}</p>
            {group.items.map((item) => {
              const row = 'flex min-h-[44px] items-center gap-3 border-t border-gray-100 px-1 text-sm';
              if (!item.ready) {
                return <div key={item.href} className={`${row} text-gray-300`}><NavIcon name={item.icon} />{item.label}<span className="ml-auto text-[10px] uppercase">soon</span></div>;
              }
              return (
                <Link key={item.href} href={item.href} onClick={onClose} className={`${row} ${item.href === lit ? 'font-semibold text-brand-orange' : 'text-brand-navy'}`}>
                  <NavIcon name={item.icon} />
                  <span>{item.label}</span>
                  {item.href === '/today' && <NavBadge text={todayBadge} light={false} />}
                </Link>
              );
            })}
          </div>
        ))}
      </div>
    </div>
  );
}
```

MoreSheet({ open, onClose, pathname, todayBadge, setupNav }) -> the sheet of every page that is not on the bottom bar.

## WHEN SOMETHING GOES WRONG / WHEN A TEST FAILS

Symptom: page behind scrolls. Cause: the scroll lock effect was removed. Symptom: sheet stays after tapping a link. Cause: the onClick={onClose} on each link was removed.

## If you only read this part

- **Why This File Exists:**   The More button needs somewhere to show every page that is not on the bottom bar. This is the sheet that slides up, grouped like the sidebar, with the Set up my shop button on top when setup is not finished.
- **What It Solves:**   Real life: Mama Achieng taps More, taps Costs, the sheet closes and the Costs page opens.
- **How To Use:**   Give it open and onClose from useDisclosure, plus the current pathname.

## UPDATE (Week 31 Day 5, phone bar colour and hover)

Rows are soft rounded buttons: orange tint on hover and a deeper tint while pressed; the page you are on is navy with an orange icon. The old row look is noted beside the code. Nothing else was removed.
