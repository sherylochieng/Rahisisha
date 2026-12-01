# **DeliverySheet.js**

**FILE:** `apps/web/src/components/market/DeliverySheet.js`

## RELATED FILES

- [src/components/market/DeliverySheet.js](../../../../src/components/market/DeliverySheet.js) : the code itself
- [src/components/market/MyOrdersView.js](../../../../src/components/market/MyOrdersView.js) : opens it
- [src/lib/checkoutApi.js](../../../../src/lib/checkoutApi.js) : saveDeliveryPhone, saveDeliveryNote
- [src/lib/deliveryPlace.js](../../../../src/lib/deliveryPlace.js) : last place shortcut
- [src/lib/paidOrders.js](../../../../src/lib/paidOrders.js) : markDeliverySaved
- [src/lib/shopContacts.js](../../../../src/lib/shopContacts.js) : prettyNumber

## IF YOU ONLY READ THIS PART

A pop-up with two saves: step 1 the number (saved to the server first), step 2 the place (optional, with "Use my last place"), then Thank you. Only after the place is accepted is the order ticked on the phone.

## THE HEADER, EXPLAINED

Everything below is the header comment of the file, in the same words, so this guide can be used alone.

FILE: apps/web/src/components/market/DeliverySheet.js   (Shopper orders: the delivery details pop-up)


### RELATED FILES

  apps/web/docs/src/components/market/DeliverySheet.md  (its guide, line by line)
  apps/web/src/components/market/MyOrdersView.js  (opens this from the "Add delivery details" button)
  apps/web/src/lib/checkoutApi.js  (saveDeliveryPhone and saveDeliveryNote: where the answers go)
  apps/web/src/lib/deliveryPlace.js  (remembers the last place and offers "Use my last place")
  apps/web/src/lib/paidOrders.js  (markDeliverySaved and announcePaidOrdersChanged: so the order card updates)
  apps/web/src/lib/shopContacts.js  (prettyNumber: shows 0711 000 001)
  apps/web/tests/deliveryPlace.test.mjs  (tests the last-place rules)
  apps/api/src/controllers/orderTracking.controller.js  (saveDeliveryPhone) and checkout.controller.js (note)


### WHY THIS FILE EXISTS

  The old "Add delivery details" button opened a long page with the form at the bottom. This pop-up holds only the one
  order and asks two short things: step 1 the number the shop will call, step 2 the place. Then it says thank you.


### WHY IMPORTANT

  Delivery cannot happen without a way to reach the shopper. The number is saved first, so a shopper who does not know the
  exact place can still be contacted.


### DANGER

  1. Step 1 must save to the server BEFORE step 2 opens. Never keep the number only in the pop-up.
  2. The order must be marked on the phone only after the server accepted the place, or the card would say "added" when it is not.
  3. The API decides what a valid number or place is; this file shows its sentence and never guesses.
  4. The pop-up must close on Escape and release page scrolling, or the page stays frozen.


### WHAT IT SOLVES

  Wanjiru taps "Add delivery details", types 0712 345 678, saves, then types "Umoja, blue gate", saves, and sees "Thank you".
  The order card behind it already says "Delivery details added".


### SYSTEM DESIGN

  Architecture: client component with a small step state machine (number -> place -> thanks). Layer: component.
  Flow: tap -> DeliverySheet -> PATCH delivery-phone -> PATCH note -> markDeliverySaved + announce -> orders page re-reads.
  In: row (orderId, slug, shopName), onClose. Out: dialog markup. Must never create orders or touch payments.


### SYSTEM DESIGN PRINCIPLE

  Server is the judge, fail soft, progressive saving (each step saved on its own), DRY (existing API calls and ledger helpers).


### RULES

  1. Step 1: number required. Step 2: place optional, with "Skip for now".
  2. "Use my last place: <short>" appears only when this phone remembers a place. It fills the box; the shopper may edit it.
  3. After a saved place the remembered last place is updated.
  4. Close with Escape, the Close link or the final button.


### DECISIONS

  Pop-up instead of a page: the shopper keeps their place in the orders list.


### WHERE USED

  MyOrdersView.js.


