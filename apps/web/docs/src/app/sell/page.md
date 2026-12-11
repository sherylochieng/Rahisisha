**FILE: apps/web/src/app/sell/page.js**

## RELATED FILES

- [apps/web/src/app/sell/page.js](../../../../src/app/sell/page.js) (the page itself)
- [apps/web/src/components/site/Navbar.js](../../../../src/components/site/Navbar.js) (its section links now start with /sell)
- [apps/web/src/components/site/Footer.js](../../../../src/components/site/Footer.js) (same)
- [apps/web/src/app/(market)/page.js](../../../../src/app/%28market%29/page.js) (the marketplace home that took over the address /)

## WHY THIS FILE EXISTS

This is the owner landing page (features, services, about, Sign up). It used to be `src/app/page.js` at the address `/`. The marketplace home now owns `/`, so the landing page moved here and is reached by Start selling, Become a seller and See all prices.

## WHAT CHANGED WHEN IT MOVED

Only the position and the import paths: `../components/site/...` became `../../components/site/...`, because the file is one folder deeper. A three-line comment at the top says so. The page body is unchanged. It was moved with `git mv`, so its history is kept.

## WHEN SOMETHING GOES WRONG

Symptom: the landing page shows but section links jump to the marketplace. Cause: a link still says `/#features`. Fix: it must say `/sell#features`.

## IF YOU ONLY READ THIS PART

Owners and sellers land on `/sell`. Shoppers land on `/`.

## UPDATE (Week 31 Day 5, Become a seller revamp)

The page was rewritten. The old text promised AI replies, AI photo enhancement and automatic STK push, which are not built yet, so those claims were removed from the page. The unfinished things now appear only as Coming soon. The old sections (Problem, Demo, Features, Services) were replaced by the sections below. The old explanation above is kept as history.

**FILE: apps/web/src/app/sell/page.js** 

This guide is generated from the file's own header and the comment above every piece of code, so the two always agree. If you change the code, change its comments and re-read this guide.

## RELATED FILES

