// =============================================================================
// FILE: apps/web/src/components/site/ContactForm.js   (Week 31 Day 5, the Contact form)
// =============================================================================
//
// RELATED FILES
//   apps/web/docs/src/components/site/ContactForm.md  .. the guide for this file
//   apps/web/src/lib/siteContact.js  .. builds the WhatsApp link and message
//   apps/web/src/app/contact/page.js  .. shows the form
//   apps/web/tests/siteContact.test.mjs  .. tests the link and message rules
//
// WHY THIS FILE EXISTS
//   A tiny form that turns a visitor's message into a ready WhatsApp chat with you.
//
// WHY IMPORTANT
//   It gives hesitant visitors a low-effort way to ask a question.
//
// DANGER
//   An empty message must not open WhatsApp. Without a number there is nothing to open, so it shows a plain error instead of a broken link.
//
// WHAT IT SOLVES
//   Real life: a visitor types "Do you work with salons?", taps Send, and your WhatsApp opens with the question and her name.
//
// SYSTEM DESIGN
//   Layer: component (client).
//   Flow: contact/page.js -> [ContactForm] -> whatsappLink -> WhatsApp.
//   It must never fetch private data or change anything.
//
// SYSTEM DESIGN PRINCIPLE
//   Single source of truth, separation of concerns, DRY (one place for each job).
//
// RULES
//   - Message required.
//   - Name and contact optional.
//   - noopener when opening a new tab.
//
// WHY IT IS USED
//   Used by contact/page.js.
//
// PRACTICAL EXAMPLE
//   <ContactForm whatsapp={CONTACT.whatsapp} />
//
// DECISIONS
//   WhatsApp link instead of a database form: no spam, no backend, and it is where your customers already are.
//
// WHERE USED
//   contact/page.js.
//
// TRADEOFFS
//   Gain: zero backend. Cost: no saved inbox.
//
// HOW TO USE
//   Pass the WhatsApp number as the whatsapp prop.
//
// REUSE IN FUTURE PROJECTS
//   1. Salon app: same form to the salon WhatsApp.
//   2. School fee tracker: same to the school office.
//   Copy checklist: form + siteContact. No extra packages. Rahisisha-specific: the wording and brand colours. General: the structure.
//
// WHEN SOMETHING GOES WRONG
//   Symptom: Send shows an error. Cause: no number in siteContact.js. Fix: fill CONTACT.whatsapp.
//
// EXPLAINED PIECE BY PIECE
//   Three fields in state, a send function that validates, builds the link and opens it.
// =============================================================================
'use client';

import { useState } from 'react';

import { whatsappLink, contactMessage } from '../../lib/siteContact';

// ContactForm({ whatsapp }) -> a small form that opens WhatsApp with the message already written. Nothing is stored or sent to a server.
export default function ContactForm({ whatsapp }) {
  const [name, setName] = useState('');
  const [contact, setContact] = useState('');
  const [text, setText] = useState('');
  const [error, setError] = useState('');

  function send(e) {
    e.preventDefault();
    // A message is required; the name and contact are optional but help us reply.
    if (!text.trim()) {
      setError('Write your message first.');
      return;
    }
    const link = whatsappLink(whatsapp, contactMessage({ name, contact, text }));
    if (!link) {
      setError('WhatsApp is not set up yet. Please try another way to reach us.');
      return;
    }
    setError('');
    // Open WhatsApp in a new tab (on a phone this opens the WhatsApp app).
    window.open(link, '_blank', 'noopener,noreferrer');
  }

  const field = 'w-full rounded-lg border border-gray-200 bg-white px-3 py-2.5 text-sm text-brand-navy outline-none transition-colors focus:border-brand-orange';
  return (
    <form onSubmit={send} className="space-y-3" noValidate>
      <input className={field} value={name} onChange={(e) => setName(e.target.value)} placeholder="Your name" autoComplete="name" />
      <input className={field} value={contact} onChange={(e) => setContact(e.target.value)} placeholder="Your phone or email" autoComplete="off" />
      <textarea className={`${field} min-h-[110px]`} value={text} onChange={(e) => { setText(e.target.value); setError(''); }} placeholder="How can we help?" />
      {error && <p role="alert" className="text-xs text-red-600">{error}</p>}
      <button type="submit" className="w-full rounded-lg bg-brand-orange py-3 text-sm font-semibold text-white transition-all hover:-translate-y-0.5 hover:bg-brand-orange-dark active:scale-[0.98]">Send on WhatsApp</button>
    </form>
  );
}