### TRADEOFFS

  Gain: short and focused. Cost: a pop-up on a small phone needs scrolling when the keyboard is open (the panel scrolls).


### HOW TO USE

  {sheetRow && <DeliverySheet row={sheetRow} onClose={() => setSheetRow(null)} />}


### REUSE IN FUTURE PROJECTS

  1. Salon app: "Add your phone and any notes" after booking.
  2. Farm marketplace: "Number for the driver", then "Pickup point".
  Checklist: copy file, change the two API helpers and words, keep the save-first order and Escape/scroll handling.


### WHEN SOMETHING GOES WRONG

  - Symptom: "Enter a valid phone number". Cause: not a Kenyan mobile. Fix: 07.., 01.. or +254...
  - Symptom: "not open for delivery". Cause: order already delivered. Expected.
  - Symptom: card still says Add delivery details after saving. Cause: markDeliverySaved not reached (the place call failed). Fix: read the error under the box.
  - Symptom: page will not scroll after closing. Cause: the scroll lock was not released. Fix: keep the effect cleanup.


### EXPLAINED PIECE BY PIECE

  phase: number, place or thanks. phone/place/error/busy: the typed values, the API's sentence and "talking to the server".
  offer: the last-place shortcut, read once after opening. saveNumber / savePlace: the two saves. Markup: backdrop and panel.

## LINE BY LINE

Each block is a piece of the file, followed by what it does, why it is there and a real-life picture.

```js
import { useEffect, useRef, useState } from 'react';
import { saveDeliveryNote, saveDeliveryPhone } from '../../lib/checkoutApi';
import { lastPlaceOffer, saveLastPlace, cleanPlace } from '../../lib/deliveryPlace';
import { announcePaidOrdersChanged, markDeliverySaved } from '../../lib/paidOrders';
import { prettyNumber } from '../../lib/shopContacts';
```

In plain words: Part of the piece above: it continues the same job, line by line as written.

```js
function store() {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}
```

In plain words: store(): the phone's notebook, or null when blocked.

```js
export default function DeliverySheet({ row, onClose }) {
  const shop = row.shopName || row.slug;
  const [phase, setPhase] = useState('number');
  const [phone, setPhone] = useState('');
  const [savedPhone, setSavedPhone] = useState('');
  const [place, setPlace] = useState('');
  const [offer, setOffer] = useState(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
```

In plain words: DeliverySheet({ row, onClose }): see HOW TO USE above.

```js
  const closeRef = useRef(onClose);
  closeRef.current = onClose;
```

In plain words: The newest onClose, kept in a ref so the effect below runs once per opening, not on every parent refresh.

```js
  useEffect(() => {
    setOffer(lastPlaceOffer(store()));
    const onKey = (e) => { if (e.key === 'Escape') closeRef.current(); };
    document.addEventListener('keydown', onKey);
    const before = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = before;
    };
  }, []);
```

In plain words: On open: read the remembered place once, close on Escape, and freeze the page behind while open.

```js
  async function saveNumber(event) {
    event.preventDefault();
    if (busy) return;
    if (!phone.trim()) {
      setError('Enter the number the shop should call.');
      return;
    }
    setBusy(true);
    setError('');
    const r = await saveDeliveryPhone(row.slug, row.orderId, phone.trim());
    setBusy(false);
    if (!r.ok) {
      setError((r.error.details && r.error.details.phone) || r.error.message);
      return;
    }
    setSavedPhone((r.data && r.data.deliveryPhone) || '');
    setPhase('place');
  }
```

In plain words: saveNumber(): step 1. The number goes to the shop's order BEFORE we ask for the place.

```js
  async function savePlace(event) {
    event.preventDefault();
    if (busy) return;
    const text = cleanPlace(place);
    if (!text) {
      setError('Type the place, or choose Skip for now.');
      return;
    }
    setBusy(true);
    setError('');
    const r = await saveDeliveryNote(row.slug, row.orderId, text);
    setBusy(false);
    if (!r.ok) {
      setError(r.error.message);
      return;
    }
    markDeliverySaved(store(), [row.orderId]);
    saveLastPlace(store(), text);
    announcePaidOrdersChanged();
    setPhase('thanks');
  }
```

