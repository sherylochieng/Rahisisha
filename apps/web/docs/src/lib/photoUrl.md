# photoUrl.js: ask Cloudinary for a smaller copy of a photo

**FILE:** `apps/web/src/lib/photoUrl.js`   **Added in:** Week 30 Day 3, Feature 3 (product photos)
**Tests:** `apps/web/tests/photoUrl.test.mjs` (8 tests)

## 1. WHY THIS FILE EXISTS
Phones take big photos (3 to 5 MB). A small card on the shop list should not download all of that. Cloudinary can hand back a smaller copy if the address carries a short instruction. This file adds that instruction in one place, so every screen asks for the right size the same way.

## 2. WHY IMPORTANT
Many shoppers are on mobile data. A list of 24 products at 4 MB each would be about 100 MB; at about 60 KB each it is about 1.5 MB. Smaller photos mean faster pages, more sales and less data spent.

## 3. DANGER
1. We store the **original** address in the database and add the instruction only when we **show** the photo. Never save the resized address (the API would refuse it and the original would be lost).
2. Only Cloudinary-style addresses are changed. Any other address, or null, is returned as it is, so a strange or old value can never break a page.
3. The text is inserted right after `/image/upload/`. If Cloudinary ever changes its address shape, this is the one file (and its test) to update.

## 4. WHAT IT SOLVES
`photoUrl(url, size)` with three agreed sizes in `PHOTO_SIZES`: `thumb` (200 px wide, owner screens), `card` (600 px, shop and list cards), `medium` (1000 px, the product page).

## 5. SYSTEM DESIGN PRINCIPLE
**Resize at the edge**, not on our server: Cloudinary makes (and caches) the small copy the first time somebody asks. Our server does nothing.

## 6. RULES
1. Never crop here (`c_limit`, not `c_fill`): the screen decides the shape with CSS, so one address works for a square card and a tall product page.
2. `q_auto,f_auto`: Cloudinary picks the quality and the best file type (WebP or AVIF) for each phone.
3. Asking twice for the same size does not stack the instruction.

## 7. PRACTICAL EXAMPLE
`photoUrl('https://res.cloudinary.com/demo/image/upload/v1/rahisisha/abc/dress.jpg', 'card')` returns `https://res.cloudinary.com/demo/image/upload/c_limit,w_600,q_auto,f_auto/v1/rahisisha/abc/dress.jpg`.

## 8. DECISIONS
Three sizes only: more sizes mean more copies stored at Cloudinary and more to remember. Widths are about twice the on-screen size so photos stay sharp on high-density phone screens.

## 9. WHERE USED
`components/owner/PhotoField.js` (thumb), `components/owner/ProductForm.js` (the preview, card), `app/(authed)/products/page.js` (thumb). The public shop and the product page use it next.

## 10. TRADEOFFS
One line per photo on any screen. The first view of each size is a little slower (Cloudinary makes the copy); every view after is instant.

## 11. HOW TO USE
```jsx
import { photoUrl } from '../../lib/photoUrl';
<img src={photoUrl(product.image_url, 'card')} alt={product.name} />
```

## 12. PIECE BY PIECE
- `PHOTO_SIZES`: `c_limit` = shrink if bigger, never enlarge, never crop; `w_600` = at most 600 pixels wide; `q_auto` = pick a good quality; `f_auto` = pick the best file type this phone understands.
- Guard: not a string or empty means return it as given (a screen can call it with "no photo").
- Unknown size name: return the original address.
- `url.indexOf('/image/upload/')`: not found means it is not a Cloudinary address, leave it alone.
- Split the address into the part up to and including `/image/upload/` and the rest; if the rest already starts with this size's instruction, return as is; otherwise put the instruction between them.

## 13. REUSE IN FUTURE PROJECTS
Any image CDN with URL-based transformations (Cloudinary, Imgix, Cloudflare Images) works the same: keep the original in the database, build the display URL in one helper.
