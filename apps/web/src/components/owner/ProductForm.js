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
// UPDATED IN WEEK 30 DAY 5 (PRODUCT FORM REVAMP): ONE STEP AT A TIME, ON EVERY SCREEN
//   RELATED FILES (added): ProductStepTracker.js, ProductFormBar.js, VisibilitySwitches.js, ReadyChecklist.js, SizeNudge.js,
//   lib/productSteps.js, lib/productVisibility.js, lib/stockNudge.js, lib/readyChecklist.js (docs and tests for each).
//   WHAT IS NEW: the form now matches the Products and Orders pages.
//   - A pinned TRACKER at the top (orange ticks, red ! with words) and a pinned BOTTOM BAR (Cancel, Back, Next / Add product).
//   - One card open at a time on every screen; the others fold into one line (FormCard `state`).
//   - Card 3 asks Question 1 first with NOTHING chosen (stockAnswered). A dress or shoes answered "One kind only" gets the
//     sizes question (nudge). The sizes logic itself (SizesTable, OptionsBuilder, lib/sizesTable.js) is unchanged.
//   - Card 4 is two plain switches (shop link, marketplace) instead of a Status drop-down. `status` and the new
//     `listInMarketplace` are still sent in the same save (the API already accepts listInMarketplace).
//   - Card 5 is the buyer preview beside a "Ready to add?" checklist.
//   REMOVED ON PURPOSE: the old phone progress bar and Back/Next, the navy "6. Add your product" card (replaced by the
//   bar), the side-by-side cards 4 and 5, the disabled marketplace tick-box. SAVING IS UNCHANGED (same order and rules).
//   NEW BEHAVIOUR: pressing Enter inside a box on a step before the last moves to the next step instead of saving (add mode).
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