In plain words: savePlace(): step 2. Only after the server accepts it do we tick the order on this phone.

```js
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 sm:items-center" onClick={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Delivery details"
        onClick={(e) => e.stopPropagation()}
        className="max-h-[90vh] w-full max-w-md overflow-y-auto rounded-t-2xl bg-white p-4 sm:rounded-2xl"
      >
        {phase === 'number' && (
          <form onSubmit={saveNumber} noValidate>
            <div className="flex justify-between text-xs text-slate-500"><span>Step 1 of 2</span><button type="button" onClick={onClose} className="hover:underline">Close</button></div>
            <h2 className="mt-2 text-base font-semibold text-brand-navy">What number should {shop} call for delivery?</h2>
            <p className="mt-1 text-xs text-slate-500">Save this first. Even if you leave now, the shop can still reach you.</p>
            <label htmlFor="ds-phone" className="sr-only">Number for delivery</label>
            <input id="ds-phone" type="tel" inputMode="tel" autoComplete="tel" autoFocus maxLength={20} value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="e.g. 0712 345 678" className="mt-3 h-12 w-full rounded-lg border border-slate-300 px-3 text-base text-brand-navy outline-none focus:border-brand-navy" />
            {error && <p role="alert" className="mt-2 text-sm text-red-600">{error}</p>}
            <button type="submit" disabled={busy} className="mt-3 h-12 w-full rounded-lg bg-brand-orange text-base font-bold text-white disabled:opacity-60">{busy ? 'Saving…' : 'Save number'}</button>
          </form>
        )}
        {phase === 'place' && (
          <form onSubmit={savePlace} noValidate>
            <div className="flex justify-between text-xs text-slate-500"><span>Step 2 of 2</span><button type="button" onClick={onClose} className="hover:underline">Skip for now</button></div>
            <p className="mt-2 text-xs font-semibold text-green-700">✓ Number saved: {prettyNumber(savedPhone) || phone}</p>
            <h2 className="mt-2 text-base font-semibold text-brand-navy">Where should we deliver?</h2>
            {offer && (
              <button type="button" onClick={() => { setPlace(offer.place); setError(''); }} className="mt-2 rounded-full border border-slate-300 bg-slate-50 px-3 py-1 text-xs text-brand-navy hover:bg-slate-100">
                Use my last place: {offer.short}
              </button>
            )}
            <label htmlFor="ds-place" className="sr-only">Delivery place</label>
            <textarea id="ds-place" rows={3} maxLength={300} value={place} onChange={(e) => setPlace(e.target.value)} placeholder="e.g. Umoja, near the market, blue gate" className="mt-2 w-full rounded-lg border border-slate-300 p-3 text-base text-brand-navy outline-none focus:border-brand-navy" />
            {error && <p role="alert" className="mt-1 text-sm text-red-600">{error}</p>}
            <button type="submit" disabled={busy} className="mt-3 h-12 w-full rounded-lg bg-brand-orange text-base font-bold text-white disabled:opacity-60">{busy ? 'Saving…' : 'Save delivery place'}</button>
          </form>
        )}
        {phase === 'thanks' && (
          <div className="py-2 text-center">
            <div aria-hidden="true" className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-green-600 text-2xl font-bold text-white">✓</div>
            <h2 className="mt-3 text-lg font-bold text-brand-navy">Thank you</h2>
            <p className="mt-1 text-sm text-slate-600">{shop} will call {prettyNumber(savedPhone) || 'you'} to arrange delivery. You can follow your order here.</p>
            <button type="button" onClick={onClose} className="mt-4 h-12 w-full rounded-lg bg-brand-orange text-base font-bold text-white">Back to my orders</button>
          </div>
        )}
      </div>
    </div>
  );
}
```

In plain words: Part of the piece above: it continues the same job, line by line as written.

## WHEN SOMETHING GOES WRONG

- Symptom: "Enter a valid phone number". Cause: not a Kenyan mobile. Fix: 07.., 01.. or +254...
- Symptom: card still says Add delivery details. Cause: the place call failed so the order was not ticked. Fix: read the error under the box.
- Symptom: page will not scroll after closing. Cause: scroll lock not released. Fix: keep the effect cleanup.
