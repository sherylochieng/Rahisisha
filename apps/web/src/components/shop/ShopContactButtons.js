// =============================================================================
// FILE: apps/web/src/components/shop/ShopContactButtons.js   (Week 30 Day 3, About and Contact page)
// =============================================================================
//
// RELATED FILES
//   apps/web/docs/src/components/shop/ShopContactButtons.md   its guide
//   apps/web/src/lib/shopContacts.js                          contactActions: which buttons exist and where they go
//   apps/web/src/components/shop/ShopContactTab.js            draws it in the Contact section
//   apps/api/src/services/shopProfile.service.js              readPublicCard: sends the numbers only when the owner allows
//
// WHY THIS FILE EXISTS: the two buttons on the Contact section: "Show contact" and "WhatsApp".
// WHY IMPORTANT: shoppers ask "is this still in stock?" before paying; this is how they reach the shop.
// DANGER: the number is only revealed after a tap, so it is not printed all over the page. The call number is a tap-to-call link (tel:), the WhatsApp button opens a chat in a new tab.
// WHAT IT SOLVES: Real life: the card on the counter with two big buttons: ring me, or message me.
// SYSTEM DESIGN: component layer, small client island (one piece of state: revealed or not). Contact section -> ShopContactButtons({ contacts, shopName }) -> contactActions (pure rules).
// SYSTEM DESIGN PRINCIPLE: functional core (contactActions) with a thin interactive shell.
// RULES: both buttons are always drawn. A button whose number exists works (Show contact reveals the number as a tap-to-call link, using the WhatsApp number when there is no call number). A button with nothing to open shows a short line under the buttons (tapMessage) instead of doing nothing.
// HOW TO USE: <ShopContactButtons contacts={shop.contacts} shopName={shop.name} />
// REUSE IN FUTURE PROJECTS: a school fee tracker: "Show contact" for the bursar's line and a WhatsApp button for parents.
// WHEN SOMETHING GOES WRONG: no buttons -> the owner switched the numbers off or has not filled them in. Tapping Call does nothing on a laptop -> normal, laptops have no phone; the number is still shown.
//
// UPDATE (Week 31 Day 4, Interest and visits)
//   New optional prop slug: with it, a tap on WhatsApp or on the Call number is counted (apps/web/src/hooks/useTrackEvent.js). Without it (the marketplace list) nothing is counted. Nothing was removed.
// =============================================================================
'use client';

import { useState } from 'react';

import { contactActions, tapMessage } from '../../lib/shopContacts';
import { useTrackEvent } from '../../hooks/useTrackEvent';   // (Week 31 Day 4, Interest and visits) counts the WhatsApp and Call taps

// ShopContactButtons({ contacts, shopName }): the two buttons.
// (Week 31 Day 4) slug is optional: with it, a tap on WhatsApp or on the Call number is counted for Interest and visits; without it (the marketplace list) nothing is counted.
export default function ShopContactButtons({ contacts, shopName = 'the shop', slug = '' }) {
  const { track } = useTrackEvent(slug);
  // false until the shopper taps "Show contact"
  const [shown, setShown] = useState(false);
  // '' or the short line explaining why a tapped button had nothing to open
  const [message, setMessage] = useState('');
  const { whatsapp, call } = contactActions(contacts, shopName);

  const navy = 'flex h-12 flex-1 items-center justify-center rounded-lg border-2 border-brand-navy px-4 text-base font-bold text-brand-navy hover:bg-gray-50 active:scale-95';
  const orange = 'flex h-12 flex-1 items-center justify-center rounded-lg bg-brand-orange px-4 text-base font-bold text-white hover:bg-brand-orange-dark active:scale-95';

  return (
    <div className="mt-4">
      <div className="flex flex-wrap gap-3">
        {call && shown ? (
          // revealed: the number itself, and tapping it dials
          <a href={call.href} onClick={() => track('call_tap')} className={navy}>
            Call {call.number}
          </a>
        ) : (
          <button
            type="button"
            onClick={() => {
              if (call) { setShown(true); setMessage(''); } else setMessage(tapMessage('call', contacts));
            }}
            className={navy}
          >
            Show contact
          </button>
        )}
        {whatsapp ? (
          <a href={whatsapp.href} onClick={() => track('whatsapp_tap')} target="_blank" rel="noopener noreferrer" className={orange}>
            WhatsApp
          </a>
        ) : (
          <button type="button" onClick={() => setMessage(tapMessage('whatsapp', contacts))} className={orange}>
            WhatsApp
          </button>
        )}
      </div>
      {/* The short line when a tapped button had nothing to open. role=status so screen readers read it out. */}
      {message && <p role="status" className="mt-2 rounded-lg bg-gray-50 p-3 text-sm text-gray-700">{message}</p>}
    </div>
  );
}
