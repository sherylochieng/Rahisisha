'use client';
// ═══════════════════════════════════════════════════════════
// FILE: apps/web/src/components/owner/ShopProfileForm.js   (Week 30 Day 3, Batch 4b)
// ═══════════════════════════════════════════════════════════
//
// WHY THIS FILE EXISTS
//   The owner's "Shop profile" form: town, a one-line description, the WhatsApp
//   number, delivery areas, and the switch "Show my shop in the marketplace".
//   It saves them with one button.
//
// WHY IMPORTANT
//   This is how a shop introduces itself to strangers. Town and the one-line
//   description appear on the public shop page. The marketplace switch is the owner's
//   yes or no to being listed (it is OFF until they turn it on).
//
// DANGER
//   1. It is a CLIENT file ('use client'): it holds the typing, the picking and the
//      Save click.
//   2. The WhatsApp number is PRIVATE. The text under the box says so. It is not shown
//      on the public page.
//   3. Turning the marketplace switch on only records the choice. Nothing public
//      happens until the marketplace is built (a later batch).
//      UPDATED (Week 30 Day 3): the marketplace API is live. This switch is the GATE: with it off, none of the shop's
//      products show on the marketplace, whatever their own switch says. Only products with a photo are shown.
//   4. It sends ALL the boxes on every save, so what the owner sees is what is saved.
//      An empty box clears that field.
//   5. No opening hours on purpose: an online shop takes orders 24/7.
//
// WHAT IT SOLVES
//   One form, with a clear message beside any box the server did not accept, and a
//   pop-up "Changes saved" that is seen wherever the owner is on the page.
//
// SYSTEM DESIGN PRINCIPLE
//   Same pattern as ProductForm: useFormState for the red banner and the busy button,
//   shared FormError, inputClass, FieldError and SubmitButton (DRY), field errors
//   mapped from error.details. The "saved" pop-up is the shared Toast component.
//
// RULES
//   1. The page (server file) loads the saved card and passes it in as `profile`.
//   2. Limits match the server: town 60, description 160, areas 300.
//   3. Never show the number anywhere except in its own box.
//
// PRACTICAL EXAMPLE
//   Mama Njeri types "Kitengela, Nairobi" and a line about her shop, adds her number and
//   presses Save. A green "Changes saved" note pops up. Her shop link now shows the town
//   and the line.
//
// DECISIONS
//   - The town box guides the owner with an example ("Utawala, Nairobi").
//   - The marketplace switch is a real button with role="switch" and aria-checked.
//   - The description has a live counter (x / 160).
//   - After saving we stay on the page (no redirect) and call router.refresh().
//
// WHERE USED
//   app/(authed)/shop-profile/page.js
//
// TRADEOFFS
//   + Simple and familiar. - Saving sends everything, not only the changed boxes.
//   - Opening hours were left out for now (shops are online all day).
//
// HOW TO USE
//   import ShopProfileForm from '../../../components/owner/ShopProfileForm';
//   <ShopProfileForm profile={profile} />
//
// ═══════════════════════════════════════════════════════════
// EXPLAINED PIECE BY PIECE (real life + where / when / how)
// ═══════════════════════════════════════════════════════════
//
// 1. profile            = THE CARD AS IT IS NOW, handed in by the page.
// 2. town, ...          = THE BOXES ON THE CARD. Each starts with the saved words.
// 3. listed             = THE SWITCH ON THE WALL: on = "list me", off = "do not list me".
// 4. fieldErrors        = THE CLERK'S RED PEN: a short message beside the wrong box.
// 5. handleSubmit       = "SAVE": check the easy things here, send, then show the result.
// 6. err.details        = THE SERVER POINTING AT A BOX: whatsappNumber -> the number box.
// 7. note / <Toast>     = THE "CHANGES SAVED" STICKY NOTE that floats in the corner and fades away.
// ═══════════════════════════════════════════════════════════

// useState = a notepad the screen remembers while the owner types. useCallback = keeps one function steady between redraws.
import { useCallback, useState } from 'react';
// useRouter = lets us refresh the page's server data after saving.
import { useRouter } from 'next/navigation';

