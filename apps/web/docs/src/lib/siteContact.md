# siteContact.js

**FILE: apps/web/src/lib/siteContact.js** 

This guide is generated from the file's own header and the comment above every piece of code, so the two always agree. If you change the code, change its comments and re-read this guide.

## RELATED FILES

- [src/lib/siteContact.js](../../../src/lib/siteContact.js) : the code itself.
- [apps/web/docs/src/lib/siteContact.md](siteContact.md) : .. the guide for this file
- [apps/web/tests/siteContact.test.mjs](../../../tests/siteContact.test.mjs) : .. tests every rule here
- [apps/web/src/app/contact/page.js](../../../src/app/contact/page.js) : .. the Contact page
- [apps/web/src/components/site/ContactForm.js](../../../src/components/site/ContactForm.js) : .. builds the WhatsApp message from the form
- [apps/web/src/components/site/Footer.js](../../../src/components/site/Footer.js) : .. shows your contact line

## WHY THIS FILE EXISTS

The one place your contact details live, plus the small rules that turn them into links.

## WHY IMPORTANT

People who cannot reach you will not become customers.

## DANGER

A wrong number sends visitors to a stranger on WhatsApp. Empty values are hidden on purpose, so nothing broken shows. Never put a private number here that you do not want public.

## WHAT IT SOLVES

Real life: a visitor fills the form, taps Send, and your WhatsApp opens with their message ready to send.

## SYSTEM DESIGN PRINCIPLE

Single source of truth, separation of concerns, DRY (one place for each job).

## SYSTEM DESIGN

Layer: lib (pure data or rules).
  Flow: Contact page and form -> [siteContact] -> wa.me link. No server, no database.
  It must never fetch private data or change anything.

## RULES

- Numbers are cleaned to digits.
  - Fewer than 9 digits is not a number.
  - Empty means hidden.
  - The message is URL-encoded.

## WHY IT IS USED

Used by Contact page, ContactForm, Footer.

## PRACTICAL EXAMPLE

whatsappLink("0712 345 678"...) works only with a country code (2547...).

## DECISIONS

No database form (nothing to store or protect); WhatsApp is how your customers already talk.

## WHERE USED

Contact page, ContactForm, Footer.

## TRADEOFFS

Gain: no backend, no spam inbox. Cost: messages arrive in your WhatsApp, not a dashboard.

## HOW TO USE

Fill CONTACT once, then call availableWays(CONTACT) to decide what to draw.

## REUSE IN FUTURE PROJECTS

1. Salon app: same file with the salon WhatsApp.
  2. School fee tracker: same, with the school office number.
  Copy checklist: this file + ContactForm + test. No extra packages. Rahisisha-specific: the wording and brand colours. General: the structure.

## WHEN SOMETHING GOES WRONG

Symptom: Chat on WhatsApp is missing. Cause: whatsapp is empty or too short. Fix: type the number with country code, digits only.

## EXPLAINED PIECE BY PIECE

CONTACT holds your details; digitsOnly cleans; whatsappLink builds the chat address; contactMessage writes the text; availableWays says what to show.
How people reach you. Fill these in ONCE; the Contact page, the footer and the "Chat on WhatsApp" button all read this file.
Leave a value as '' and that way of contacting you is simply not shown (nothing broken is ever displayed).

## LINE BY LINE

Each block below is the real code. The plain-words explanation is the comment that sits above it in the file.

```js
export const CONTACT = {
  whatsapp: '254729940486',   // digits only with country code, for example '254712345678'  (Week 31 Day 5: your real WhatsApp)
  email: 'rahisishabiashara@gmail.com',      // for example 'hello@rahisishabiashara.com'  (Week 31 Day 5: your real email)
  phone: '',      // for example '+254 712 345 678'
  hours: 'Sunday to Friday, 8am to 6pm',      // for example 'Monday to Saturday, 8am to 6pm'  (Week 31 Day 5: your real hours)
  location: '',   // for example 'Nairobi, Kenya'
};
```

Plain words: this block is explained by the comments written inside it (see the code above).

```js
export function digitsOnly(value) {
  return typeof value === 'string' ? value.replace(/\D+/g, '') : '';
}
```

digitsOnly(value) -> only the numbers of a phone, so spaces, plus signs and dashes never break a link.

```js
export function whatsappLink(number, message = '') {
  const digits = digitsOnly(number);
  if (digits.length < 9) return null;
  const text = typeof message === 'string' && message.trim() ? `?text=${encodeURIComponent(message.trim())}` : '';
  return `https://wa.me/${digits}${text}`;
}
```

whatsappLink(number, message) -> the address that opens a WhatsApp chat with the message already typed, or null when there is no number. Real life: a visitor taps "Chat on WhatsApp" and your chat opens with "Hi, I have a question about Rahisisha Biashara".

```js
export function contactMessage({ name = '', contact = '', text = '' } = {}) {
  const lines = ['Hi Rahisisha Biashara,'];
  if (String(text).trim()) lines.push(String(text).trim());
  const who = [String(name).trim(), String(contact).trim()].filter(Boolean).join(', ');
  if (who) lines.push(`From: ${who}`);
  return lines.join('\n');
}
```

contactMessage({ name, topic, text }) -> the message a visitor sends from the Contact form, written as a tidy WhatsApp text.

```js
export function availableWays(contact = CONTACT) {
  return {
    whatsapp: Boolean(whatsappLink(contact.whatsapp)),
    email: Boolean(contact.email && contact.email.includes('@')),
    phone: Boolean(digitsOnly(contact.phone).length >= 9),
    hours: Boolean(contact.hours),
    location: Boolean(contact.location),
  };
}
```

availableWays(contact) -> which ways of contact are filled in, so the page only draws real ones.

## WHEN SOMETHING GOES WRONG / WHEN A TEST FAILS

Symptom: Chat on WhatsApp is missing. Cause: whatsapp is empty or too short. Fix: type the number with country code, digits only.

## If you only read this part

- **Why This File Exists:**   The one place your contact details live, plus the small rules that turn them into links.
- **What It Solves:**   Real life: a visitor fills the form, taps Send, and your WhatsApp opens with their message ready to send.
- **How To Use:**   Fill CONTACT once, then call availableWays(CONTACT) to decide what to draw.

---

## UPDATE (Week 31 Day 5): your real details are filled in

RELATED FILES

- [apps/web/src/lib/siteContact.js](../../../src/lib/siteContact.js): the three values changed
- [apps/web/tests/siteContact.test.mjs](../../../tests/siteContact.test.mjs): test 7 proves they show

WHAT CHANGED: whatsapp, email and hours now hold your real details. phone and location are still empty on purpose, so the Contact page and footer simply do not show them. To add them later, type the value between the quotes in CONTACT and nothing else needs to change.

WHEN SOMETHING GOES WRONG: if Chat on WhatsApp opens the wrong person, check the whatsapp digits in CONTACT (country code first, no plus sign). If the page shows no hours, check that the text is between the quotes.
