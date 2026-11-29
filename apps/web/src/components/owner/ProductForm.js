'use client';
// 'use client' — needed because a form reacts to typing and clicks and talks to
// the API from the browser. Server files cannot do that

// =============================================================================
// FILE: apps/web/src/components/owner/ProductForm.js
// =============================================================================
//
// ADDED (Week 30 Day 3, Batch 4c-4): the sizes card now shows a tap screen
//   One line changed in this file: <SizesTable ... productPrice={price} /> passes the product price
//   (the text in the Price box) so card 3 can say "Buyers pay KES 180" and "this product costs KES 160".
//   RELATED FILES (added):
//     - apps/web/src/components/owner/SizesTable.js ....... receives productPrice and shows the tap screen
//     - apps/web/src/components/owner/OptionsBuilder.js ... the tap screen
//     - apps/web/src/lib/optionsBuilder.js ................ its rules
//   Saving is unchanged: sizesToBody / saveVariants / the stale-409 handling work exactly as before.
//
// WHY THIS FILE EXISTS:
// - The owner needs a way to add a product: a name, a price, an optional code
//   (SKU), an optional description and a status
// - Week 30: and now ONE optional PHOTO. The owner taps "Choose photo", the photo
//   goes straight to Cloudinary, and only its web address is saved
// - Week 30 Day 3: the SAME form now also EDITS a product (issues #6 and #7).
//   Give it a `product` and it starts filled in and saves changes
//
// WHY IMPORTANT:
// - Without it the only way to add products is by hand in the database. A shop
//   cannot run on that
// - Without edit, a typo in a price can never be fixed from the app
//
// DANGER (if this file does not exist):
// - Products can only come from seed scripts, and the Products page stays empty
//
// WHAT IT SOLVES:
// - A friendly form with the problems shown next to the right box
// - Converts the typed price (shillings) into whole cents before sending
// - In edit mode, converts the stored cents back into shillings for the box
// - Photo: checks the file, uploads it, shows a preview, lets the owner remove
//   or replace it, and blocks Save while an upload is still running
//
// SYSTEM DESIGN PRINCIPLE: Check twice, trust once
// - The form checks first, only to give a fast, friendly answer. The API checks
//   again and is the one that decides. Never rely on the form alone
//
// RULES:
// - Money is sent as whole cents (priceCents), made by kesToCents. Never
//   multiply a decimal by 100 here
// - Money shown in a box comes from centsToKes (whole-number maths, no / 100)
// - All API calls go through lib/api.js (api.createProduct, api.updateProduct),
//   never fetch()
// - Empty optional boxes are LEFT OUT of the request. Sending "" for the SKU
//   would clash with the "one SKU per shop" rule in the database
// - The price must fit the database column (a 32-bit whole number of cents,
//   so a little under KES 21,474,836). Bigger prices are refused here
// - Never show a raw technical error. Messages come from lib/api.js (and, for
//   photos, from lib/uploadPhoto.js)
// - The photos (up to 3) are uploaded the moment they are chosen; Save only sends
//   their ADDRESSES, through their own call (api.savePhotos), and only when the
//   list CHANGED. The API keeps the product's cover (image_url) equal to the first
//   photo, so this form no longer sends imageUrl itself (Feature 3)
// - This form never decides WHICH shop the product belongs to. The API takes
//   the shop from the login cookie
//
// DECISIONS:
// 1. noValidate switches off the browser's own pop-ups so OUR messages appear
//    under each box (same as the signup form)
// 2. A duplicate SKU (409) is shown under the SKU box, where the fix is
// 3. After success we go back to /products and refresh, so the new product is
//    in the list right away
// 4. Status starts as "active" (on sale), because most owners add products to
//    sell them. Draft and archived are one click away
// 5. (Week 30) One form for both jobs. `product` empty = ADD, `product` given =
//    EDIT. Two forms would drift apart and every fix would be needed twice
//
// PRACTICAL EXAMPLE:
// - Amina types "Red dress", "1,500" and presses Add product. The API gets
//   { name: "Red dress", priceCents: 150000, status: "active" } and she lands
//   on the list with her new dress at the top
// - Later she opens the dress, changes the price to "1,200" and presses Save
//   changes. The API gets a PATCH with priceCents 120000, and the list shows it
//
// WHERE USED:
// - (authed)/products/new/page.js        (ADD mode)
// - (authed)/products/[id]/edit/page.js  (EDIT mode)
//
// TRADEOFFS:
// + No libraries, small, reuses FormError, SubmitButton and useFormState
// - One photo per product (a gallery is future work)
// - A photo chosen but then abandoned (form closed without saving) stays at
//   Cloudinary; a clean-up job is future work
// - Editing cannot CLEAR the SKU or the description. The API leaves a field
//   alone when it is not sent, and this form leaves empty boxes out (known limit)
//
// HOW TO USE:
//   import ProductForm from '../../../../components/owner/ProductForm';
//   <ProductForm />                      // add a new product
//   <ProductForm product={product} />    // edit an existing product

