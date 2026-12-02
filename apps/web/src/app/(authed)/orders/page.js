// =============================================================================
// FILE: apps/web/src/app/(authed)/orders/page.js   (Week 30 Day 4, owner orders screen; rewritten)
// =============================================================================
//
// RELATED FILES
//   apps/web/docs/src/app/orders.page.md   its guide (older text kept, new section added)
//   apps/web/src/components/owner/orders/OwnerOrdersScreen.js   the screen this page draws
//   apps/web/src/lib/serverApi.js   serverGetOptional: reads the shop card on the server
//   apps/web/src/lib/session.js   requireSession: the shop name
//   apps/web/src/lib/shopContacts.js   cleanContacts: keeps only valid numbers
//   apps/web/src/app/(authed)/orders/loading.js   shown while this page waits
//   apps/web/src/app/(authed)/orders/[id]/page.js   the older single-order page (still works)
//
// WHY THIS FILE EXISTS: the Orders link in the menu opens this page. It used to be a read-only list; it is now only a thin shell that finds the shop name and pay-to number (for the WhatsApp messages) and hands over to the interactive screen.
// WHY IMPORTANT: if the shop name or number is missing the messages still work but say "us" and "on M-Pesa".
// DANGER: 1. The screen reads the address (?open=), so it MUST sit inside Suspense. 2. A failing shop card must not break the orders screen: serverGetOptional gives null and the messages fall back to plain wording.
// WHAT IT SOLVES: Real life: Amina opens /orders. The page learns "Amina Dresses" and her number, then the screen takes over.
// SYSTEM DESIGN: web page layer (server). Browser -> page.js -> requireSession + serverGetOptional('/shop/profile') -> OwnerOrdersScreen (client) -> hooks -> API. The page never touches the database.
// SYSTEM DESIGN PRINCIPLE: thin server shell, interactive client island; least privilege (only the name and one number are passed down).
// RULES: 1. No orders are fetched here any more; the screen asks the API from the browser. 2. Only a valid 254 number is passed as payTo.
// HOW TO USE: open /orders while logged in.
// REUSE IN FUTURE PROJECTS: a salon booking app (/bookings), a school fee tracker (/pupils). Keep the shell, change the screen name.
// WHEN SOMETHING GOES WRONG: blank page and a Next error about useSearchParams -> the Suspense wrapper was removed. Messages say "us" -> the shop card could not be read (check /v1/shop/profile).
// =============================================================================
//
// EXPLAINED PIECE BY PIECE
//   PIECE 1  requireSession      the shop's name.
//   PIECE 2  shop card           the saved WhatsApp or call number, used as the pay-to number.
//   PIECE 3  Suspense + screen   the interactive screen.

import { Suspense } from 'react';
import { requireSession } from '../../../lib/session';
import { serverGetOptional } from '../../../lib/serverApi';
import { cleanContacts } from '../../../lib/shopContacts';
import OwnerOrdersScreen from '../../../components/owner/orders/OwnerOrdersScreen';

export const metadata = { title: 'Orders' };

export default async function OrdersPage() {
  // PIECE 1
  const { tenant } = await requireSession();
  // PIECE 2: the card uses snake_case; cleanContacts wants camelCase and drops bad numbers.
  const profile = await serverGetOptional('/shop/profile');
  const contacts = cleanContacts(profile ? { whatsappNumber: profile.whatsapp_number, callNumber: profile.call_number } : null) || {};
  const shop = { name: (tenant && tenant.name) || '', payTo: contacts.callNumber || contacts.whatsappNumber || '' };

  // PIECE 3
  return (
    <Suspense fallback={<p className="text-sm text-gray-500">Loading orders…</p>}>
      <OwnerOrdersScreen shop={shop} />
    </Suspense>
  );
}
