# products/[id]/edit/page.js: the Edit product page (server page)

**FILE:** `apps/web/src/app/(authed)/products/[id]/edit/page.js`   **Updated in:** Week 30 Day 3, Batch 4c-3b (earlier guide did not exist; this one covers the whole page)

## 1. WHY THIS FILE EXISTS
Opens one product for editing: checks the id, loads the product, and (new) its saved sizes, then renders `ProductForm` in edit mode.

## 2-5. WHY IMPORTANT, DANGER, SOLVES, PRINCIPLE
The id in the address is untrusted: it is checked against a UUID pattern before any call, and a missing product becomes a 404. Data is loaded on the server (fast first paint, no spinner), the form is the only client part.

## 6. RULES
- Not a UUID: 404. Product not found for this shop: 404 (the API's tenant isolation means another shop's product is "not found", never shown).
- `key={product.id}` gives a fresh form per product so no old values linger.
- `?notice=sizes` shows an amber banner (the new product was added, but its sizes could not be saved). Any other value is ignored.

## 7-8. EXAMPLE, DECISIONS
She adds a dress with sizes and the sizes call fails: the form sends her here with the notice; the product is saved, she adds sizes in card 3 and presses Save changes.
Sizes, session and `searchParams` are fetched together with `Promise.all` (none depends on another). A missing sizes answer is fine: the form starts with an empty table.

## 9-11. WHERE USED, TRADEOFFS, HOW TO USE
Opened from the Products list "Edit" link. One extra request per page open (the sizes), accepted. Nothing to configure.

## 12. PIECE BY PIECE
`params` and `searchParams` are promises in Next 16 (awaited). `serverGetOptional` returns null instead of throwing on 404. `requireSession` gives `tenant.name`.

## ADDED IN FEATURE 3 (Week 30 Day 3): PHOTOS ON THE EDIT PAGE

- The page now also reads `/products/:id/photos` (in the same `Promise.all` as the sizes, so there is no extra waiting) and gives the form `photos={photosFromApi(photoData)}`.
- `?notice=` can now hold one or two words: `sizes`, `photos` or `photos,sizes`. A second amber note, "Your product was added, but its photos could not be saved...", shows for `photos`. The sizes note is unchanged.
- If the photos could not be read at all (`null`), the form falls back to the product's cover (`image_url`), so nothing looks lost.
