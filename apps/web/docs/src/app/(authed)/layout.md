# (authed)/layout.js

**FILE:** `apps/web/src/app/(authed)/layout.js` (Week 30 Day 3, Batch 4a-3: sidebar height)

## WHY THIS FILE EXISTS
The frame around every signed-in owner page: the blue sidebar on the left (on laptops), the mobile menu on phones, the welcome header and the page itself. It also checks the login (`requireSession`) before anything is drawn.

## WHY IMPORTANT
Every owner page sits inside it, so a change here shows everywhere: Dashboard, Inbox, Products, Orders, Wallet.

## DANGER
The sidebar must keep its full height on long pages. If the wrapper around it is not a flex box, the blue stops after one screen height and the page looks broken.

## WHAT IT SOLVES (this change)
The blue sidebar used to end after one screen height on a long page (for example a long Products list), as if floating. The wrapper changed from `md:block` to `md:flex`. The wrapper is stretched to the full page height by the row around it, and as a flex box it now passes that height on to the Sidebar. Nothing else in the file changed.

## SYSTEM DESIGN PRINCIPLE
Let the layout do the sizing: one flex row stretches all its children to the same height, so no pixel heights or scripts are needed.

## RULES
1. Keep `hidden md:flex` (phones get `MobileNav` instead of the sidebar).
2. Keep `min-w-0` on the right column so long content shrinks instead of widening the page.

## WHERE USED
Wraps every route under `app/(authed)/`.

## TRADEOFFS
+ One word, no JavaScript. - The menu items scroll away with a very long page (they are at the top of the blue). Making them stick would be a separate, optional change.

## HOW TO USE
Nothing to call. Open a long page on a laptop and scroll: the blue reaches the bottom.

## ADDED IN PRODUCTS PAGE STEP 2c (Week 30 Day 3)
The layout now draws `<BackToTopButton />` once, after the page area, so every owner page with a long list gets a Top button (it appears only after scrolling far down). Guide: [BackToTopButton](../../components/shared/BackToTopButton.md). Nothing removed.

## UPDATE (Week 30 Day 5, products page revamp, batch A)
The `<div className="hidden md:flex">` that holds the Sidebar now also has `bg-brand-navy`. The Sidebar became sticky (one screen tall), so this wrapper, which is as tall as the whole page, paints the navy behind it and the colour still reaches the bottom of a long page. See the Sidebar guide. Nothing else changed.

## UPDATE (Week 31 Day 1, the "Needs you today" page)
The layout now makes one small request, `serverGet('/today')`, and turns the answer into the sidebar badge with `navBadge()`. It has `.catch(() => null)` on purpose: if it fails, the menu shows no badge and the page the owner asked for still opens (test 3 in [todayLayout.test.md](../../../tests/todayLayout.test.md)). The text is passed to `<Sidebar todayBadge=...>` and `<MobileNav todayBadge=...>`. Tradeoff: this adds four small reads to every page load; the API caps and counts them cheaply. If it ever feels slow, the badge can move to a counts-only endpoint.

## UPDATE (Week 31 Day 2, Setup checklist)
The layout also asks `GET /setup` (a failed request is caught, so it only hides the line) and draws `<SetupLine />` under the header. See [SetupLine.md](../../components/owner/SetupLine.md). Nothing removed.

## UPDATE (Week 31 Day 2, Sidebar groups)
The one `GET /setup` answer now feeds the thin line AND the "Set up my shop" button in both menus (`setupNav` passed to `Sidebar` and `MobileNav`). Nothing removed.

## UPDATE (Week 31 Day 5, owner menu, Settings and page intros)

The phone top menu (MobileNav) is replaced by MobileBottomBar (apps/web/src/components/owner/MobileBottomBar.js); the old line is kept as a comment. PageIntro renders once at the top of main, a spacer keeps content above the bar, and the back-to-top button sits higher on phones. Nothing else was removed.

## UPDATE (Week 31 Day 5, start every page at the top)

Renders <ScrollToTop /> (apps/web/src/components/shared/ScrollToTop.js) once at the top of main, so tapping from page to page always starts at the top; Back and Forward keep your place. Nothing was removed.
