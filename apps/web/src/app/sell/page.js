// =============================================================================
// FILE: apps/web/src/app/sell/page.js   (Week 31 Day 5, the Become a seller page (rewritten))
// =============================================================================
//
// RELATED FILES
//   apps/web/docs/src/app/sell/page.md  .. the guide for this file
//   apps/web/src/lib/sellContent.js  .. all the words
//   apps/web/src/components/site/HeroStory.js  .. the animated story
//   apps/web/src/components/site/sell/*.js  .. the sections in order
//   apps/web/src/components/site/Navbar.js and Footer.js  .. top and bottom
//   apps/web/tests/sellContent.test.mjs  .. checks the wiring
//   apps/web/src/lib/shareMeta.js  .. builds the WhatsApp link-preview card (Week 31 Day 5, Open Graph)
//   apps/web/tests/shareWiring.test.mjs  .. checks this page keeps its card
//
// WHY THIS FILE EXISTS
//   The public pitch page at /sell. Rewritten so it only says what works today, tells a story, and shows the benefits.
//
// WHY IMPORTANT
//   It is where visitors decide whether to sign up.
//
// DANGER
//   The old page promised AI replies, AI photos and automatic STK push that are not built. Those claims were removed on purpose; the unfinished things now appear only under Coming soon.
//
// WHAT IT SOLVES
//   Real life: a shop owner sees her own chaos in the hero, scrolls through the answer, and taps Start free.
//
// SYSTEM DESIGN
//   Layer: page (server).
//   Flow: visitor -> [sell/page.js] -> HeroStory + sections -> sellContent words.
//   It must never fetch private data or change anything.
//
// SYSTEM DESIGN PRINCIPLE
//   Single source of truth, separation of concerns, DRY (one place for each job).
//
// RULES
//   - A server page: no state.
//   - Sections appear in this order: Problems, How, One roof (#features), Found, Dashboard, Payments, Plans, FAQ, CTA.
//   - Menu anchors: features, how, plans, faq.
//
// WHY IT IS USED
//   Used by Route /sell.
//
// PRACTICAL EXAMPLE
//   Open /sell.
//
// DECISIONS
//   Sections as separate files so each can be changed alone (separation of concerns).
//
// WHERE USED
//   Route /sell.
//
// TRADEOFFS
//   Gain: easy to read and change. Cost: many small files.
//
// HOW TO USE
//   Open /sell. To change wording edit lib/sellContent.js; to reorder, move a section here.
//
// REUSE IN FUTURE PROJECTS
//   1. Salon app: same page with the salon words.
//   2. School fee tracker: same.
//   Copy checklist: page + sections + HeroStory + sellContent. No extra packages. Rahisisha-specific: the wording and brand colours. General: the structure.
//
// WHEN SOMETHING GOES WRONG
//   Symptom: a menu link does not jump. Cause: the section id is missing. Symptom: the page looks unstyled. Cause: Tailwind did not scan a file.
//
// EXPLAINED PIECE BY PIECE
//   Metadata, then Navbar, the hero (words + HeroStory), the nine sections in order, then the Footer.
//
// UPDATE (Week 31 Day 5, 11-scene story, strip, waves and call to actions)
//   Added the sliding strip (Ticker) under the hero, the tagline and a Sign in link in the hero, two CtaStrip call to actions (after the problems and after How it works) and the phone-only StickyCta bar, with pb-16 md:pb-0 so the footer is not hidden behind it. The sections now draw waves and lines between them (props in each section file).
//
// UPDATE (Week 31 Day 5, hero fits one screen, no star)
//   Hero made more compact (smaller padding, headline and text) so the hero and the sliding strip fit on one screen.
// =============================================================================
import Link from 'next/link';