//
// =============================================================================
// UPDATED IN BATCH 4c-3b (Week 30 Day 3): THE NEW ADD / EDIT PRODUCT SCREEN
// =============================================================================
// Everything above is still true. The form was REBUILT around the approved design
// (mockup "1F" for computers, "Option B" for phones). What is new:
//
// WHY IT CHANGED
//   Owners can now count stock and sell things that come in sizes or colours. That needs a
//   table, a live preview and a clearer layout, and a phone needs a step-by-step version
//   because six cards on a small screen are a long scroll.
//
// WHAT IS NEW
//   - SIX NUMBERED CARDS (computer): 1 Photo, 2 About the product, 3 Sizes, colours and stock
//     (orange outline), 4 Who can see it and 5 How it will look (navy outlines, side by side),
//     6 a navy bottom card with Cancel and the orange Add product button.
//   - FIVE STEPS (phone): the SAME cards, one at a time, with a progress bar, Back and Next.
//     Next checks the current step. The last step shows the Add product button. Hidden cards
//     stay in the page, so nothing she typed is lost when she goes back.
//   - ONE STATE for both layouts. Every field lives in this component, so the live preview, both
//     layouts and the saving code always agree. (The old version read the boxes from the DOM on
//     submit; that cannot drive a live preview.)
//   - SIZES: card 3 (components/owner/SizesTable.js) edits the sizes; lib/sizesTable.js builds the
//     body and checks the typing. Sizes are saved by a SECOND call after the product
//     (api.saveVariants), because they have their own endpoint (Batch 4c-1).
//   - PREVIEW: card 5 (components/owner/ProductPreview.js). The product link and the Copy / Share
//     on WhatsApp buttons are shown disabled as "coming soon" (the product page arrives later).
//   - STATUS wording is friendlier ("Active (buyers can see it)"). The marketplace tick-box is
//     shown disabled as "coming soon" (the per-product marketplace switch is a later batch).
//   - New props: `variantSet` (the saved sizes, edit mode) and `shopName` (for the preview).
//
// THE SAVE ORDER (and why)
//   1. Save the product (create or update).
//   2. (Feature 3) Save the photos, only if the list changed.
//   3. Save the sizes, only if they changed.
//   If step 2 fails after a NEW product was created, the product exists but has no sizes. We then
//   open its Edit page with a notice, so the owner can add the sizes without re-typing anything.
//   If step 2 fails while EDITING, she stays on the form and sees the sizes message; her other
//   changes were already saved.
//   (Feature 3) The same idea for photos: after a NEW product, a failed photo save does not stop
//   the sizes (both are tried) and the Edit page opens with a notice (?notice=photos, or
//   ?notice=photos,sizes). While EDITING, a failed photo save keeps her on step 1 with the reason.
//
// STILL TRUE / UNCHANGED BEHAVIOUR (nothing removed)
//   Same checks and messages for name and price; money only through kesToCents / centsToKes;
//   empty optional boxes (SKU, description) left out of the request; categoryId sent
//   only when it CHANGED (photos now have their own call, see Feature 3 above); a duplicate SKU (409) shown under the SKU box; 400 details mapped to
//   the boxes; photo checked and uploaded at once; Add is blocked while a photo uploads; on
//   success go to /products and refresh.
//
// HOW TO USE (updated)
//   <ProductForm shopName={tenant.name} />                                  // add
//   <ProductForm product={product} variantSet={variantSet} shopName={tenant.name} />   // edit
//
// =============================================================================
// PIECE BY PIECE (the new parts, in the order they appear below)
//   STEPS / step           = THE PHONE'S PAGE NUMBER (1 to 5). A computer ignores it.
//   name, price, ...       = EVERY BOX'S CONTENT, kept here so the preview can read it live.
//   sizes / sizeErrors     = THE SIZES TABLE AND ITS PROBLEMS (see lib/sizesTable.js).
//   initialSizes           = A SNAPSHOT OF THE TABLE AS LOADED, to skip a save when nothing changed.
//   jumpToErrors()         = ON A PHONE, TAKE HER BACK TO THE STEP WHERE THE PROBLEM IS.
//   goNext()               = "NEXT": CHECK THIS STEP FIRST, THEN TURN THE PAGE.
//   handleSubmit()         = THE COUNTER: check everything, save the product, then the sizes.
//   AddButton              = THE ORANGE BUTTON WITH NAVY TEXT FROM THE DESIGN (one definition, used twice).
// =============================================================================
// =============================================================================