- [src/app/sell/page.js](../../../../src/app/sell/page.js) : the code itself.
- [apps/web/docs/src/app/sell/page.md](page.md) : .. the guide for this file
- [apps/web/src/lib/sellContent.js](../../../../src/lib/sellContent.js) : .. all the words
- [apps/web/src/components/site/HeroStory.js](../../../../src/components/site/HeroStory.js) : .. the animated story
- apps/web/src/components/site/sell/*.js : .. the sections in order (guide written alongside the delivery)
- [apps/web/src/components/site/Navbar.js](../../../../src/components/site/Navbar.js) : and Footer.js  .. top and bottom
- [apps/web/tests/sellContent.test.mjs](../../../../tests/sellContent.test.mjs) : .. checks the wiring

## WHY THIS FILE EXISTS

The public pitch page at /sell. Rewritten so it only says what works today, tells a story, and shows the benefits.

## WHY IMPORTANT

It is where visitors decide whether to sign up.

## DANGER

The old page promised AI replies, AI photos and automatic STK push that are not built. Those claims were removed on purpose; the unfinished things now appear only under Coming soon.

## WHAT IT SOLVES

Real life: a shop owner sees her own chaos in the hero, scrolls through the answer, and taps Start free.

## SYSTEM DESIGN PRINCIPLE

Single source of truth, separation of concerns, DRY (one place for each job).

## SYSTEM DESIGN

Layer: page (server).
  Flow: visitor -> [sell/page.js] -> HeroStory + sections -> sellContent words.
  It must never fetch private data or change anything.

## RULES

- A server page: no state.
  - Sections appear in this order: Problems, How, One roof (#features), Found, Dashboard, Payments, Plans, FAQ, CTA.
  - Menu anchors: features, how, plans, faq.

## WHY IT IS USED

Used by Route /sell.

## PRACTICAL EXAMPLE

Open /sell.

## DECISIONS

Sections as separate files so each can be changed alone (separation of concerns).

## WHERE USED

Route /sell.

## TRADEOFFS

Gain: easy to read and change. Cost: many small files.

## HOW TO USE

Open /sell. To change wording edit lib/sellContent.js; to reorder, move a section here.

## REUSE IN FUTURE PROJECTS

1. Salon app: same page with the salon words.
  2. School fee tracker: same.
  Copy checklist: page + sections + HeroStory + sellContent. No extra packages. Rahisisha-specific: the wording and brand colours. General: the structure.

## WHEN SOMETHING GOES WRONG

Symptom: a menu link does not jump. Cause: the section id is missing. Symptom: the page looks unstyled. Cause: Tailwind did not scan a file.

## EXPLAINED PIECE BY PIECE

Metadata, then Navbar, the hero (words + HeroStory), the nine sections in order, then the Footer.

## LINE BY LINE

Each block below is the real code. The plain-words explanation is the comment that sits above it in the file.

```js
import Link from 'next/link';
```

Plain words: this block is explained by the comments written inside it (see the code above).

```js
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
import { HERO } from '../../lib/sellContent';
```

Plain words: this block is explained by the comments written inside it (see the code above).

```js
export const metadata = {
  title: 'Rahisisha Biashara | Your business website, orders and profit in one place',
  description: 'Get your own business website in minutes. Customers order and pay, and you track orders, payments and profit from your phone. Built for small businesses in Kenya.',
};
```

The text that Google and WhatsApp previews show for this page.

```js
export default function SellPage() {
  return (
    <div className="min-h-screen bg-white">
      <Navbar />

      {/* Hero: words on the left, the animated story on the right (stacked on a phone). */}
      <section className="mx-auto grid max-w-6xl items-center gap-10 px-6 pb-16 pt-12 md:grid-cols-2 md:pt-20">
        <div className="text-center md:text-left">
          <div className="mb-6 inline-flex items-center gap-2 rounded-full bg-brand-cream px-4 py-2 text-xs font-semibold text-brand-orange">
            <span className="h-1.5 w-1.5 rounded-full bg-brand-orange" />
            {HERO.badge}
          </div>
          <h1 className="mb-5 font-display text-4xl font-bold leading-tight text-brand-navy md:text-5xl">
            {HERO.line1} <span className="text-brand-orange">{HERO.line2}</span>
          </h1>
          <p className="mx-auto mb-8 max-w-xl text-base leading-relaxed text-gray-500 md:mx-0 md:text-lg">{HERO.sub}</p>
          <div className="flex flex-wrap items-center justify-center gap-3 md:justify-start">
            <Link href={HERO.cta.href} className="rounded-lg bg-brand-orange px-8 py-3.5 text-sm font-semibold text-white transition-all hover:-translate-y-0.5 hover:bg-brand-orange-dark hover:shadow-lg hover:shadow-orange-200">{HERO.cta.label}</Link>
            <Link href={HERO.second.href} className="rounded-lg border border-gray-200 px-8 py-3.5 text-sm font-semibold text-gray-700 transition-all hover:border-brand-orange hover:text-brand-orange">{HERO.second.label}</Link>
          </div>
          <p className="mt-4 text-xs text-gray-400">{HERO.note}</p>
        </div>
        <HeroStory />
      </section>

      <ProblemsSection />
      <HowSection />
      <OneRoofSection />
      <FoundSection />
      <DashboardSection />
      <PaymentsSection />
      <PlansSection />
      <FaqSection />
      <CtaBand />
      <Footer />
    </div>
  );
}
```

SellPage() -> the Become a seller page: menu, animated hero, then each section in the order a visitor needs it, then the footer.

## WHEN SOMETHING GOES WRONG / WHEN A TEST FAILS

Symptom: a menu link does not jump. Cause: the section id is missing. Symptom: the page looks unstyled. Cause: Tailwind did not scan a file.

## If you only read this part

- **Why This File Exists:**   The public pitch page at /sell. Rewritten so it only says what works today, tells a story, and shows the benefits.
- **What It Solves:**   Real life: a shop owner sees her own chaos in the hero, scrolls through the answer, and taps Start free.
- **How To Use:**   Open /sell. To change wording edit lib/sellContent.js; to reorder, move a section here.

## UPDATE (Week 31 Day 5, white-and-blue redesign)

The page keeps the same sections in the same order. What changed is the look and the hero:

- **White is the main colour.** The hero, How it works, One roof, Found, Payments, Plans and FAQ are white. How it works and Found put their small cards inside one large curved cream card ([CurvedCard](../../components/site/sell/CurvedCard.md)).
- **Two navy-blue sections** (the brand navy #0F172A): the problems section (now with a photo slot on every card, see [PhotoSlot](../../components/site/sell/PhotoSlot.md)) and the dashboard section. The closing band is navy too.
- **The hero story speaks.** [HeroStory](../../components/site/HeroStory.md) shows Mama Achieng's line in a big speech bubble, in everyday Kenyan Swahili and English, with plain English under it, plus Back and Next buttons. Scenes last 5.2 seconds. All words live in `HERO_SCENES` in [sellContent](../../lib/sellContent.md).
- **Photos later.** Each problem card and each sample item has `photo: null` in sellContent. Save a photo in `apps/web/public/images/sell/`, put its path in that field, and the card shows it. A test checks the file exists.

Nothing was removed from this guide by this update.

## UPDATE (Week 31 Day 5, calmer story, white and grey)

- **Story is gentler and ends happy.** The two problem scenes are softer (light grey, no alarm colours). After the website, order and dashboard scenes there are two new ones: fees (school fees, rent and shopping paid) and car (a small business car, nothing lost). A small line under the player says it is a story of what is possible.
- **Plain white and light grey** replace the light orange tint on cards, badges and photo slots.
- **No shadow on hover.** Cards still lift, tilt and get an orange edge.
- **Smaller hero card** so the whole animation fits on screen, with slower, softer fades.

Nothing was removed from this guide by this update.

## UPDATE (Week 31 Day 5, before / after / thank you, icons, orange sections)

- **The story now has three parts.** The chip says Before Rahisisha Biashara (grey), After Rahisisha Biashara (green), then Thank you (orange). The last of the eight scenes shows Mama Achieng and two children jumping for joy under "Asante, Rahisisha Biashara!". The characters are original drawings in a bright, joyful style, with headbands, bead collars and kitenge dots.
- **How it works:** the big curved card is orange, the small cards stay white, and each step has an icon (shop, share, phone) with a small "Step n" label. See [SellIcon](../../components/site/sell/SellIcon.md).
- **Customers find you:** the whole section is orange; its light-grey curved card and white small cards stay as they were. Each card has an icon (pin, globe, shield) instead of a dot.

Nothing was removed from this guide by this update.

## UPDATE (Week 31 Day 5, the 11-scene 3D story, sliding strip, waves and call to actions)

- **Hero.** The words now include a tagline ("Grow your business and succeed with Rahisisha Biashara, the business management system made for you.") and a quiet **Sign in** link next to Start free and See how it works. The story beside it is [HeroStory](../../components/site/HeroStory.md): 11 lightweight 3D-style scenes drawn by [storyArt](../../lib/storyArt.md): a friend's tip, lost messages, no track of sales, signing up, the plus sign joining the Seller and Rahisisha Biashara, the website, an order, the dashboard, fees paid, "Nimetajirika na Rahisisha Biashara!" with a smiling house and car, and a thank you with Start free.
- **Sliding strip.** [Ticker](../../components/site/Ticker.md) sits right under the hero and slides what Rahisisha Biashara does, starting with "Omoka na Rahisisha Biashara". It only lists things that work today.
- **Clear breaks.** Each section has a numbered label (1 The problem ... 8 Questions) from [SectionShell](../../components/site/sell/SectionShell.md). Where white meets navy or orange a soft [SectionWave](../../components/site/sell/SectionWave.md) joins them; between two white sections there is a thin line.
- **Call to actions.** Six places: the top menu (Sign in and Start free), the hero and the end of the story, [CtaStrip](../../components/site/sell/CtaStrip.md) after the problems ("Sound like you? Open my website") and after How it works ("Sign up in 2 minutes"), the phone-only [StickyCta](../../components/site/sell/StickyCta.md) bar, and the closing [CtaBand](../../components/site/sell/CtaBand.md) with an "Already selling with us? Sign in" card. The page wrapper adds pb-16 md:pb-0 so the phone bar never hides the footer.
- **When something goes wrong:** the footer hidden on a phone means the wrapper lost pb-16 md:pb-0; a wave in the wrong colour means topWave does not match the section above.

Nothing was removed from this guide by this update.

## UPDATE (Week 31 Day 5, hero fits one screen, no star)

The hero is more compact (smaller padding, headline and text, narrower story card) so the hero and the sliding strip show together on one screen. The "Omoka na Rahisisha Biashara" pill in the strip has no star icon any more. Nothing was removed from this guide by this update.

## UPDATE (Week 31 Day 5, Open Graph: the WhatsApp link-preview card)

RELATED: [shareMeta.js](../../../../src/lib/shareMeta.js) · [its guide](../../lib/shareMeta.md) · [shareWiring test](../../../../tests/shareWiring.test.mjs)

**What changed.** The /sell words moved into one object (SELL_WORDS), unchanged, and the card is added with its address '/sell'.

**LINE BY LINE (the new code).**

```js
const SELL_WORDS = { title: '...', description: '...' };
export const metadata = {
  ...SELL_WORDS,
  ...shareMeta({ ...SELL_WORDS, path: '/sell' }),
};
```

Reading it: `shareMeta(...)` returns two objects, `openGraph` (read by WhatsApp and Facebook) and `twitter` (read by X). The three dots (`...`) spread them into the metadata, next to the title and description you already had. Because they are added beside the old lines, your browser tab title did not change.

**Real life.** Someone pastes this page's link in a WhatsApp group. WhatsApp reads these tags and draws a card with the title, one sentence and the picture, instead of a bare address.

**When something goes wrong.** Symptom: the card points to the home page. Cause: path is not '/sell'. WhatsApp and Facebook keep an old copy of a card for a while: paste the link into the Facebook Sharing Debugger and press "Scrape Again" to refresh it.

**Reuse in another project.** Any Next.js site with a shareable page (a salon booking page, a school fee portal): import a helper like shareMeta and spread it in generateMetadata. Copy shareMeta.js, siteUrl.js and one 1200x630 picture.

Nothing was removed from this guide by this update.

---

## UPDATE (Week 31 Day 5): the page remembers where the visitor came from

RELATED FILES
- [apps/web/src/lib/signupSource.js](../../../../src/lib/signupSource.js): all the rules and labels
- [apps/web/src/components/admin/SourceChip.js](../../../../src/components/admin/SourceChip.js): the one pill
- [apps/web/tests/signupSourceWiring.test.mjs](../../../../tests/signupSourceWiring.test.mjs): checks the wiring

---

WHY THIS CHANGED

The poster join QR now opens the seller page with a source word (/sell?ref=poster). To measure the posters, the platform admin must see where each shop joined from. Nothing existing was removed or reworded except the lines listed below.

---

WHAT CHANGED

A tiny SourceCapture component sits at the top of the page. It draws nothing and remembers ?ref= in the browser.

---

LINES ADDED (all with a Week 31 Day 5 comment above them)

- the import of SourceCapture
- one <SourceCapture /> line

---

LINES REMOVED OR CHANGED, AND WHY

Nothing removed. The page stays a static server page.

---

SAFETY

No cookie, no server call, no personal data.

---

TESTS

tests/signupSourceWiring.test.mjs test 1.

---

WHEN SOMETHING GOES WRONG

Symptom: poster signups show No source. Cause: SourceCapture was removed from the page.
