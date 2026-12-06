# ProductForm.js: Add A Product

**File:** `apps/web/src/components/owner/ProductForm.js`
**Doc:** `apps/web/docs/src/components/owner/ProductForm.md`
**Added:** Week 29 Day 4 follow-up

---

## WHY THIS FILE EXISTS

A form with name, price in KES, optional SKU, optional description and status. It sends the new product to the API.

## WHY IMPORTANT

Without it the only way to add a product is by hand in the database. A shop cannot run on that.

## DANGER

- Money is sent as whole cents made by `kesToCents`. Never multiply a decimal by 100 here.
- All API calls go through `lib/api.js` (`api.createProduct`), never `fetch()`.
- Empty optional boxes are left out of the request. An empty SKU sent as `""` would clash with the one-SKU-per-shop rule.
- The price must fit the database column (32-bit, so under about KES 21,474,836).
- The form never decides which shop the product belongs to. The API reads that from the login cookie.

## WHAT IT SOLVES

Friendly checks first, then the API's answer decides: the form checks only to be fast and kind, and the API is the one that says yes or no.

## SYSTEM DESIGN PRINCIPLE

Check twice, trust once.

## RULES

- `noValidate` so our messages replace the browser's pop-ups.
- A duplicate SKU (409) shows under the SKU box.
- A 400 with `details` points at the wrong box.
- After success it goes to `/products` and refreshes the list.
- Status starts as "active".

## PRACTICAL EXAMPLE

Amina types `Red dress` and `1,500`. The API gets `{ name: 'Red dress', priceCents: 150000, status: 'active' }` and she lands on the list with the dress in it.

## TRADEOFFS

+ No libraries, reuses `FormError`, `SubmitButton` and `useFormState`. - No images, edit or delete yet.

## PIECE BY PIECE (simple words, real-life examples)

### MAX_PRICE_CENTS

The biggest number the database column can hold. Real life: a till that shows 8 digits cannot ring a 9-digit sale.

### FieldError and inputClass

The red note under a box and the shared look of every box.

### handleSubmit

Reads the boxes by name, checks them, builds the request and sends it.

### The body

`sku` and `description` are added only when typed.

### The 409 and 400 branches

A duplicate SKU or a field the API disliked is shown next to the right box.

### router.push and refresh

Go back to the list and re-read it so the new product appears.

---

*Written by AI at Sheryl's request (declared in `AI_AUDIT_week_29_day4.md`, follow-up section). Last updated 18 November 2026.*

## ADDED IN BATCH 4a-2 (Week 30 Day 3): CATEGORY DROPDOWN

