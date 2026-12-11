// =============================================================================
// FILE: apps/web/src/app/contact/page.js   (Week 31 Day 5, the Contact page)
// =============================================================================
//
// RELATED FILES
//   apps/web/docs/src/app/contact/page.md  .. the guide for this file
//   apps/web/src/lib/siteContact.js  .. your contact details and link rules
//   apps/web/src/components/site/ContactForm.js  .. the form
//   apps/web/src/components/site/Navbar.js  .. links here (Contact)
//   apps/web/tests/siteContact.test.mjs  .. tests the rules
//   apps/web/src/lib/shareMeta.js  .. builds the WhatsApp link-preview card (Week 31 Day 5, Open Graph)
//   apps/web/tests/shareWiring.test.mjs  .. checks this page keeps its card
//
// WHY THIS FILE EXISTS
//   The page where visitors reach you: a WhatsApp form, a chat button, email, phone, hours and location.
//
// WHY IMPORTANT
//   Questions unanswered are sales lost.
//
// DANGER
//   It only shows the ways you filled in. With nothing filled in it shows a friendly note instead of broken buttons.
//
// WHAT IT SOLVES
//   Real life: a salon owner has one question before signing up, taps Chat on WhatsApp and gets her answer in minutes.
//
// SYSTEM DESIGN
//   Layer: page (server).
//   Flow: visitor -> [contact/page.js] -> ContactForm / wa.me / mailto / tel.
//   It must never fetch private data or change anything.
//
// SYSTEM DESIGN PRINCIPLE
//   Single source of truth, separation of concerns, DRY (one place for each job).
//
// RULES
//   - Only draw ways that exist.
//   - No data is stored.
//   - Phone link strips spaces.
//
// WHY IT IS USED
//   Used by Route /contact, linked from the menu and footer.
//
// PRACTICAL EXAMPLE
//   Open /contact.
//
// DECISIONS
//   Server page with one small client form; everything else is plain links.
//
// WHERE USED
//   Route /contact, linked from the menu and footer.
//
// TRADEOFFS
//   Gain: no backend. Cost: messages arrive in WhatsApp.
//
// HOW TO USE
//   Fill the details in lib/siteContact.js, then open /contact.
//
// REUSE IN FUTURE PROJECTS
//   1. Salon app: same page, the salon details.
//   2. School fee tracker: same.
//   Copy checklist: page + form + siteContact. No extra packages. Rahisisha-specific: the wording and brand colours. General: the structure.
//
// WHEN SOMETHING GOES WRONG
//   Symptom: page says "coming soon". Cause: siteContact.js is empty. Fix: fill CONTACT. Symptom: the WhatsApp button opens the wrong chat. Cause: wrong digits or missing country code.
//
// EXPLAINED PIECE BY PIECE
//   Reads CONTACT, decides which ways exist, draws the form and cards.
// =============================================================================
import Link from 'next/link';

import Navbar from '../../components/site/Navbar';
import Footer from '../../components/site/Footer';
import ContactForm from '../../components/site/ContactForm';
import LiftCard from '../../components/site/sell/LiftCard';
import { CONTACT, availableWays, whatsappLink } from '../../lib/siteContact';
import { shareMeta } from '../../lib/shareMeta';   // (Week 31 Day 5) the link-preview card

// (Week 31 Day 5) One object feeds both the browser tab and the WhatsApp card.
const CONTACT_WORDS = {
  title: 'Contact | Rahisisha Biashara',
  description: 'Questions before you start? Message Rahisisha Biashara on WhatsApp or reach us by email or phone.',
};
export const metadata = {
  ...CONTACT_WORDS,
  ...shareMeta({ ...CONTACT_WORDS, path: '/contact' }),
};

// ContactPage() -> menu, a friendly heading, the form (when WhatsApp is set up), the other ways to reach us, then the footer.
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
