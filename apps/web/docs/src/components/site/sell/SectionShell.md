# SectionShell.js

**FILE: apps/web/src/components/site/sell/SectionShell.js** 

This guide is generated from the file's own header and the comment above every piece of code, so the two always agree. If you change the code, change its comments and re-read this guide.

## RELATED FILES

- [src/components/site/sell/SectionShell.js](../../../../../src/components/site/sell/SectionShell.js) : the code itself.
- [apps/web/docs/src/components/site/sell/SectionShell.md](SectionShell.md) : .. the guide for this file
- [apps/web/src/components/site/sell/ProblemsSection.js](../../../../../src/components/site/sell/ProblemsSection.js) : and the other section files  .. all use it
- [apps/web/src/app/sell/page.js](../../../../../src/app/sell/page.js) : .. the page that stacks them
- [apps/web/src/components/site/sell/SectionWave.js](../../../../../src/components/site/sell/SectionWave.js) : .. the wave at the top (added)
- [apps/web/src/lib/sellContent.js](../../../../../src/lib/sellContent.js) : .. SECTIONS (the numbered labels, added)
- [apps/web/tailwind.config.js](../../../../../tailwind.config.js) : .. brand colours

## WHY THIS FILE EXISTS

One wrapper for spacing, background colour and the centred heading, so every section looks like it belongs to the same page.

## WHY IMPORTANT

Without it each section would repeat the same padding and heading classes (DRY).

## DANGER

A wrong tone name falls back to white instead of crashing. scroll-mt-16 keeps a section heading from hiding under the sticky menu after a jump.

## WHAT IT SOLVES

Real life: the Problems section is orange and the Plans section is cream, but both have the same spacing.

## SYSTEM DESIGN PRINCIPLE

Single source of truth, separation of concerns, DRY (one place for each job).

## SYSTEM DESIGN

Layer: component.
  Flow: sell/page.js -> [SectionShell] -> section content.
  It must never fetch private data or change anything.

## RULES

- id is the menu anchor.
  - Four tones only.
  - Heading is optional.

## WHY IT IS USED

Used by All section files.

## PRACTICAL EXAMPLE

<SectionShell id="how" tone="cream" title="How it works">...</SectionShell>

## DECISIONS

A tone prop with four fixed looks, instead of free class strings, keeps the page consistent.

## WHERE USED

All section files.

## TRADEOFFS

Gain: consistency. Cost: a new look needs a new tone here.

## HOW TO USE

Wrap section content; pass id, tone, title and sub.

## REUSE IN FUTURE PROJECTS

1. Salon app: same shell for its landing page.
  2. School fee tracker: same.
  Copy checklist: file + brand colours in tailwind.config. No extra packages. Rahisisha-specific: the wording and brand colours. General: the structure.

## WHEN SOMETHING GOES WRONG

Symptom: the menu jump hides the heading. Cause: scroll-mt removed. Symptom: wrong colour. Cause: tone name misspelled.

## EXPLAINED PIECE BY PIECE

TONES maps a tone to its classes; the component draws section, centred heading and children.

UPDATE (Week 31 Day 5, white-and-blue redesign)
  The navy tone's subtitle is a lighter grey (text-gray-300) so it reads clearly on the blue.

UPDATE (Week 31 Day 5, numbered labels and section breaks)
  New numbered label pill above each heading ("1 The problem" ... "8 Questions") taken from SECTIONS in sellContent by the section id. New optional props: topWave (a soft SectionWave in the colour of the section above, used where white meets navy or orange) and line (a thin grey line between two white sections). The padding moved to an inner div so the wave sits flush at the top. Existing props and tones are unchanged.

## LINE BY LINE

Each block below is the real code. The plain-words explanation is the comment that sits above it in the file.

```js
import SectionWave from './SectionWave';
import { SECTIONS } from '../../../lib/sellContent';
```

Plain words: this block is explained by the comments written inside it (see the code above).

```js
const TONES = {
  white: { bg: 'bg-white', title: 'text-brand-navy', sub: 'text-gray-500', pill: 'bg-gray-100 text-brand-navy', num: 'bg-brand-orange text-white' },
  cream: { bg: 'bg-brand-cream', title: 'text-brand-navy', sub: 'text-gray-600', pill: 'bg-white text-brand-navy', num: 'bg-brand-orange text-white' },
  orange: { bg: 'bg-brand-orange', title: 'text-white', sub: 'text-orange-100', pill: 'bg-white/20 text-white', num: 'bg-white text-brand-orange' },
  navy: { bg: 'bg-brand-navy', title: 'text-white', sub: 'text-gray-300', pill: 'bg-white/10 text-white', num: 'bg-brand-orange text-white' },
};
```

SectionShell({ id, tone, title, sub, children }) -> the wrapper every section of /sell uses: spacing, background, centred heading. tone: 'white' | 'cream' | 'orange' | 'navy'. The id is the anchor the menu jumps to (for example #how).

```js
export default function SectionShell({ id, tone = 'white', title, sub, topWave, line = false, children }) {
  const t = TONES[tone] || TONES.white;
  // The numbered label ("2 How it works"). No entry in SECTIONS means no label, so other pages can reuse the shell.
  const label = SECTIONS[id];
  return (
    <section id={id} className={`${t.bg} scroll-mt-16 ${line ? 'border-t border-gray-100' : ''}`}>
      {topWave && <SectionWave color={topWave} />}
      <div className="px-6 py-16">
        <div className="max-w-6xl mx-auto">
          {(title || sub) && (
            <div className="text-center mb-10">
              {label && (
                <span className={`mb-4 inline-flex items-center gap-2 rounded-full py-1 pl-1 pr-3.5 text-xs font-semibold ${t.pill}`}>
                  <span className={`flex h-6 w-6 items-center justify-center rounded-full text-[11px] ${t.num}`}>{label.n}</span>
                  {label.label}
                </span>
              )}
              {title && <h2 className={`font-display text-3xl md:text-4xl font-bold mb-3 ${t.title}`}>{title}</h2>}
              {sub && <p className={`text-sm md:text-base max-w-2xl mx-auto ${t.sub}`}>{sub}</p>}
            </div>
          )}
          {children}
        </div>
      </div>
    </section>
  );
}
```

SectionShell({ id, tone, title, sub, topWave, line, children }) -> the coloured band that wraps one section. id = the anchor the menu jumps to; it also picks the numbered label from SECTIONS (for example "1 The problem"). topWave = the colour of the section ABOVE ('white' | 'navy' | 'orange'): draws a soft wave at the top so the two colours meet in a curve. line = true draws a thin grey line at the top instead (for two white sections in a row).

## WHEN SOMETHING GOES WRONG / WHEN A TEST FAILS

Symptom: the menu jump hides the heading. Cause: scroll-mt removed. Symptom: wrong colour. Cause: tone name misspelled.

## If you only read this part

- **Why This File Exists:**   One wrapper for spacing, background colour and the centred heading, so every section looks like it belongs to the same page.
- **What It Solves:**   Real life: the Problems section is orange and the Plans section is cream, but both have the same spacing.
- **How To Use:**   Wrap section content; pass id, tone, title and sub.