- A "Category (optional)" dropdown sits between Status and Photo. It is its own file, `CategorySelect.js`, which gets the aisles from `useCategories()`; ProductForm only holds the chosen value and sends it.
- `inputClass` and `FieldError` moved, unchanged, to `components/shared/formParts.js` so ProductForm and CategorySelect share one copy (the only lines removed from ProductForm).
- `categoryId` is kept in state (not read from the form), so the right aisle stays selected when the list arrives after the page opens.
- Sent only when it changed: an id sets it, `null` removes it. A price-only edit never touches the aisle (matches the API's keep / set / clear rule).
- A 400 with `details.categoryId` shows "Choose a category from the list." under the box.
- If the list cannot load, the dropdown offers only "No category" and saving still works.
- Nothing removed from the earlier guide text.

## ADDED IN BATCH 4a-3 (Week 30 Day 3): FIELD ORDER

The form now starts with **Photo**, then **Category**, then Name, Price, SKU, Description and Status. Reason: a photo takes a few seconds to upload, and the form lets you keep typing meanwhile, so the upload runs while you fill in the rest. Only the order of the blocks changed. Nothing removed.

---

## ADDED IN BATCH 4c-3b (Week 30 Day 3): THE NEW ADD / EDIT PRODUCT SCREEN

**What changed:** the form was rebuilt as numbered cards: 1 Photo, 2 About the product, 3 Sizes and stock, 4 Who can see it, 5 Check and add (with the live preview), and a bottom action card (laptop only). On a phone it is a 5-step wizard ("Step N of 5", Back / Next, last button "Add product" or "Save changes"). The old header comment and every earlier field (name, description, price, SKU, category, status, photo) are kept; the 4a-2 and 4a-3 sections above still apply.

**New props:** `product` (edit mode), `variantSet` (the saved sizes from `GET /v1/products/:id/variants`, or null), `shopName` (for the preview).

**State:** every box now lives in React state (not read from the form on submit) so the preview updates as she types and phone steps keep their values.

**Save order (the important rule):**
1. Check the About box and the sizes table (`validateAbout`, `validateSizes`). On problems: show them, jump (phone) to the step that holds the first one, **send nothing**.
2. Send the product (POST when adding, PATCH when editing).
3. Then send the sizes with `api.saveVariants`, **only if needed**: edit: `!sameSizes(sizes, initialSizes)`; add: there is at least one row to send. A name-only edit makes one request.
4. Success goes to `/products`.

**Failure cases:**
- Sizes fail after a NEW product was created: the product exists, so we go to `/products/:id/edit?notice=sizes` (the page shows an amber note). Never leave her on the Add page where a second tap would create a duplicate product.
- Edit, sizes fail: stay on the page and show it: 400 puts messages on the exact row boxes (`serverErrorsToSizes`), 409 `duplicate` marks the repeated row, 409 `stale` says someone changed the sizes meanwhile and asks her to refresh. The error is told apart by `err.code` (see `lib/api.js`).

**Rules of thumb for the future:** rules belong in `lib/sizesTable.js` / `lib/productFields.js`, drawing in the card components, and this file only joins them (state, step, save order).

**Verified in a fake browser before delivery:** live preview text, add with no sizes (one POST), add with sizes (POST then PUT with correct body), sizes failure redirect, blank-size blocked with no network call, edit prefilled, edit with untouched sizes (PATCH only), stale conflict message. 15 of 15 passed.

**Removed:** the old one-column layout and the in-file photo code (moved unchanged in behaviour to `PhotoField.js`). No field, rule or message was dropped.

## ADDED IN FEATURE 3 (Week 30 Day 3): UP TO THREE PHOTOS

**What changed**
- The form keeps a **list** of photo addresses (`photos`, first = cover) instead of one `imageUrl`. It starts from the `photos` prop (the edit page loads them); if that list could not be loaded, an old product's `image_url` is used so the owner still sees her photo and nothing is lost.
- Card 1 is now called "Photos" and uses `PhotoField` with `photos` / `onChange(list)`.
- The preview card shows the cover as a resized copy: `photoUrl(photos[0], 'card')`.
- The product body no longer carries `imageUrl`. The API keeps the cover (`image_url`) equal to the first photo.

**New save order:** 1. the product (create or update); 2. the photos through `api.savePhotos`, **only if the list changed** (`samePhotos`); 3. the sizes, only if they changed.

**Failure cases**
- After a NEW product, a failed photo save is remembered and the sizes are **still tried** (nothing typed is lost). The owner is sent to `/products/:id/edit?notice=photos`, or `?notice=photos,sizes` if both failed, or `?notice=sizes` as before.
- While EDITING, a failed photo save keeps the owner on step 1 with a plain reason from `photoErrorText` ("You can add up to 3 photos...", "One of the photos could not be used...").

**Removed:** the single `imageUrl` state, sending `imageUrl` in the product body, and the "imageUrl refused" branch (nothing sends `imageUrl` any more). No other field, rule or message was dropped.

**Verified in a fake browser before delivery (30 checks):** the box shows "Choose photos" and "0 of 3"; a full board hides the add button; the cover label and Make cover buttons; Make cover and Remove change the list; two files upload one after another and both are kept; extra files beyond the free hooks are reported; wrong type and over 5 MB are refused before any upload; add with photos (POST then PUT in order, no `imageUrl`); add without photos (no photo call); add where photos fail (Edit with `?notice=photos`); edit with unchanged photos (PATCH only); edit after Make cover (PUT with the new order); edit where the API refuses a photo (stays with a reason); photos fail but sizes still saved; both fail (`?notice=photos,sizes`); an old product with only a cover still shows it and saving does not call the photo API.

---

## ADDED (Week 30 Day 3, Batch 4c-4): the price is passed to the sizes card

**RELATED FILES (added):** [SizesTable.js](../../../../src/components/owner/SizesTable.js) ([guide](SizesTable.md)), [OptionsBuilder.js](../../../../src/components/owner/OptionsBuilder.js) ([guide](OptionsBuilder.md)), [optionsBuilder.js](../../../../src/lib/optionsBuilder.js) ([guide](../../lib/optionsBuilder.md)).

**One change:** `<SizesTable ... productPrice={price} />`. `price` is the text in the Price box. The sizes card uses it to say "This product costs KES 160" and "Buyers pay KES 180". Saving is untouched: `sizesToBody`, the variants call and the stale-409 handling work exactly as before.

**WHEN SOMETHING GOES WRONG (added):** "Buyers pay KES ?" on a row means the Price box is empty or not a price yet; type the product price first.

---

## UPDATE (Week 30 Day 5, Product form revamp): one step at a time, tracker, switches, checklist

**RELATED FILES (added):** [ProductStepTracker.js](../../../../src/components/owner/ProductStepTracker.js) · [ProductFormBar.js](../../../../src/components/owner/ProductFormBar.js) · [VisibilitySwitches.js](../../../../src/components/owner/VisibilitySwitches.js) · [ReadyChecklist.js](../../../../src/components/owner/ReadyChecklist.js) · [SizeNudge.js](../../../../src/components/owner/SizeNudge.js) · [productSteps.js](../../../../src/lib/productSteps.js) · [productVisibility.js](../../../../src/lib/productVisibility.js) · [stockNudge.js](../../../../src/lib/stockNudge.js) · [readyChecklist.js](../../../../src/lib/readyChecklist.js)

### What changed
- The form now matches the Products and Orders pages: a pinned **tracker** at the top, one card open at a time on every screen (the others fold into one line), a pinned **bottom bar** (Cancel, Back, Next / Add product).
- **New state:** `listInMarketplace` (the marketplace switch), `furthest` (highest step reached, for ticks and red marks), `stockAnswered` (Question 1 of the stock card; always true when editing), `nudge` (the answer to "Is this one really just one thing?"), `stockError`.
- **Derived values** (all decided in lib files): `categoryName`, `nameOk`, `priceOk`, `sizesOk`, `hasStock`, `nudgeIsPending`, `problems`, `dots`, `needs`, `checklist`, `firstBad`.
- **goTo(n):** one function for the tracker, folded cards, Fix buttons and Next. It remembers `furthest` and scrolls to the top.
- **goNext():** on step 3 it now also requires Question 1 to be answered and any pending nudge to be confirmed.
- **handleSubmit():** (a) when adding, Enter on an earlier step acts like Next; (b) blocks saving until the stock question is answered; (c) sends `listInMarketplace` together with `status` in the same save. **Saving order and every other rule are unchanged.**
- **Card 3** is titled "Add stock" and passes `answered`, `onAnswer`, `answerError`, `nudgeOpen`, `onNudgeYes` to SizesTable. **Card 4** is two switches (VisibilitySwitches) with the Active/Draft badge. **Card 5** is the buyer preview beside the Ready to add? checklist.

### What was removed on purpose (and why)
The phone-only progress bar and Back/Next row, the navy "6. Add your product" card, the side-by-side layout of cards 4 and 5, the Status drop-down and the disabled "Coming soon" marketplace tick-box. All replaced by the tracker, the bottom bar and the two switches. `Link` and `STATUS_OPTIONS` imports are now unused (left in place).

### WHEN SOMETHING GOES WRONG (new)
- **Add product does nothing on step 2:** by design when adding, Enter or the button moves to the next step; the Add button shows on step 5.
- **Marketplace switch does not stick after saving:** check the PATCH/POST body contains `listInMarketplace` and that the API returned `list_in_marketplace`; the API already supports it.
- **Dot stays orange though the price is empty:** `furthest` or `problems` is wrong; log `dots` in the form.
- **Cannot get past step 3:** Question 1 is unanswered, or the dress/shoes question is waiting for an answer.


---

## UPDATE (Week 30 Day 5, batch 2)

- Name, description and SKU are tidied on blur and again in the save body using [textTidy.js](../../../../src/lib/textTidy.js).
- Step 5 now shows the "Ready to add?" checklist on the LEFT and "How buyers see it" on the RIGHT (stacked on a phone, checklist first). Done with `md:order-1` / `md:order-2`, so the source order did not change.
Lines changed: the `body.name`, `body.sku`, `body.description` lines (`trim()` became the tidy functions, which also trim).


---

## UPDATE (Week 30 Day 5, smaller sizes)

The page looked too large, so sizes were reduced in this file only (colours, logic and layout unchanged): titles `text-lg` to `text-base`, extra-bold to bold, 2px borders to 1px, card padding `p-5` to `p-4`, and buttons `min-h` 44/48 down to 38/40 (bottom bar buttons are `text-sm`). If something looks too small again, raise it back in this one file; nothing else depends on these numbers.


---

## UPDATE (Week 30 Day 5, same page edges as Products)

The sticky bar now bleeds to the page edge exactly like the Products filter bar (`-mx-4 px-4 sm:-mx-8 sm:px-8`), and the form no longer has a 980px maximum width, so it is as wide as the Products and Orders pages.

## UPDATE (Week 30 Day 7, Batch C2: cost price per size)
The About card now draws `<CostPriceBox sizes={sizes} onChange={setSizes} price={price} disabled={loading} error={sizeErrors.productCost} />` under the price. It reuses the existing `sizes` state and `sizeErrors`, so the save code did not change: `validateSizes` checks the cost, `sizesToBody` sends it, and `serverErrorsToSizes` shows a server message under the box. See [CostPriceBox.md](CostPriceBox.md) and [costPrice.md](../../lib/costPrice.md). Real life: you type the cost once under the price and every size gets it.
