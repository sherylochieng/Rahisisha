# page.js

**FILE: apps/web/src/app/contact/page.js** 

This guide is generated from the file's own header and the comment above every piece of code, so the two always agree. If you change the code, change its comments and re-read this guide.

## RELATED FILES

- [src/app/contact/page.js](../../../../src/app/contact/page.js) : the code itself.
- apps/web/docs/src/app/contact/page.md : .. the guide for this file (guide written alongside the delivery)
- [apps/web/src/lib/siteContact.js](../../../../src/lib/siteContact.js) : .. your contact details and link rules
- [apps/web/src/components/site/ContactForm.js](../../../../src/components/site/ContactForm.js) : .. the form
- [apps/web/src/components/site/Navbar.js](../../../../src/components/site/Navbar.js) : .. links here (Contact)
- [apps/web/tests/siteContact.test.mjs](../../../../tests/siteContact.test.mjs) : .. tests the rules

## WHY THIS FILE EXISTS

The page where visitors reach you: a WhatsApp form, a chat button, email, phone, hours and location.

## WHY IMPORTANT

Questions unanswered are sales lost.

## DANGER

It only shows the ways you filled in. With nothing filled in it shows a friendly note instead of broken buttons.

## WHAT IT SOLVES

Real life: a salon owner has one question before signing up, taps Chat on WhatsApp and gets her answer in minutes.

## SYSTEM DESIGN PRINCIPLE

Single source of truth, separation of concerns, DRY (one place for each job).

## SYSTEM DESIGN

Layer: page (server).
  Flow: visitor -> [contact/page.js] -> ContactForm / wa.me / mailto / tel.
  It must never fetch private data or change anything.

## RULES

- Only draw ways that exist.
  - No data is stored.
  - Phone link strips spaces.

## WHY IT IS USED

Used by Route /contact, linked from the menu and footer.

## PRACTICAL EXAMPLE

Open /contact.

## DECISIONS

Server page with one small client form; everything else is plain links.

## WHERE USED

Route /contact, linked from the menu and footer.

## TRADEOFFS

Gain: no backend. Cost: messages arrive in WhatsApp.

## HOW TO USE

Fill the details in lib/siteContact.js, then open /contact.

## REUSE IN FUTURE PROJECTS

1. Salon app: same page, the salon details.
  2. School fee tracker: same.
  Copy checklist: page + form + siteContact. No extra packages. Rahisisha-specific: the wording and brand colours. General: the structure.

## WHEN SOMETHING GOES WRONG

Symptom: page says "coming soon". Cause: siteContact.js is empty. Fix: fill CONTACT. Symptom: the WhatsApp button opens the wrong chat. Cause: wrong digits or missing country code.

## EXPLAINED PIECE BY PIECE

Reads CONTACT, decides which ways exist, draws the form and cards.

## LINE BY LINE

Each block below is the real code. The plain-words explanation is the comment that sits above it in the file.

```js
import Link from 'next/link';
```

Plain words: this block is explained by the comments written inside it (see the code above).

```js
import Navbar from '../../components/site/Navbar';
import Footer from '../../components/site/Footer';
import ContactForm from '../../components/site/ContactForm';
import LiftCard from '../../components/site/sell/LiftCard';
import { CONTACT, availableWays, whatsappLink } from '../../lib/siteContact';
```

Plain words: this block is explained by the comments written inside it (see the code above).

```js
export const metadata = {
  title: 'Contact | Rahisisha Biashara',
  description: 'Questions before you start? Message Rahisisha Biashara on WhatsApp or reach us by email or phone.',
};
```

Plain words: this block is explained by the comments written inside it (see the code above).

