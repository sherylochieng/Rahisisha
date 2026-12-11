# Footer.js

**FILE:** `apps/web/src/components/site/Footer.js` (Week 30 Day 3, Cleanup C3)

> The explanation at the top of the code file and this guide say the same thing.

## WHY THIS FILE EXISTS

The bottom of the public landing page: the brand blurb, Product links, Account links and the small print.

## WHY IMPORTANT

It gives visitors a second way to reach sign-up and log-in after they have read the whole page.

## DANGER

- If you rename or add a section on the landing page, update the links here and in Navbar, or one of them goes to nothing.

## RULES

1. A server component: no state and no clicks. Do not add 'use client' just for styling.
2. Public landing page only.

## WHERE USED

`app/page.js` (the landing page).

## HOW TO USE

```js
import Footer from '../components/site/Footer';
<Footer />
```

## PIECE BY PIECE

```
Column 1 = the brand and one sentence about what we do.
Column 2 = Product links (Features, Services, About) that jump to sections of the landing page.
Column 3 = Account links (Create account, Log in).
Bottom bar = the small print, built in Kenya.
```


## ADDED (Week 30 Day 3, marketplace pages, batch 1): section links now point to /sell

The footer's three section links changed from `/#features`, `/#services`, `/#about` to `/sell#features`, `/sell#services`, `/sell#about`, because the owner landing page moved to `/sell`. Nothing else changed.

## UPDATE (Week 31 Day 5, Become a seller revamp)

The Product links come from the same SITE_NAV list as the top bar. The blurb no longer says grow with AI (not built yet). The old links Features, Services and About are noted in a comment.

## UPDATE (Week 31 Day 5, your logo)

RELATED: [BrandLogo.js](../../../../src/components/shared/BrandLogo.js) ([guide](../shared/BrandLogo.md)) · [brandLogo.js](../../../../src/lib/brandLogo.js) · [wiring test](../../../../tests/brandLogoWiring.test.mjs)

**What changed.** The orange R circle is now your own logo, drawn by the shared BrandLogo component (tile).

**LINE BY LINE (the new code).**

```jsx
<BrandLogo variant="tile" height={28} decorative />
```

Reading it: `variant` chooses the picture for the background ('lockup' for white, 'tile' for navy), `height` is how tall it is in pixels (the width follows the real shape, so it is never stretched), `decorative` means the name is already written next to it so a screen reader does not say it twice, and `priority` loads the logo at once at the top of a page.

**Real life.** A visitor scrolls to the navy footer and sees your bag on a small white tile beside the name.

**When something goes wrong.** Symptom: the logo is invisible. Cause: lockup was used on navy; use tile.

**Reuse in another project.** Use the same component with your own logo files; only brandLogo.js and the PNGs change.

Nothing was removed from this guide by this update. The removed lines in the code were the old text brand or orange R circle that the logo replaces.
