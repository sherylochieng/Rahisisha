**FILE: apps/web/src/components/shop/ShopContactButtons.js**

## RELATED FILES

- [apps/web/src/components/shop/ShopContactButtons.js](../../../../src/components/shop/ShopContactButtons.js) the file itself
- [apps/web/docs/src/components/shop/ShopContactButtons.md](ShopContactButtons.md) its guide
- [apps/web/src/lib/shopContacts.js](../../../../src/lib/shopContacts.js) contactActions: which buttons exist and where they go
- [apps/web/src/components/shop/ShopContactTab.js](../../../../src/components/shop/ShopContactTab.js) draws it in the Contact section
- [apps/api/src/services/shopProfile.service.js](../../../../../api/src/services/shopProfile.service.js) readPublicCard: sends the numbers only when the owner allows

## WHY THIS FILE EXISTS

the two buttons on the Contact section: "Show contact" and "WhatsApp".

## WHY IMPORTANT

shoppers ask "is this still in stock?" before paying; this is how they reach the shop.

## DANGER

the number is only revealed after a tap, so it is not printed all over the page. The call number is a tap-to-call link (tel:), the WhatsApp button opens a chat in a new tab.

## WHAT IT SOLVES

Real life: the card on the counter with two big buttons: ring me, or message me.

## SYSTEM DESIGN

component layer, small client island (one piece of state: revealed or not). Contact section -> ShopContactButtons({ contacts, shopName }) -> contactActions (pure rules).

## SYSTEM DESIGN PRINCIPLE

functional core (contactActions) with a thin interactive shell.

## RULES

no contacts or no numbers = draws nothing. Only the buttons whose number exists are drawn. "Show contact" turns into the number as a tap-to-call link.

## HOW TO USE (worked example)

```js
<ShopContactButtons contacts={shop.contacts} shopName={shop.name} />
```

## REUSE IN FUTURE PROJECTS

a school fee tracker: "Show contact" for the bursar's line and a WhatsApp button for parents. Copy the file (and its test), rename the words, run the test first.

## LINE BY LINE

```js
'use client';
```
Plain code: the lines above do the work described by the nearest comment; see the header sections of this guide for the reasons.

```js
import { useState } from 'react';
```
Plain code: the lines above do the work described by the nearest comment; see the header sections of this guide for the reasons.

```js
import { contactActions } from '../../lib/shopContacts';
```
Plain code: the lines above do the work described by the nearest comment; see the header sections of this guide for the reasons.

```js
export default function ShopContactButtons({ contacts, shopName = 'the shop' }) {
  const [shown, setShown] = useState(false);
  const { whatsapp, call } = contactActions(contacts, shopName);
  if (!whatsapp && !call) return null;
```
ShopContactButtons({ contacts, shopName }): the two buttons. false until the shopper taps "Show contact"

```js
  return (
    <div className="mt-4 flex flex-wrap gap-3">
      {call &&
        (shown ? (
          <a href={call.href} className="flex h-12 flex-1 items-center justify-center rounded-lg border-2 border-brand-navy px-4 text-base font-bold text-brand-navy hover:bg-gray-50 active:scale-95">
            Call {call.number}
          </a>
        ) : (
          <button type="button" onClick={() => setShown(true)} className="flex h-12 flex-1 items-center justify-center rounded-lg border-2 border-brand-navy px-4 text-base font-bold text-brand-navy hover:bg-gray-50 active:scale-95">
            Show contact
          </button>
        ))}
      {whatsapp && (
        <a href={whatsapp.href} target="_blank" rel="noopener noreferrer" className="flex h-12 flex-1 items-center justify-center rounded-lg bg-brand-orange px-4 text-base font-bold text-white hover:bg-brand-orange-dark active:scale-95">
          WhatsApp
        </a>
      )}
    </div>
  );
}
```
revealed: the number itself, and tapping it dials

## WHEN SOMETHING GOES WRONG

no buttons -> the owner switched the numbers off or has not filled them in. Tapping Call does nothing on a laptop -> normal, laptops have no phone; the number is still shown.

## IF YOU ONLY READ THIS PART

shoppers ask "is this still in stock?" before paying; this is how they reach the shop.

Use it like this: `<ShopContactButtons contacts={shop.contacts} shopName={shop.name} />`

## CHANGED (at least one number)

Both buttons are now always drawn. "Show contact" reveals the call number (or the WhatsApp number when there is no call number) as a tap-to-call link. A button with nothing to open shows a short line under the buttons (`tapMessage`): "This shop has not added a WhatsApp number yet.", "This shop has not added a phone number yet.", or "This shop shares its numbers on your receipt after you pay." when the owner keeps the numbers private. This replaces the older rule that drew nothing when a number was missing.

## UPDATE (Week 31 Day 4, Interest and visits)

New optional prop slug: with it, a tap on WhatsApp or on the Call number is counted (apps/web/src/hooks/useTrackEvent.js). Without it (the marketplace list) nothing is counted. Nothing was removed.
