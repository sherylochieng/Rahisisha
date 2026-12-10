// =============================================================================
// FILE: apps/web/src/components/shop/ShopContactTab.js   (Week 30 Day 3, shop profile)
// =============================================================================
//
// RELATED FILES
//   apps/web/docs/src/components/shop/ShopContactTab.md  its guide
//   apps/web/src/app/shop/[slug]/page.js                 draws it when ?tab=contact
//   apps/web/src/components/shop/ShopContactCard.js      the numbers, shown only after payment
//   apps/api/src/services/shopProfile.service.js         readPublicCard: area, hours, delivery note (no numbers)
//
// WHY THIS FILE EXISTS: the Contact tab: where the shop is, when it is open and how delivery works.
// WHY IMPORTANT: shoppers decide to buy when they know the delivery rules and hours.
// DANGER: the shop's phone numbers must NEVER appear here: they are only given to someone who has paid.
// WHAT IT SOLVES: Real life: the sign on the door: "Open Mon-Sat 8 to 6. We deliver in Nairobi."
// SYSTEM DESIGN: component layer, server-safe. Shop page -> ShopContactTab(shop). Public text only.
// SYSTEM DESIGN PRINCIPLE: least exposure, separation of concerns.
// RULES: show only boxes that are filled; always say numbers are shared after payment; a friendly line when nothing is filled in.
// HOW TO USE: <ShopContactTab shop={shop} />
// REUSE IN FUTURE PROJECTS: any shop-like site: a "Visit us" tab.
// WHEN SOMETHING GOES WRONG: only the payment line shows -> the owner has not filled in area, hours or delivery note.
//
// UPDATE (Week 31 Day 4, Interest and visits)
//   New optional prop slug, passed to ShopContactButtons so the Contact tab taps are counted. Nothing was removed.
// =============================================================================
import ShopContactButtons from './ShopContactButtons';
import { mapsHref } from '../../lib/shopMaps';
import { tidyLine, tidyText } from '../../lib/tidyText';

function Row({ label, value }) {
  if (!value) return null;
  return (
    <div className="py-3">
      <dt className="text-xs font-semibold uppercase tracking-wide text-gray-500">{label}</dt>
      <dd className="mt-0.5 whitespace-pre-line break-words text-base text-gray-800">{value}</dd>
    </div>
  );
}

// (About and Contact page) ShopContactTab({ shop }): the Contact SECTION of the merged page (id="contact" is where the
// Contact sign jumps to). It holds the two buttons (Show contact, WhatsApp) when the owner allows public numbers,
// the location with "Open in Maps", the hours and the delivery details. Texts go through tidyLine/tidyText so they
// read cleanly whatever the owner typed.
// (Week 31 Day 4) slug lets the contact buttons count taps for Interest and visits.
export default function ShopContactTab({ shop, slug = '' }) {
  const town = tidyLine(shop.town);
  const area = tidyLine(shop.area);
  const hours = tidyLine(shop.hours);
  const note = tidyText(shop.deliveryNote);
  const any = town || area || hours || note;
  // "Open in Maps" only when the shop has a town (online-only shops have none).
  const maps = mapsHref({ name: shop.name, town });

  return (
    <section id="contact" className="scroll-mt-40 rounded-lg border border-gray-200 bg-white p-5">
      <h2 className="font-display text-lg font-bold text-brand-navy">Contact {shop.name}</h2>

      {/* The two buttons: Show contact (tap to reveal, tap the number to call) and WhatsApp. */}
      <ShopContactButtons contacts={shop.contacts} shopName={shop.name} slug={slug} />

      {any ? (
        <dl className="mt-2 divide-y divide-gray-100">
          {town && (
            <div className="py-3">
              <dt className="text-xs font-semibold uppercase tracking-wide text-gray-500">Location</dt>
              <dd className="mt-0.5 text-base text-gray-800">
                {town}
                {maps && (
                  <a href={maps} target="_blank" rel="noopener noreferrer" className="ml-3 text-sm font-semibold text-brand-orange underline">
                    Open in Maps
                  </a>
                )}
              </dd>
            </div>
          )}
          <Row label="Delivery areas" value={area} />
          <Row label="Opening hours" value={hours} />
          <Row label="Delivery" value={note} />
        </dl>
      ) : (
        <p className="mt-3 text-sm text-gray-600">This shop has not added its details yet.</p>
      )}

      {/* Shown only when no numbers are public (the owner keeps them for paying customers). */}
      {!shop.contacts && (
        <p className="mt-4 rounded-lg bg-gray-50 p-3 text-sm text-gray-700">
          The shop&apos;s phone and WhatsApp numbers are shared with you on your receipt after you pay.
        </p>
      )}
    </section>
  );
}