```js
export default function ContactPage() {
  const ways = availableWays(CONTACT);
  const any = ways.whatsapp || ways.email || ways.phone;
  return (
    <div className="min-h-screen bg-white">
      <Navbar />
      <main className="mx-auto max-w-5xl px-6 py-16">
        <div className="mb-10 text-center">
          <h1 className="font-display text-3xl font-bold text-brand-navy md:text-4xl">Talk to a real person</h1>
          <p className="mx-auto mt-3 max-w-xl text-gray-500">Questions before you start? We reply fast on WhatsApp.</p>
        </div>

        {any ? (
          <div className="grid gap-8 md:grid-cols-2">
            {ways.whatsapp && (
              <div>
                <h2 className="mb-3 font-display text-lg font-semibold text-brand-navy">Send us a message</h2>
                <ContactForm whatsapp={CONTACT.whatsapp} />
              </div>
            )}
            <div className="space-y-4">
              {ways.whatsapp && (
                <a href={whatsappLink(CONTACT.whatsapp, 'Hi Rahisisha Biashara, I have a question.')} target="_blank" rel="noopener noreferrer" className="block">
                  <LiftCard><h3 className="font-display font-semibold">Chat on WhatsApp</h3><p className="text-sm text-gray-500">The fastest way. Tap to open a chat.</p></LiftCard>
                </a>
              )}
              {ways.email && (
                <a href={`mailto:${CONTACT.email}`} className="block"><LiftCard><h3 className="font-display font-semibold">Email</h3><p className="text-sm text-gray-500">{CONTACT.email}</p></LiftCard></a>
              )}
              {ways.phone && (
                <a href={`tel:${CONTACT.phone.replace(/[^\d+]/g, '')}`} className="block"><LiftCard><h3 className="font-display font-semibold">Call</h3><p className="text-sm text-gray-500">{CONTACT.phone}</p></LiftCard></a>
              )}
              {(ways.hours || ways.location) && (
                <LiftCard><h3 className="font-display font-semibold">Find us</h3>{ways.location && <p className="text-sm text-gray-500">{CONTACT.location}</p>}{ways.hours && <p className="text-sm text-gray-500">{CONTACT.hours}</p>}</LiftCard>
              )}
            </div>
          </div>
        ) : (
          <LiftCard className="mx-auto max-w-lg text-center">
            <h2 className="font-display font-semibold">Our contact details are coming soon</h2>
            <p className="mt-1 text-sm text-gray-500">In the meantime you can open your free business website and look around.</p>
            <Link href="/signup" className="mt-4 inline-block rounded-lg bg-brand-orange px-6 py-2.5 text-sm font-semibold text-white">Start free</Link>
          </LiftCard>
        )}
      </main>
      <Footer />
    </div>
  );
}
```

ContactPage() -> menu, a friendly heading, the form (when WhatsApp is set up), the other ways to reach us, then the footer.

## WHEN SOMETHING GOES WRONG / WHEN A TEST FAILS

Symptom: page says "coming soon". Cause: siteContact.js is empty. Fix: fill CONTACT. Symptom: the WhatsApp button opens the wrong chat. Cause: wrong digits or missing country code.

## If you only read this part

- **Why This File Exists:**   The page where visitors reach you: a WhatsApp form, a chat button, email, phone, hours and location.
- **What It Solves:**   Real life: a salon owner has one question before signing up, taps Chat on WhatsApp and gets her answer in minutes.
- **How To Use:**   Fill the details in lib/siteContact.js, then open /contact.

## UPDATE (Week 31 Day 5, Open Graph: the WhatsApp link-preview card)

RELATED: [shareMeta.js](../../../../src/lib/shareMeta.js) · [its guide](../../lib/shareMeta.md) · [shareWiring test](../../../../tests/shareWiring.test.mjs)

**What changed.** The /contact words moved into one object (CONTACT_WORDS), unchanged, and the card is added with its address '/contact'.

**LINE BY LINE (the new code).**

```js
const CONTACT_WORDS = { title: '...', description: '...' };
export const metadata = {
  ...CONTACT_WORDS,
  ...shareMeta({ ...CONTACT_WORDS, path: '/contact' }),
};
```

Reading it: `shareMeta(...)` returns two objects, `openGraph` (read by WhatsApp and Facebook) and `twitter` (read by X). The three dots (`...`) spread them into the metadata, next to the title and description you already had. Because they are added beside the old lines, your browser tab title did not change.

**Real life.** Someone pastes this page's link in a WhatsApp group. WhatsApp reads these tags and draws a card with the title, one sentence and the picture, instead of a bare address.

**When something goes wrong.** Symptom: no card on /contact. Cause: shareMeta line removed; the shareWiring test names this page. WhatsApp and Facebook keep an old copy of a card for a while: paste the link into the Facebook Sharing Debugger and press "Scrape Again" to refresh it.

**Reuse in another project.** Any Next.js site with a shareable page (a salon booking page, a school fee portal): import a helper like shareMeta and spread it in generateMetadata. Copy shareMeta.js, siteUrl.js and one 1200x630 picture.

Nothing was removed from this guide by this update.