// api = our ready-made calls to the server (api.saveShopProfile sends the card).
import { api } from '../../lib/api';
// useFormState = the shared helper for the red banner and the busy button (DRY).
import { useFormState } from '../../hooks/useFormState';
// Shared pieces reused across forms: red banner, Save button, pop-up note, input look and per-box message.
import FormError from '../shared/FormError';
import SubmitButton from '../shared/SubmitButton';
import Toast from '../shared/Toast';
import { inputClass, FieldError } from '../shared/formParts';

// The limits (the server enforces the same ones)
// The same length limits as the server (so the form can warn before sending).
// (Shop profile) added: about 1000, note 300, hours 120 (the same limits as the API and the database)
const LIMITS = { town: 60, description: 160, areas: 300, about: 1000, note: 300, hours: 120 };

// profile = the saved card from the page. ?. and ?? below mean "if it is missing, use an empty value".
export default function ShopProfileForm({ profile }) {
  // The page changer, used only to refresh.
  const router = useRouter();
  // error = banner text, loading = true while saving; startSubmit/failSubmit/resetSubmit change those two.
  const { error, loading, startSubmit, failSubmit, resetSubmit } = useFormState();

  // Which boxes have a problem: { town: 'message', ... }
  const [fieldErrors, setFieldErrors] = useState({});

  // The words in the description box, kept in state only to count the letters
  const [description, setDescription] = useState(profile?.short_description ?? '');

  // The marketplace switch (starts from the saved choice; a new shop starts OFF)
  const [listed, setListed] = useState(Boolean(profile?.list_in_marketplace));

  // (Shop profile) the longer About text (with a counter) and the contacts-after-payment switch (on unless the owner turned it off)
  const [about, setAbout] = useState(profile?.about ?? '');
  const [showContacts, setShowContacts] = useState(profile?.show_contacts !== false);

  // The pop-up note ("Changes saved"). Empty = no note. useCallback keeps the same
  // function between renders, so the Toast's timer is not restarted by every keystroke.
  const [note, setNote] = useState('');
  const clearNote = useCallback(() => setNote(''), []);

  // Runs when the owner presses Save.
  async function handleSubmit(e) {
    // Stop the browser's own page reload; we send the data ourselves.
    e.preventDefault();
    // Show the busy state and clear the old banner.
    startSubmit();
    setFieldErrors({});
    setNote('');

    // Read every box out of the form
    // FormData reads every named box in the form (town, whatsapp, areas).
    const form = new FormData(e.target);
    const body = {
      town: String(form.get('town') || '').trim(),
      shortDescription: description.trim(),
      whatsappNumber: String(form.get('whatsapp') || '').trim(),
      deliveryAreas: String(form.get('areas') || '').trim(),
      listInMarketplace: listed,
      // (Shop profile)
      callNumber: String(form.get('call') || '').trim(),
      deliveryNote: String(form.get('deliveryNote') || '').trim(),
      about: about.trim(),
      workingHours: String(form.get('hours') || '').trim(),
      showContacts,
    };

    // Easy checks here (the server checks again; it is the real guard)
    // Quick checks done here for a faster answer. The server checks again, it is the real guard.
    const problems = {};
    if (body.town.length > LIMITS.town) problems.town = `Keep the town under ${LIMITS.town} letters.`;
    if (body.shortDescription.length > LIMITS.description) problems.description = `Keep it under ${LIMITS.description} letters.`;
    if (body.deliveryAreas.length > LIMITS.areas) problems.areas = `Keep it under ${LIMITS.areas} letters.`;
    if (body.about.length > LIMITS.about) problems.about = `Keep it under ${LIMITS.about} letters.`;
    if (body.deliveryNote.length > LIMITS.note) problems.deliveryNote = `Keep it under ${LIMITS.note} letters.`;
    if (body.workingHours.length > LIMITS.hours) problems.hours = `Keep it under ${LIMITS.hours} letters.`;
    // (at least one number) the shop must be reachable: a WhatsApp number, a call number, or both.
    if (!body.whatsappNumber && !body.callNumber) {
      problems.whatsapp = 'Add a WhatsApp number or a call number so shoppers can reach you.';
      problems.call = 'Add a WhatsApp number or a call number so shoppers can reach you.';
    }
    if (Object.keys(problems).length > 0) {
      setFieldErrors(problems);
      failSubmit('Please fix the highlighted fields.');
      return;
    }

    // Send the card. If the server refuses, this jumps to catch.
    try {
      await api.saveShopProfile(body);
      resetSubmit();
      setNote('Changes saved');   // the pop-up
      router.refresh();           // the server copy of the page is now fresh
    } catch (err) {
      // The server pointed at particular boxes: show a message beside each
      // 400 = the server rejected a box. err.details says which, so we show the message beside it.
      if (err.status === 400 && err.details) {
        const found = {};
        if (err.details.town) found.town = `Keep the town under ${LIMITS.town} letters.`;
        if (err.details.shortDescription) found.description = `Keep it under ${LIMITS.description} letters.`;
        if (err.details.whatsappNumber) found.whatsapp = 'Enter a Kenyan mobile number like 0712 345 678.';
        // (at least one number) the server's own reminder, shown beside both number boxes
        if (err.details.numbers) {
          found.whatsapp = err.details.numbers;
          found.call = err.details.numbers;
        }
        if (err.details.deliveryAreas) found.areas = `Keep it under ${LIMITS.areas} letters.`;
        if (err.details.callNumber) found.call = 'Enter a Kenyan mobile number like 0712 345 678.';
        if (err.details.about) found.about = `Keep it under ${LIMITS.about} letters.`;
        if (err.details.deliveryNote) found.deliveryNote = `Keep it under ${LIMITS.note} letters.`;
        if (err.details.workingHours) found.hours = `Keep it under ${LIMITS.hours} letters.`;
        if (Object.keys(found).length > 0) {
          setFieldErrors(found);
          failSubmit('Please fix the highlighted fields.');
          return;
        }
      }
      // Anything else (network down, server error): show one general message in the banner.
      failSubmit(err.message || 'Could not save your profile. Please try again.');
    }
  }

  // What is drawn: the form, then the floating note. <> </> groups them without an extra box.
  return (
    <>
      {/* noValidate = we do our own checks and messages, not the browser's pop-ups. */}
      <form onSubmit={handleSubmit} noValidate className="space-y-4 max-w-xl">
        {/* The red banner for general problems (nothing shows when error is empty). */}
        <FormError message={error} />

        {/* Town or area */}
        <div>
          <label htmlFor="town" className="block text-sm font-medium text-gray-700 mb-1">
            Town or area
          </label>
          <input
            id="town"
            name="town"
            type="text"
            maxLength={LIMITS.town}
            defaultValue={profile?.town ?? ''}
            disabled={loading}
            aria-invalid={fieldErrors.town ? 'true' : 'false'}
            aria-describedby={fieldErrors.town ? 'town-error' : 'town-hint'}
            className={inputClass(fieldErrors.town)}
            placeholder="Utawala, Nairobi"
          />
          <p id="town-hint" className="mt-1 text-xs text-gray-400">
            Write the area and the city, for example Utawala, Nairobi.
          </p>
          <FieldError id="town-error" message={fieldErrors.town} />
        </div>

        {/* One-line description, with a letter counter */}
        <div>
          <label htmlFor="description" className="block text-sm font-medium text-gray-700 mb-1">
            About your shop (one line)
          </label>
          <textarea
            id="description"
            name="description"
            rows={2}
            maxLength={LIMITS.description}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            disabled={loading}
            aria-invalid={fieldErrors.description ? 'true' : 'false'}
            aria-describedby={fieldErrors.description ? 'description-error' : 'description-hint'}
            className={inputClass(fieldErrors.description)}
            placeholder="Fresh vegetables and groceries, delivered the same day."
          />
          <p id="description-hint" className="mt-1 text-xs text-gray-400">
            Shown under your shop name. {description.length} / {LIMITS.description}
          </p>
          <FieldError id="description-error" message={fieldErrors.description} />
        </div>

        {/* WhatsApp number: private */}
        <div>
          <label htmlFor="whatsapp" className="block text-sm font-medium text-gray-700 mb-1">
            WhatsApp number
          </label>
          <input
            id="whatsapp"
            name="whatsapp"
            type="tel"
            inputMode="tel"
            defaultValue={profile?.whatsapp_number ? `+${profile.whatsapp_number}` : ''}
            disabled={loading}
            aria-invalid={fieldErrors.whatsapp ? 'true' : 'false'}
            aria-describedby={fieldErrors.whatsapp ? 'whatsapp-error' : 'whatsapp-hint'}
            className={inputClass(fieldErrors.whatsapp)}
            placeholder="0712 345 678"
          />
          <p id="whatsapp-hint" className="mt-1 text-xs text-gray-400">
            Required: add a WhatsApp number, a call number, or both. Shoppers can message you on WhatsApp from your shop page if you allow it below (otherwise only after they pay). We also use it to send you messages.
          </p>
          <FieldError id="whatsapp-error" message={fieldErrors.whatsapp} />
        </div>

        {/* Delivery areas */}
        <div>
          <label htmlFor="areas" className="block text-sm font-medium text-gray-700 mb-1">Delivery areas</label>
          <input
            id="areas"
            name="areas"
            type="text"
            maxLength={LIMITS.areas}
            defaultValue={profile?.delivery_areas ?? ''}
            disabled={loading}
            aria-invalid={fieldErrors.areas ? 'true' : 'false'}
            aria-describedby={fieldErrors.areas ? 'areas-error' : undefined}
            className={inputClass(fieldErrors.areas)}
            placeholder="Utawala, Embakasi, Kitengela"
          />
          <FieldError id="areas-error" message={fieldErrors.areas} />
        </div>

        {/* (Shop profile) CALL NUMBER: shown with the WhatsApp number to shoppers after they pay */}
        <div>
          <label htmlFor="call" className="block text-sm font-medium text-gray-700 mb-1">Call number</label>
          <input
            id="call"
            name="call"
            type="tel"
            inputMode="tel"
            defaultValue={profile?.call_number ? `+${profile.call_number}` : ''}
            disabled={loading}
            aria-invalid={fieldErrors.call ? 'true' : 'false'}
            aria-describedby={fieldErrors.call ? 'call-error' : 'call-hint'}
            className={inputClass(fieldErrors.call)}
            placeholder="0722 000 002"
          />
          <p id="call-hint" className="mt-1 text-xs text-gray-400">
            The number shoppers can phone from your shop page (they tap Show contact, then tap the number to call). Leave it empty only if you add a WhatsApp number.
          </p>
          <FieldError id="call-error" message={fieldErrors.call} />
        </div>

        {/* (Shop profile) OPENING HOURS: shown on the Contact tab */}
        <div>
          <label htmlFor="hours" className="block text-sm font-medium text-gray-700 mb-1">Opening hours</label>
          <input
            id="hours"
            name="hours"
            type="text"
            maxLength={LIMITS.hours}
            defaultValue={profile?.working_hours ?? ''}
            disabled={loading}
            aria-invalid={fieldErrors.hours ? 'true' : 'false'}
            aria-describedby={fieldErrors.hours ? 'hours-error' : undefined}
            className={inputClass(fieldErrors.hours)}
            placeholder="Mon-Sat 8am-6pm"
          />
          <FieldError id="hours-error" message={fieldErrors.hours} />
        </div>

        {/* (Shop profile) DELIVERY NOTE: shown on the Contact tab and on the receipt after payment */}
        <div>
          <label htmlFor="deliveryNote" className="block text-sm font-medium text-gray-700 mb-1">Delivery note</label>
          <textarea
            id="deliveryNote"
            name="deliveryNote"
            rows={2}
            maxLength={LIMITS.note}
            defaultValue={profile?.delivery_note ?? ''}
            disabled={loading}
            aria-invalid={fieldErrors.deliveryNote ? 'true' : 'false'}
            aria-describedby={fieldErrors.deliveryNote ? 'deliveryNote-error' : 'deliveryNote-hint'}
            className={inputClass(fieldErrors.deliveryNote)}
            placeholder="We deliver within Nairobi in 1 to 2 days. Delivery cost is agreed on WhatsApp."
          />
          <p id="deliveryNote-hint" className="mt-1 text-xs text-gray-400">
            Tell shoppers how delivery works. They see it on the Contact tab and again on their receipt.
          </p>
          <FieldError id="deliveryNote-error" message={fieldErrors.deliveryNote} />
        </div>

        {/* (Shop profile) ABOUT: the longer text for the About tab, with a letter counter */}
        <div>
          <label htmlFor="about" className="block text-sm font-medium text-gray-700 mb-1">About your shop (longer)</label>
          <textarea
            id="about"
            name="about"
            rows={5}
            maxLength={LIMITS.about}
            value={about}
            onChange={(e) => setAbout(e.target.value)}
            disabled={loading}
            aria-invalid={fieldErrors.about ? 'true' : 'false'}
            aria-describedby={fieldErrors.about ? 'about-error' : 'about-hint'}
            className={inputClass(fieldErrors.about)}
            placeholder="Tell shoppers your story, what you sell and why they can trust you."
          />
          <p id="about-hint" className="mt-1 text-xs text-gray-400">
            Shown on the About tab of your shop. {about.length} / {LIMITS.about}
          </p>
          <FieldError id="about-error" message={fieldErrors.about} />
        </div>

        {/* (Shop profile) THE CONTACTS SWITCH: show my WhatsApp and call numbers to shoppers after they pay */}
        <div className="rounded-lg border border-gray-200 bg-white p-4">
          <div className="flex items-start justify-between gap-4">
            <div>
              <p id="contacts-label" className="text-sm font-medium text-gray-800">
                Show my numbers on my shop page
              </p>
              <p className="mt-1 text-xs text-gray-500">
                {showContacts
                  ? 'On. Shoppers see your WhatsApp and call buttons on your shop page, and on their receipt after they pay.'
                  : 'Off. Shoppers see your numbers only on their receipt after they pay.'}
              </p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={showContacts}
              aria-labelledby="contacts-label"
              disabled={loading}
              onClick={() => setShowContacts(!showContacts)}
              className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors disabled:opacity-60 ${showContacts ? 'bg-brand-orange' : 'bg-gray-300'}`}
            >
              <span
                className={`inline-block h-5 w-5 transform rounded-full bg-white transition-transform ${showContacts ? 'translate-x-5' : 'translate-x-0.5'}`}
              />
            </button>
          </div>
        </div>

        {/* THE MARKETPLACE SWITCH. A real button, so keyboard and screen readers work. */}
        <div className="rounded-lg border border-gray-200 bg-white p-4">
          <div className="flex items-start justify-between gap-4">
            <div>
              <p id="marketplace-label" className="text-sm font-medium text-gray-800">
                Show my shop in the marketplace
              </p>
              <p className="mt-1 text-xs text-gray-500">
                {listed
                  ? 'On. Shoppers can find your shop on the marketplace. Only products that are switched on and have a photo are shown.'
                  : 'Off. Only people with your shop link can see your shop. You can turn this on any time.'}
              </p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={listed}
              aria-labelledby="marketplace-label"
              disabled={loading}
              onClick={() => setListed(!listed)}
              className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors disabled:opacity-60 ${listed ? 'bg-brand-orange' : 'bg-gray-300'}`}
            >
              {/* The round knob slides to the right when the switch is on */}
              <span
                className={`inline-block h-5 w-5 transform rounded-full bg-white transition-transform ${listed ? 'translate-x-5' : 'translate-x-0.5'}`}
              />
            </button>
          </div>
        </div>

        <SubmitButton loading={loading} loadingText="Saving...">
          Save profile
        </SubmitButton>
      </form>

      {/* The floating "Changes saved" note */}
      <Toast message={note} onClose={clearNote} />
    </>
  );
}