import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';

import { api } from '../../lib/api';
import { kesToCents } from '../../lib/kesToCents';
import { centsToKes } from '../../lib/centsToKes';
import { useFormState } from '../../hooks/useFormState';
import {
  sizesFromApi,
  sizesToBody,
  validateSizes,
  serverErrorsToSizes,
  hasSizeErrors,
  previewStockNote,
  sameSizes,
} from '../../lib/sizesTable';
import { validateAbout, STEPS, STATUS_OPTIONS } from '../../lib/productFields';
import { photosToBody, photoErrorText, samePhotos } from '../../lib/photoRules';
import { photoUrl } from '../../lib/photoUrl';
import FormError from '../shared/FormError';
import { inputClass, FieldError } from '../shared/formParts';
import CategorySelect from './CategorySelect';
import FormCard from './FormCard';
import PhotoField from './PhotoField';
import SizesTable from './SizesTable';
import ProductPreview from './ProductPreview';

// No errors yet (the shape the sizes table expects).
const NO_SIZE_ERRORS = { rows: {} };

// The orange button with navy text from the approved design. Defined once, used in the bottom
// card (computers) and at the last step (phones), so the look can never differ between the two.
function AddButton({ busy, busyText, children, className = '' }) {
  return (
    <button
      type="submit"
      disabled={busy}
      aria-busy={busy}
      className={`min-h-[48px] rounded-lg bg-brand-orange px-8 text-base font-extrabold text-brand-navy transition-colors hover:bg-brand-orange-dark disabled:cursor-not-allowed disabled:opacity-60 ${className}`}
    >
      {busy ? busyText : children}
    </button>
  );
}

