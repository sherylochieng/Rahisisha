# Navbar.js

**FILE:** `apps/web/src/components/site/Navbar.js` (Week 30 Day 3, Cleanup C3)

> The explanation at the top of the code file and this guide say the same thing.

## WHY THIS FILE EXISTS

The top bar of the public landing page: the logo, the Features / Services / About links, "Log in" and "Get started free". On a phone the links fold into a hamburger menu that slides open.

## WHY IMPORTANT

This is how a new shop owner first meets the product. The "Get started free" button is the front door to sign-up.

## DANGER

- It is a CLIENT file ('use client') because the hamburger needs state (open or closed). Keep it the only interactive part of the landing page.
- If you add a page to this bar, add it to the Footer too (components/site/Footer.js).

## RULES

1. Only for the public landing page. Owners use components/owner/Sidebar, admins use components/admin/AdminShell.
2. Links to sections use `/#features` style so they also work when you are on another page.
3. Tapping any mobile link closes the menu.

## WHERE USED

`app/page.js` (the landing page).

## HOW TO USE

```js
import Navbar from '../components/site/Navbar';
<Navbar />
```

## PIECE BY PIECE

```
menuOpen        = is the folded menu open? false (closed) by default.
sticky top-0    = the bar stays at the top of the screen while you scroll, like a shop sign.
hidden md:flex  = the links show on big screens only; phones get the hamburger.
three spans     = the hamburger icon; when open they turn into an X.
max-h animation = the menu slides open and shut without any height maths in JavaScript.
onClick close   = tapping a link closes the menu so it does not cover the page.
```


## ADDED (Week 30 Day 3, marketplace pages, batch 1): section links now point to /sell

The owner landing page moved from `/` to `/sell` (the marketplace home now owns `/`). So the three section links in this navbar changed from `/#features`, `/#services`, `/#about` to `/sell#features`, `/sell#services`, `/sell#about`, in both the desktop row and the phone menu. Nothing else changed. Real life: clicking Features on the landing page still scrolls to Features, instead of going to the marketplace home. The logo still points to `/`, which is now the marketplace.

## UPDATE (Week 31 Day 5, Become a seller revamp)

The top links now come from SITE_NAV (apps/web/src/lib/sellContent.js): Features, How it works, Plans, FAQ, Contact. The old links Features, Services and About are noted in a comment. The phone menu is taller so all links fit. Nothing else was removed.

## UPDATE (Week 31 Day 5, no hover shadow)

The Start button no longer gets a shadow on hover. It still lifts a little and darkens. Nothing else in this guide changed.

## UPDATE (Week 31 Day 5, one set of words)

The buttons now read **Sign in** and **Start free** (top bar and phone menu), the same words as the hero, the call to action strips and the phone bottom bar. Links and styling are unchanged. Nothing else in this guide changed.

## UPDATE (Week 31 Day 5, your logo)

RELATED: [BrandLogo.js](../../../../src/components/shared/BrandLogo.js) ([guide](../shared/BrandLogo.md)) · [brandLogo.js](../../../../src/lib/brandLogo.js) · [wiring test](../../../../tests/brandLogoWiring.test.mjs)

**What changed.** The orange R circle and written name is now your own logo, drawn by the shared BrandLogo component (lockup).

**LINE BY LINE (the new code).**

```jsx
<BrandLogo variant="lockup" height={38} priority className="transition-transform group-hover:scale-105" />
```

Reading it: `variant` chooses the picture for the background ('lockup' for white, 'tile' for navy), `height` is how tall it is in pixels (the width follows the real shape, so it is never stretched), `decorative` means the name is already written next to it so a screen reader does not say it twice, and `priority` loads the logo at once at the top of a page.

**Real life.** A seller opens /sell and sees your logo in the top bar, with the small hover pop kept.

**When something goes wrong.** Symptom: the logo does not pop on hover. Cause: the group class on the Link was removed.

**Reuse in another project.** Use the same component with your own logo files; only brandLogo.js and the PNGs change.

Nothing was removed from this guide by this update. The removed lines in the code were the old text brand or orange R circle that the logo replaces.
