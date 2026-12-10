// =============================================================================
// FILE: apps/web/src/components/site/sell/CurvedCard.js   (Week 31 Day 5, the large curved card)
// =============================================================================
//
// RELATED FILES
//   apps/web/docs/src/components/site/sell/CurvedCard.md  .. the guide for this file
//   apps/web/src/components/site/sell/HowSection.js  .. holds the three steps
//   apps/web/src/components/site/sell/DashboardSection.js  .. holds the four dashboard tiles
//   apps/web/src/components/site/sell/FoundSection.js  .. holds the three discover cards
//   apps/web/src/components/site/sell/SectionShell.js  .. the section it sits inside
//   apps/web/tests/sellContent.test.mjs  .. checks the sections use it
//
// WHY THIS FILE EXISTS
//   The big rounded card that holds a group of small cards, the "card inside a card" look you asked for.
//
// WHY IMPORTANT
//   It gives the page rhythm: flat sections, then soft curved blocks, so it feels friendly and not like a table.
//
// DANGER
//   Used on a section whose background is the same colour as the card, it would vanish. Light grey shows on white; white shows on navy.
//
// WHAT IT SOLVES
//   Real life: the three How it works steps sit together inside one light-grey curved card, so they read as one story.
//
// SYSTEM DESIGN
//   Layer: component.
//   Flow: Section -> SectionShell -> [CurvedCard] -> small LiftCards.
//   It must never fetch private data or change anything.
//
// SYSTEM DESIGN PRINCIPLE
//   Composition (a wrapper that holds other components), DRY.
//
// RULES
//   - Two tones only.
//   - Rounder on bigger screens.
//   - No content of its own: it only wraps.
//
// WHY IT IS USED
//   Used by HowSection.js, DashboardSection.js, FoundSection.js.
//
// PRACTICAL EXAMPLE
//   <CurvedCard tone="grey">...cards...</CurvedCard>
//
// DECISIONS
//   One wrapper component instead of repeating the long rounded classes in three sections (DRY).
//
// WHERE USED
//   HowSection.js, DashboardSection.js, FoundSection.js.
//
// TRADEOFFS
//   Gain: one place to change the curve. Cost: a new colour needs a new tone here.
//
// HOW TO USE
//   Wrap your small cards: <CurvedCard tone="white">...</CurvedCard>. Put it inside a SectionShell.
//
// REUSE IN FUTURE PROJECTS
//   1. Salon app: wrap the service cards in a curved card on the landing page.
//   2. School fee tracker: wrap the plan cards.
//   Copy checklist: file only. No extra packages. Rahisisha-specific: the wording and brand colours. General: the structure.
//
// WHEN SOMETHING GOES WRONG
//   Symptom: card has no curve. Cause: the class string was built from pieces and Tailwind did not see it. Symptom: card invisible. Cause: same colour as its section.
//
// EXPLAINED PIECE BY PIECE
//   A TONES map gives the colour class; the div adds the big radius, padding and a soft ring.
//
// UPDATE (Week 31 Day 5, calmer story, no hover shadows, white and grey)
//   Tones are now grey (very light grey) and white, replacing the light orange cream.
//
// UPDATE (Week 31 Day 5, before / after / thank you, icons, orange sections)
//   New orange tone, used by How it works.
// =============================================================================
// CurvedCard({ tone, children, className }) -> one large, softly curved card that holds a group of small cards.
// tone: 'grey' (a very light grey card, used on white sections) 'orange' (the brand orange, used for How it works) or 'white' (a white card, used on the navy section). Unknown tones fall back to grey.
// The full class strings are written out whole so Tailwind can see them.
const TONES = {
  grey: 'bg-gray-50',
  orange: 'bg-brand-orange',
  white: 'bg-white',
};

export default function CurvedCard({ tone = 'grey', children, className = '' }) {
  return (
    <div className={`${TONES[tone] || TONES.grey} rounded-[2rem] p-5 shadow-sm ring-1 ring-black/5 md:rounded-[3rem] md:p-10 ${className}`}>
      {children}
    </div>
  );
}