import Navbar from '../../components/site/Navbar';
import Footer from '../../components/site/Footer';
import HeroStory from '../../components/site/HeroStory';
import ProblemsSection from '../../components/site/sell/ProblemsSection';
import HowSection from '../../components/site/sell/HowSection';
import OneRoofSection from '../../components/site/sell/OneRoofSection';
import FoundSection from '../../components/site/sell/FoundSection';
import DashboardSection from '../../components/site/sell/DashboardSection';
import PaymentsSection from '../../components/site/sell/PaymentsSection';
import PlansSection from '../../components/site/sell/PlansSection';
import FaqSection from '../../components/site/sell/FaqSection';
import CtaBand from '../../components/site/sell/CtaBand';
import Ticker from '../../components/site/Ticker';
import CtaStrip from '../../components/site/sell/CtaStrip';
import StickyCta from '../../components/site/sell/StickyCta';
import SourceCapture from '../../components/site/SourceCapture';   // (Week 31 Day 5) remembers the ref word (the poster tag) for the signup page
import { HERO, CTA } from '../../lib/sellContent';
import { shareMeta } from '../../lib/shareMeta';   // (Week 31 Day 5) the link-preview card

// The text that Google and WhatsApp previews show for this page.
// (Week 31 Day 5) One object feeds both the browser tab and the WhatsApp card, so they never drift apart.
const SELL_WORDS = {
  title: 'Rahisisha Biashara | Your business website, orders and profit in one place',
  description: 'Get your own business website in minutes. Customers order and pay, and you track orders, payments and profit from your phone. Built for small businesses in Kenya.',
};
export const metadata = {
  ...SELL_WORDS,
  ...shareMeta({ ...SELL_WORDS, path: '/sell' }),
};

// SellPage() -> the Become a seller page: menu, animated hero, then each section in the order a visitor needs it, then the footer.
export default function SellPage() {
  return (
    <div className="min-h-screen bg-white pb-16 md:pb-0">
      <Navbar />
      {/* (Week 31 Day 5) Draws nothing. Remembers where the visitor came from, so a signup from a poster can be counted. */}
      <SourceCapture />

      {/* Hero: words on the left, the animated story on the right (stacked on a phone). */}
      <section className="mx-auto grid max-w-6xl items-center gap-6 px-6 pb-5 pt-4 md:grid-cols-2 md:gap-10 md:pb-6 md:pt-5">
        <div className="text-center md:text-left">
          <div className="mb-3 inline-flex items-center gap-2 rounded-full bg-gray-100 px-4 py-2 text-xs font-semibold text-brand-orange">
            <span className="h-1.5 w-1.5 rounded-full bg-brand-orange" />
            {HERO.badge}
          </div>
          <h1 className="mb-3 font-display text-3xl font-bold leading-tight text-brand-navy md:text-4xl">
            {HERO.line1} <span className="text-brand-orange">{HERO.line2}</span>
          </h1>
          <p className="mx-auto mb-2 max-w-xl text-sm leading-relaxed text-gray-500 md:mx-0 md:text-base">{HERO.sub}</p>
          <p className="mx-auto mb-5 max-w-xl text-sm font-medium leading-relaxed text-brand-navy md:mx-0">{HERO.tagline}</p>
          <div className="flex flex-wrap items-center justify-center gap-3 md:justify-start">
            <Link href={HERO.cta.href} className="rounded-lg bg-brand-orange px-8 py-3 text-sm font-semibold text-white transition-all hover:-translate-y-0.5 hover:bg-brand-orange-dark">{HERO.cta.label}</Link>
            <Link href={HERO.second.href} className="rounded-lg border border-gray-200 px-8 py-3 text-sm font-semibold text-gray-700 transition-all hover:border-brand-orange hover:text-brand-orange">{HERO.second.label}</Link>
            <Link href={HERO.signIn.href} className="px-3 py-3 text-sm font-semibold text-brand-navy underline-offset-4 hover:text-brand-orange hover:underline">{HERO.signIn.label}</Link>
          </div>
          <p className="mt-3 text-xs text-gray-400">{HERO.note}</p>
        </div>
        <HeroStory />
      </section>

      {/* The sliding strip: what Rahisisha Biashara does, from sign up to profit. */}
      <Ticker />

      <ProblemsSection />
      {/* Call to action right after the visitor has seen her own problems. */}
      <CtaStrip cta={CTA.afterProblems} topWave="navy" />
      <HowSection />
      <CtaStrip cta={CTA.afterHow} />
      <OneRoofSection />
      <FoundSection />
      <DashboardSection />
      <PaymentsSection />
      <PlansSection />
      <FaqSection />
      <CtaBand />
      <Footer />
      {/* Phones only: Sign in and Start free stay one thumb away. */}
      <StickyCta />
    </div>
  );
}
