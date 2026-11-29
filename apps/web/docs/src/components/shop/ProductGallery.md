# ProductGallery.js: the big photo and the small thumbnails

**FILE:** `apps/web/src/components/shop/ProductGallery.js`   **Added in:** Week 30 Day 3, Feature 3b
**Tests:** 8 component checks in the sandbox (G1 to G8); the rules are in `productPage.test.mjs`

## 1. WHY THIS FILE EXISTS
It draws the photos of the product page: one BIG photo and, when there is more than one, small thumbnails under it. Tapping a thumbnail makes it the big photo.

## 2. WHY IMPORTANT
Shoppers decide with their eyes. A big clear photo sells; thumbnails let them check the back and the detail without leaving the page. On a phone with little data the thumbnails must be SMALL files.

## 3. DANGER
1. Loading the original 5 MB photo for a 60 px thumbnail wastes the shopper's data. We always ask Cloudinary for the right size (`photoUrl`).
2. A photo index outside the list would show nothing. `clampIndex` keeps it inside.
3. Never crop a seller's photo (cutting off the hem of a dress). `object-contain` shows the whole photo.

## 4. WHAT IT SOLVES
Props: `photos` (list of addresses, front first) and `name`. Shows a letter tile when there are no photos.

## 5. SYSTEM DESIGN PRINCIPLE
A thin shell over pure rules. Which photos and which index are decided in `lib/productPage.js`; this file only remembers WHICH photo is selected (its one piece of state) and draws.

## 6. RULES
1. Big photo is `photoUrl(url, 'medium')` (1000 px); thumbnails are `photoUrl(url, 'thumb')` (200 px).
2. One photo means no thumbnail strip.
3. Each thumbnail is a real `<button>` with a spoken label ("Show photo 2 of 3") and `aria-current` on the active one, so keyboards and screen readers work.
4. Plain `<img>` (the pictures live on Cloudinary).

## 7. PRACTICAL EXAMPLE
`<ProductGallery photos={galleryUrls(product)} name={product.name} />`

## 8. DECISIONS
- The cover (first photo) starts as the big one: the same picture the shopper tapped on the card.
- The big photo box is a fixed square so the page does not jump when another photo loads.

## 9. WHERE USED
`app/shop/[slug]/p/[id]/page.js`.

## 10. TRADEOFFS
+ Simple, fast, accessible. - No swipe or zoom yet; they can be added without changing the rules.

## 11. HOW TO USE
Import it in a page and pass the addresses. It needs no provider.

## PIECE BY PIECE (real life: the display table)
`active` is which photo is propped up at the front. `safe` is "if that photo is not on the table, show the first". The big `<img>` is the propped-up photo. The thumbnail buttons are the small photos in front; touching one props it up. The letter tile is the card with a first letter when there is no photo, so the box is never empty.