export default function ProductForm({ product = null, variantSet = null, shopName = '', photos: savedPhotos = [] }) {
  // Edit mode when a product was given, add mode otherwise.
  const isEdit = Boolean(product);
  const router = useRouter();

  // Shared "saving..." and error-banner behaviour (same hook as the other forms).
  const { error, loading, startSubmit, failSubmit } = useFormState();

  // Which phone step is showing (1 to 5). Ignored on a computer, where every card shows.
  const [step, setStep] = useState(1);

  // Problems per box, e.g. { name: 'Enter the product name.' }.
  const [fieldErrors, setFieldErrors] = useState({});

  // EVERY BOX LIVES IN STATE (so the preview can show it live). Starting values: the saved
  // product when editing, empty when adding. Status starts "active", as before.
  const [name, setName] = useState(product?.name ?? '');
  const [description, setDescription] = useState(product?.description ?? '');
  const [price, setPrice] = useState(isEdit ? centsToKes(product.price_cents) : '');
  const [sku, setSku] = useState(product?.sku ?? '');
  const [status, setStatus] = useState(product?.status ?? 'active');

  // Category: we remember the starting value so we only send it when it CHANGED.
  const originalCategoryId = product?.category_id ?? '';
  const [categoryId, setCategoryId] = useState(originalCategoryId);

  // Photo: same idea. `uploading` blocks the Add button while a photo is on its way.
  // (Feature 3) The photo list: up to 3 addresses, first = cover. If the list could not be
  // loaded (or an old product only has its cover), fall back to the cover so the owner still
  // sees her photo and nothing is lost.
  const [initialPhotos] = useState(() =>
    savedPhotos.length > 0 ? savedPhotos : product?.image_url ? [product.image_url] : []
  );
  const [photos, setPhotos] = useState(initialPhotos);
  const [uploading, setUploading] = useState(false);
  const [photoError, setPhotoError] = useState('');

  // The sizes table. `initialSizes` is the table as it was loaded: comparing against it tells
  // us whether the owner changed anything (no change = no second call, no stale conflicts).
  const [initialSizes] = useState(() => sizesFromApi(variantSet));
  const [sizes, setSizes] = useState(initialSizes);
  const [sizeErrors, setSizeErrors] = useState(NO_SIZE_ERRORS);

  // Values the preview needs (calculated here so the preview itself stays simple).
  const priceCents = kesToCents(price);                // null while the price is not valid yet
  const stockNote = previewStockNote(sizes);           // "Only 2 left in L", "Sold out" or null

  // Phone only: take her back to the first step that has a problem.
  function jumpToErrors({ about, sizesBad }) {
    if (Object.keys(about).length > 0) setStep(2);
    else if (sizesBad) setStep(3);
    if (typeof window !== 'undefined') window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  // "Next" on a phone: check THIS step; only turn the page when it is fine.
  function goNext() {
    if (step === 2) {
      const about = validateAbout({ name, price });
      setFieldErrors(about);
      if (Object.keys(about).length > 0) return;
    }
    if (step === 3) {
      const check = validateSizes(sizes);
      setSizeErrors(check.errors);
      if (!check.ok) return;
    }
    setStep((s) => Math.min(STEPS.length, s + 1));
    if (typeof window !== 'undefined') window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function goBack() {
    setStep((s) => Math.max(1, s - 1));
    if (typeof window !== 'undefined') window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  // The sizes call failed. Show the problem where the owner can fix it.
  function showSizesFailure(err) {
    if (err.status === 400 && err.details) {
      const mapped = serverErrorsToSizes(err.details, sizes);
      if (hasSizeErrors(mapped)) {
        setSizeErrors(mapped);
        failSubmit('Please fix the highlighted fields.');
        jumpToErrors({ about: {}, sizesBad: true });
        return;
      }
    }
    if (err.status === 409 && err.code === 'duplicate') {
      setSizeErrors({ rows: {}, general: 'Two rows are the same choice. Change one of them and try again.' });
      failSubmit('Please fix the highlighted fields.');
      jumpToErrors({ about: {}, sizesBad: true });
      return;
    }
    if (err.status === 409 && err.code === 'stale') {
      failSubmit(
        'These sizes were changed somewhere else (maybe on another phone or tab). Reload this page to see the latest, then try again.'
      );
      return;
    }
    failSubmit(err.message || 'Could not save the sizes. Please try again.');
  }

  async function handleSubmit(e) {
    e.preventDefault();
    startSubmit();
    setFieldErrors({});
    setSizeErrors(NO_SIZE_ERRORS);

    // CHECK 1: the plain boxes and the sizes table (fast and friendly; the API checks again).
    const about = validateAbout({ name, price });
    const sizeCheck = validateSizes(sizes);
    if (Object.keys(about).length > 0 || !sizeCheck.ok) {
      setFieldErrors(about);
      setSizeErrors(sizeCheck.errors);
      failSubmit('Please fix the highlighted fields.');
      jumpToErrors({ about, sizesBad: !sizeCheck.ok });
      return;
    }

    // BUILD THE PRODUCT BODY. Empty optional boxes are left out; photo and category are sent only
    // when they changed (see the RULES in the header).
    const body = { name: name.trim(), priceCents, status };
    if (sku.trim()) body.sku = sku.trim();
    if (description.trim()) body.description = description.trim();
    // (Feature 3) Photos are saved by their own call further down, not in this body.
    if (categoryId !== originalCategoryId) body.categoryId = categoryId || null;

    // STEP 1 OF SAVING: the product itself.
    let productId = product?.id;
    try {
      if (isEdit) {
        await api.updateProduct(productId, body);
      } else {
        const created = await api.createProduct(body);
        productId = created.data.id;
      }
    } catch (err) {
      // A duplicate SKU (409) belongs under the SKU box.
      if (err.status === 409) {
        setFieldErrors({ sku: 'You already have a product with this SKU. Use a different one.' });
        failSubmit('Please fix the highlighted fields.');
        setStep(2);
        return;
      }
      // The API named the boxes that are wrong (400): show the message beside each.
      if (err.status === 400 && err.details) {
        const found = {};
        if (err.details.name) found.name = 'Enter the product name.';
        if (err.details.priceCents) found.price = 'Enter a price like 350 or 350.50.';
        if (err.details.status) found.status = 'Choose a status from the list.';
        if (err.details.categoryId) found.categoryId = 'Choose a category from the list.';
        if (Object.keys(found).length > 0) {
          setFieldErrors(found);
          failSubmit('Please fix the highlighted fields.');
          setStep(found.status ? 4 : 2);   // Status is on step 4; every other box is on step 2
          return;
        }
      }
      failSubmit(err.message || 'Could not save the product. Please try again.');
      return;
    }

    // STEP 2 OF SAVING: the sizes, but only when they are worth a call.
    //   Edit: only if the owner changed them.  Add: only if she entered any.
    // (Feature 3) Photos: saved after the product, only if the list changed. After a NEW product a
    // failure is remembered (photosFailed) and the sizes are still tried, so nothing typed is lost;
    // while EDITING the owner stays on step 1 and sees the reason.
    let photosFailed = false;
    const needPhotosCall = isEdit ? !samePhotos(photos, initialPhotos) : photos.length > 0;
    if (needPhotosCall) {
      try {
        await api.savePhotos(productId, photosToBody(photos));
      } catch (err) {
        if (!isEdit) {
          photosFailed = true;
        } else {
          setPhotoError(photoErrorText(err));
          failSubmit('Please fix the highlighted fields.');
          setStep(1);
          return;
        }
      }
    }

    const sizesBody = sizesToBody(sizes);
    const needSizesCall = isEdit ? !sameSizes(sizes, initialSizes) : sizesBody.variants.length > 0;

    if (needSizesCall) {
      try {
        await api.saveVariants(productId, sizesBody);
      } catch (err) {
        if (!isEdit) {
          // The product exists now, so never leave her on an "Add" form (pressing Add again
          // would create a second copy). Open it for editing with a notice instead.
          router.push(`/products/${productId}/edit?notice=${photosFailed ? 'photos,sizes' : 'sizes'}`);
          router.refresh();
          return;
        }
        showSizesFailure(err);
        return;
      }
    }

    // (Feature 3) A new product whose photos could not be saved: open it for editing with a notice.
    if (photosFailed) {
      router.push(`/products/${productId}/edit?notice=photos`);
      router.refresh();
      return;
    }

    // DONE: back to the list, refreshed so the change shows at once.
    router.push('/products');
    router.refresh();
  }

  const busy = loading || uploading;
  const addLabel = isEdit ? 'Save changes' : 'Add product';

  return (
    <form onSubmit={handleSubmit} noValidate className="max-w-[980px]">
      <FormError message={error} />

      {/* PHONE ONLY: where am I? "Step 3 of 5" and a progress bar */}
      <div className="mb-4 lg:hidden" aria-live="polite">
        <div className="mb-1.5 flex justify-between text-sm text-gray-600">
          <span>Step {step} of {STEPS.length}</span>
          <span className="font-semibold text-brand-navy">{STEPS[step - 1].title}</span>
        </div>
        <div className="h-2 overflow-hidden rounded bg-gray-200">
          <div className="h-2 bg-brand-orange" style={{ width: `${(step / STEPS.length) * 100}%` }} />
        </div>
      </div>

      <div className="flex flex-col gap-5">
        {/* CARD 1: PHOTO */}
        <FormCard number={1} title="Photos" showOnPhone={step === 1}>
          <PhotoField
            photos={photos}
            onChange={(list) => { setPhotos(list); setPhotoError(''); }}
            disabled={loading}
            error={photoError}
            onBusyChange={setUploading}
          />
        </FormCard>

        {/* CARD 2: ABOUT THE PRODUCT */}
        <FormCard number={2} title="About the product" showOnPhone={step === 2}>
          <div className="flex flex-col gap-4">
            <div>
              <label htmlFor="name" className="mb-1.5 block text-sm font-semibold text-gray-800">
                Product name
              </label>
              <input
                id="name"
                name="name"
                type="text"
                required
                maxLength={200}
                value={name}
                onChange={(e) => setName(e.target.value)}
                disabled={loading}
                aria-invalid={fieldErrors.name ? 'true' : 'false'}
                aria-describedby={fieldErrors.name ? 'name-error' : undefined}
                className={inputClass(fieldErrors.name)}
                placeholder="Ankara wrap dress"
              />
              <FieldError id="name-error" message={fieldErrors.name} />
            </div>

            <div>
              <label htmlFor="description" className="mb-1.5 block text-sm font-semibold text-gray-800">
                Description <span className="font-normal text-gray-600">(optional)</span>
              </label>
              <textarea
                id="description"
                name="description"
                rows={3}
                maxLength={1000}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                disabled={loading}
                className={inputClass(false)}
                placeholder="A short note customers will read"
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="price" className="mb-1.5 block text-sm font-semibold text-gray-800">
                  Price in shillings (KES)
                </label>
                <input
                  id="price"
                  name="price"
                  type="text"
                  inputMode="decimal"
                  required
                  value={price}
                  onChange={(e) => setPrice(e.target.value)}
                  disabled={loading}
                  aria-invalid={fieldErrors.price ? 'true' : 'false'}
                  aria-describedby={fieldErrors.price ? 'price-error' : undefined}
                  className={inputClass(fieldErrors.price)}
                  placeholder="2800 or 2800.50"
                />
                <FieldError id="price-error" message={fieldErrors.price} />
              </div>

              {/* Category: its own component (Batch 4a-2), unchanged */}
              <CategorySelect
                value={categoryId}
                onChange={setCategoryId}
                disabled={loading}
                error={fieldErrors.categoryId}
              />
            </div>

            <div>
              <label htmlFor="sku" className="mb-1.5 block text-sm font-semibold text-gray-800">
                Your own code <span className="font-normal text-gray-600">(optional)</span>
              </label>
              <input
                id="sku"
                name="sku"
                type="text"
                maxLength={60}
                value={sku}
                onChange={(e) => setSku(e.target.value)}
                disabled={loading}
                aria-invalid={fieldErrors.sku ? 'true' : 'false'}
                aria-describedby={fieldErrors.sku ? 'sku-error' : undefined}
                className={inputClass(fieldErrors.sku)}
                placeholder="For example AW-001"
              />
              <p className="mt-1 text-sm text-gray-600">
                A short code you use to find this product (called SKU). Each code can be used once in your shop.
                Skip it if you do not use codes.
              </p>
              <FieldError id="sku-error" message={fieldErrors.sku} />
            </div>
          </div>
        </FormCard>

        {/* CARD 3: SIZES, COLOURS AND STOCK (orange outline) */}
        <FormCard number={3} title="Sizes, colours and stock" tone="orange" showOnPhone={step === 3}>
          <SizesTable sizes={sizes} onChange={setSizes} errors={sizeErrors} productPrice={price} disabled={loading} />
        </FormCard>

        {/* CARDS 4 AND 5: side by side on a computer. `contents` makes this wrapper vanish on a
            phone, so each card is a direct child of the column above and only the current step shows. */}
        <div className="contents lg:flex lg:items-stretch lg:gap-5">
          {/* CARD 4: WHO CAN SEE IT (navy outline) */}
          <FormCard number={4} title="Who can see it" tone="navy" showOnPhone={step === 4} className="lg:flex-1">
            <label htmlFor="status" className="mb-1.5 block text-sm font-semibold text-gray-800">
              Status
            </label>
            <select
              id="status"
              name="status"
              value={status}
              onChange={(e) => setStatus(e.target.value)}
              disabled={loading}
              aria-invalid={fieldErrors.status ? 'true' : 'false'}
              aria-describedby={fieldErrors.status ? 'status-error' : undefined}
              className={inputClass(fieldErrors.status)}
            >
              {STATUS_OPTIONS.map((o) => (
                <option key={o.value} value={o.value}>{o.label}</option>
              ))}
            </select>
            <FieldError id="status-error" message={fieldErrors.status} />
            <p className="mb-4 mt-1.5 text-sm text-gray-600">Choose Draft if you are not ready yet.</p>

            <p className="text-sm font-semibold text-gray-800">Show it on</p>
            {/* On my shop: follows the Status. Shown ticked for Active, and not changeable here. */}
            <label className="flex min-h-[36px] items-center gap-2.5 text-sm font-semibold text-gray-800">
              <input type="checkbox" checked={status === 'active'} disabled readOnly className="h-[18px] w-[18px]" />
              On my shop
            </label>
            {/* Marketplace: switched off until the marketplace batch. Honest, not hidden. */}
            <label className="flex min-h-[36px] items-center gap-2.5 text-sm font-semibold text-gray-500">
              <input type="checkbox" checked={false} disabled readOnly className="h-[18px] w-[18px]" />
              On the Rahisisha Biashara marketplace
              <span className="rounded bg-gray-100 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-gray-600">
                Coming soon
              </span>
            </label>
            <p className="mt-2 text-sm leading-relaxed text-gray-600">
              The marketplace needs a photo, a price, a category and some stock, and your shop must be switched on
              for it in Shop profile.
            </p>
          </FormCard>

          {/* CARD 5: HOW IT WILL LOOK (navy outline) */}
          <FormCard number={5} title="How it will look" tone="navy" showOnPhone={step === 5} className="lg:flex-1">
            <ProductPreview
              name={name}
              priceCents={priceCents}
              imageUrl={photoUrl(photos[0], 'card')}
              shopName={shopName}
              stockNote={stockNote}
            />
          </FormCard>
        </div>
      </div>

      {/* PHONE ONLY: Back / Next, and the Add button at the last step */}
      <div className="mt-5 flex gap-3 lg:hidden">
        {step > 1 && (
          <button
            type="button"
            onClick={goBack}
            disabled={loading}
            className="min-h-[48px] flex-1 rounded-lg border border-gray-300 bg-white text-base font-semibold text-gray-800"
          >
            Back
          </button>
        )}
        {step < STEPS.length ? (
          <button
            type="button"
            onClick={goNext}
            className="min-h-[48px] flex-[2] rounded-lg bg-brand-orange text-base font-bold text-brand-navy hover:bg-brand-orange-dark"
          >
            Next
          </button>
        ) : (
          <AddButton busy={busy} busyText={uploading ? 'Uploading photo...' : 'Saving...'} className="flex-[2] px-4">
            {addLabel}
          </AddButton>
        )}
      </div>

      {/* COMPUTER ONLY: CARD 6, the navy bottom card with Cancel and the Add button */}
      <div className="mt-5 hidden flex-wrap items-center justify-between gap-4 rounded-xl bg-brand-navy px-6 py-5 shadow-lg lg:flex">
        <div className="max-w-lg">
          <h2 className="mb-1 font-display text-[17px] font-bold text-white">
            6. {isEdit ? 'Save your changes' : 'Add your product'}
          </h2>
          <p className="text-sm leading-relaxed text-white">
            Check the card above. Happy with how it looks? Press <strong>{addLabel}</strong>. You can change it again any time.
          </p>
        </div>
        <div className="flex gap-3">
          <Link
            href="/products"
            className="inline-flex min-h-[48px] items-center rounded-lg border border-white/80 px-5 text-[15px] font-semibold text-white hover:bg-white/10"
          >
            Cancel
          </Link>
          <AddButton busy={busy} busyText={uploading ? 'Uploading photo...' : 'Saving...'}>
            {addLabel}
          </AddButton>
        </div>
      </div>
    </form>
  );
}