// =============================================================================
// UPDATE (Week 30 Day 7, Batch C2: cost price per size): the About card now draws <CostPriceBox> under the price: one optional, private
// "Cost price" box that fills every size and shows the profit per item. It reads and writes the same `sizes` state the save uses, so no new
// useState and no change to the save code. Per-size costs live in the size rows (OptionsBuilder / SizesTable). See CostPriceBox.js, costPrice.js.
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
// (Day 5, Product form revamp) the pure rules for the tracker, the two switches, the sizes question and the checklist
import { stepProblems, stepStates, summaryFor } from '../../lib/productSteps';
import { marketplaceNeeds, shopIsOn } from '../../lib/productVisibility';
import { nudgePending } from '../../lib/stockNudge';
import { readyChecklist } from '../../lib/readyChecklist';
import { sizesTotal } from '../../lib/sizesTable';
import { useCategories } from '../../hooks/useCategories';
import { photosToBody, photoErrorText, samePhotos } from '../../lib/photoRules';
import { photoUrl } from '../../lib/photoUrl';
import FormError from '../shared/FormError';
import { inputClass, FieldError } from '../shared/formParts';
import CategorySelect from './CategorySelect';
import FormCard from './FormCard';
import PhotoField from './PhotoField';
import SizesTable from './SizesTable';
import CostPriceBox from './CostPriceBox';   // (Week 30 Day 7, Batch C2) the one optional "Cost price" box
import ProductPreview from './ProductPreview';
import ProductStepTracker from './ProductStepTracker';
import ProductFormBar from './ProductFormBar';
import VisibilitySwitches, { StatusPill } from './VisibilitySwitches';
import ReadyChecklist from './ReadyChecklist';
import { tidyName, tidyDescription, tidySku } from '../../lib/textTidy.js';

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
      className={`min-h-[38px] rounded-lg bg-brand-orange px-6 text-sm font-bold text-brand-navy transition-colors hover:bg-brand-orange-dark disabled:cursor-not-allowed disabled:opacity-60 ${className}`}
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

  // (Day 5) The marketplace switch. Off by default; the API stores it as list_in_marketplace.
  const [listInMarketplace, setListInMarketplace] = useState(Boolean(product?.list_in_marketplace));
  // (Day 5) The highest step reached. Steps behind it get a tick or a red "!". Editing starts with every step visited.
  const [furthest, setFurthest] = useState(isEdit ? STEPS.length : 1);
  // (Day 5) Has the owner answered Question 1 of the stock card? Always true when editing an existing product.
  const [stockAnswered, setStockAnswered] = useState(isEdit);
  // (Day 5) The sizes question answer: 'yes' = "Yes, just one thing". null = not answered.
  const [nudge, setNudge] = useState(null);
  const [stockError, setStockError] = useState('');
  const { categories } = useCategories();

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

  // (Day 5) Everything the tracker, the cards and the checklist read. All decisions live in lib files.
  const categoryName = categories.find((c) => c.id === categoryId)?.name ?? '';
  const nameOk = name.trim().length > 0;
  const priceOk = priceCents !== null;
  const sizesOk = validateSizes(sizes).ok;
  const hasStock = sizesTotal(sizes) > 0;
  const nudgeIsPending = nudgePending({ stockAnswered, hasOptions: sizes.hasOptions, nudge, categoryName, productName: name });
  const problems = stepProblems({ name, price, stockAnswered, nudgePending: nudgeIsPending, sizesOk });
  const dots = stepStates({ current: step, furthest, problems });
  const needs = marketplaceNeeds({ photosCount: photos.length, priceOk, categoryId, hasStock });
  const checklist = readyChecklist({
    photosCount: photos.length, nameOk, priceOk, categoryId, categoryName, stockAnswered, nudgeIsPending, sizesOk, hasStock,
    shopOn: shopIsOn(status), marketplaceOn: listInMarketplace && shopIsOn(status),
  });
  const firstBad = dots.find((d) => d.state === 'problem');

  // (Day 5) Go to a step (from the tracker, a folded card, a Fix button or Next) and remember how far she got.
  function goTo(n) {
    setStep(n);
    setFurthest((f) => Math.max(f, n));
    if (typeof window !== 'undefined') window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  // Take her back to the first step that has a problem.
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
      // (Day 5) Question 1 must be answered, and a "dress with no sizes" must be confirmed, before moving on.
      if (!stockAnswered) {
        setStockError('Tap one of the two boxes first, so we know whether buyers choose a size.');
        return;
      }
      if (nudgeIsPending) return;
      const check = validateSizes(sizes);
      setSizeErrors(check.errors);
      if (!check.ok) return;
    }
    goTo(Math.min(STEPS.length, step + 1));
  }

  function goBack() {
    goTo(Math.max(1, step - 1));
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
    // (Day 5) Enter inside a box on an earlier step (adding) acts like Next, so a half-filled form is never saved by accident.
    if (!isEdit && step < STEPS.length) {
      goNext();
      return;
    }
    startSubmit();
    setFieldErrors({});
    setSizeErrors(NO_SIZE_ERRORS);

    // CHECK 1: the plain boxes and the sizes table (fast and friendly; the API checks again).
    const about = validateAbout({ name, price });
    const sizeCheck = validateSizes(sizes);
    // (Day 5) The stock question must be answered, and a sized-looking product must be confirmed.
    if (!stockAnswered || nudgeIsPending) {
      setStockError(!stockAnswered ? 'Tap one of the two boxes first, so we know whether buyers choose a size.' : '');
      failSubmit('Please answer the stock question in step 3.');
      setFurthest(STEPS.length);
      setStep(3);
      return;
    }
    if (Object.keys(about).length > 0 || !sizeCheck.ok) {
      setFurthest(STEPS.length);
      setFieldErrors(about);
      setSizeErrors(sizeCheck.errors);
      failSubmit('Please fix the highlighted fields.');
      jumpToErrors({ about, sizesBad: !sizeCheck.ok });
      return;
    }

    // BUILD THE PRODUCT BODY. Empty optional boxes are left out; photo and category are sent only
    // when they changed (see the RULES in the header).
    // (Day 5) listInMarketplace is sent too: the API saves it with the product (create and update).
    const body = { name: tidyName(name), priceCents, status, listInMarketplace: listInMarketplace && shopIsOn(status) };
    if (sku.trim()) body.sku = tidySku(sku);
    if (description.trim()) body.description = tidyDescription(description);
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

  // (Day 5) The props every card needs: its state (current, done, problem, todo), its folded one-line summary and how
  // to open it. Decisions come from lib/productSteps.js; this only gathers them.
  function cardProps(n) {
    const st = dots[n - 1].state;
    let summary = '';
    if (st === 'problem') summary = problems[n] ? problems[n].charAt(0).toUpperCase() + problems[n].slice(1) : '';
    else if (st === 'done') {
      summary = summaryFor(n, {
        photosCount: photos.length, name, price, categoryName, sizes, status, listInMarketplace: listInMarketplace && shopIsOn(status),
      });
    }
    return { state: st, summary, onOpen: () => goTo(n) };
  }

  return (
    <form onSubmit={handleSubmit} noValidate> {/* (Day 5) no max width: same full width as Products and Orders */}
      <FormError message={error} />

      {/* (Day 5) THE PINNED TRACKER: ticks for finished steps, a red ! (with words) for a step that needs fixing.
          It replaces the old phone-only progress bar and shows on every screen. */}
      <ProductStepTracker steps={dots} current={step} onGo={goTo} />

      <div className="mt-5 flex flex-col gap-4">
        {/* CARD 1: PHOTO */}
        <FormCard number={1} title="Photos" {...cardProps(1)}>
          <PhotoField
            photos={photos}
            onChange={(list) => { setPhotos(list); setPhotoError(''); }}
            disabled={loading}
            error={photoError}
            onBusyChange={setUploading}
          />
        </FormCard>

        {/* CARD 2: ABOUT THE PRODUCT */}
        <FormCard number={2} title="About the product" {...cardProps(2)}>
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
                onBlur={() => setName(tidyName(name))} // (Day 5) same capitals for every product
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
                onBlur={() => setDescription(tidyDescription(description))}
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

            {/* (Week 30 Day 7, Batch C2) COST PRICE: optional, private, fills every size; shows the profit per item. */}
            <CostPriceBox
              sizes={sizes}
              onChange={setSizes}
              price={price}
              disabled={loading}
              error={sizeErrors.productCost}
            />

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
                onBlur={() => setSku(tidySku(sku))}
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
        <FormCard number={3} title="Add stock" tone="orange" {...cardProps(3)}>
          <SizesTable
            sizes={sizes}
            onChange={setSizes}
            errors={sizeErrors}
            productPrice={price}
            disabled={loading}
            // (Day 5) Question 1 starts unanswered when adding; a dress answered "One kind only" gets the sizes question.
            answered={stockAnswered}
            onAnswer={() => { setStockAnswered(true); setStockError(''); }}
            answerError={stockError}
            nudgeOpen={nudgeIsPending}
            onNudgeYes={() => setNudge('yes')}
          />
        </FormCard>

        {/* CARD 4: WHO CAN SEE IT. (Day 5) Two plain switches replace the Status drop-down and the disabled tick-box.
            The old side-by-side layout of cards 4 and 5 is gone: one card is open at a time. */}
        <FormCard number={4} title="Who can see it" headerRight={<StatusPill status={status} />} {...cardProps(4)}>
          <VisibilitySwitches
            status={status}
            listInMarketplace={listInMarketplace}
            needs={needs}
            disabled={loading}
            onChange={(next) => { setStatus(next.status); setListInMarketplace(next.listInMarketplace); }}
          />
          {/* A server complaint about the status (400) still has somewhere to show. */}
          <FieldError id="status-error" message={fieldErrors.status} />
        </FormCard>

        {/* CARD 5: CHECK AND ADD. The buyer preview on the left, the "Ready to add?" checklist on the right. */}
        <FormCard number={5} title="Check and add" {...cardProps(5)}>
          <div className="flex flex-col gap-5 md:flex-row">
            <div className="min-w-0 flex-1 md:order-1">
              <ReadyChecklist result={checklist} onFix={goTo} />
            </div>
            <div className="md:order-2 md:w-[320px] md:shrink-0">
              <p className="mb-2 text-sm font-semibold text-gray-800">How buyers see it</p>
              <ProductPreview
                name={name}
                priceCents={priceCents}
                imageUrl={photoUrl(photos[0], 'card')}
                shopName={shopName}
                stockNote={stockNote}
              />
            </div>
          </div>
        </FormCard>
      </div>

      {/* (Day 5) THE PINNED BOTTOM BAR. It replaces the phone Back/Next row and the navy "6. Add your product" card.
          The orange Add / Save button is still AddButton, handed in so its look is defined once. Editing shows Save on
          every step (all steps are already filled in); adding shows it on the last step only. */}
      <ProductFormBar
        step={step}
        total={STEPS.length}
        isEdit={isEdit}
        problem={firstBad ? firstBad.note : ''}
        onBack={goBack}
        onNext={goNext}
        showSave={isEdit || step === STEPS.length}
        submitButton={
          <AddButton busy={busy} busyText={uploading ? 'Uploading photo...' : 'Saving...'}>
            {addLabel}
          </AddButton>
        }
      />
    </form>
  );
}
