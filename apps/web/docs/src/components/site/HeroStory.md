# HeroStory.js

**FILE: apps/web/src/components/site/HeroStory.js** 

This guide is generated from the file's own header and the comment above every piece of code, so the two always agree. If you change the code, change its comments and re-read this guide.

## RELATED FILES

- [src/components/site/HeroStory.js](../../../../src/components/site/HeroStory.js) : the code itself.
- [apps/web/docs/src/components/site/HeroStory.md](HeroStory.md) : .. the guide for this file
- [apps/web/src/components/site/cartoons.js](../../../../src/components/site/cartoons.js) : .. (no longer used here; now only holds ProblemIcon)
- [apps/web/src/lib/storyArt.js](../../../../src/lib/storyArt.js) : .. the 3D drawings, one scene at a time (added)
- [apps/web/src/hooks/useInView.js](../../../../src/hooks/useInView.js) : .. pauses the story when the hero is off screen (added)
- [apps/web/src/hooks/useSceneCycle.js](../../../../src/hooks/useSceneCycle.js) : .. the timer
- [apps/web/src/lib/sellContent.js](../../../../src/lib/sellContent.js) : .. HERO_SCENES (captions)
- [apps/web/src/app/sell/page.js](../../../../src/app/sell/page.js) : .. places it in the hero
- [apps/web/tests/sellContent.test.mjs](../../../../tests/sellContent.test.mjs) : .. checks the wiring

## WHY THIS FILE EXISTS

The hero picture that plays the story: two problems, then Mama Achieng gets her Rahisisha website, a customer orders and pays, and she sees it all on her dashboard.

## WHY IMPORTANT

The hero is the first thing a visitor sees. Showing the problem and the answer in motion hooks them in seconds.

## DANGER

Heavy animation would slow cheap phones, so only transform and opacity move. Reduced-motion settings are respected (hook), and the captions are readable by screen readers.

## WHAT IT SOLVES

Real life: a shop owner sees her own chaos on screen, then sees the calm after. She taps Start free.

## SYSTEM DESIGN PRINCIPLE

Single source of truth, separation of concerns, DRY (one place for each job).

## SYSTEM DESIGN

Layer: component (client).
  Flow: sell/page.js -> [HeroStory] -> useSceneCycle (timer) + cartoons (drawings) + sellContent (captions).
  It must never fetch private data or change anything.

## RULES

- Five scenes loop.
  - Dots jump to a scene.
  - Reduced motion shows the happy ending only.
  - Captions say problem or Rahisisha way.

## WHY IT IS USED

Used by sell/page.js hero.

## PRACTICAL EXAMPLE

<HeroStory />

## DECISIONS

CSS keyframes in a style tag rather than an animation library: no extra download.

## WHERE USED

sell/page.js hero.

## TRADEOFFS

Gain: lively and light. Cost: the CSS sits inside the component.

## HOW TO USE

Render <HeroStory /> once where the picture should go.

## REUSE IN FUTURE PROJECTS

1. Salon app: same player with booking scenes.
  2. School fee tracker: same with fee scenes.
  Copy checklist: HeroStory + cartoons + useSceneCycle + sceneCycle + words. No extra packages. Rahisisha-specific: the wording and brand colours. General: the structure.

## WHEN SOMETHING GOES WRONG

Symptom: scenes stack or nothing fades. Cause: Tailwind classes missing (check the scan paths). Symptom: no motion. Cause: reduced motion is on.

## EXPLAINED PIECE BY PIECE

KEYFRAMES is the CSS. The component stacks all scenes, shows the current one, draws the caption pill and the dots.

UPDATE (Week 31 Day 5, white-and-blue redesign)
  Now a speech-bubble player: Mama Achieng's line in Kenyan style (say) with plain English under it (en), slower scenes (5.2 seconds), and Back / Next buttons beside the dots. Pressing any control restarts the timer. The old caption now lives in say / en.

UPDATE (Week 31 Day 5, calmer story, no hover shadows, white and grey)
  Smaller card (max-w-sm) so the whole animation fits on screen; slower, softer cross-fade (1 second, ease-in-out) and a gentler pop; the problem chip is now grey instead of red; shows HERO.storyNote under the controls so the story reads as an example, not a promise.

UPDATE (Week 31 Day 5, before / after / thank you, icons, orange sections)
  The chip now reads Before Rahisisha Biashara, After Rahisisha Biashara or Thank you (STORY_LABELS in sellContent), coloured grey, green or orange.
UPDATE (Week 31 Day 5, the 11-scene 3D story)
  Now plays 11 scenes drawn by storyArt.js: the problems, Mama Achieng joining Rahisisha Biashara (a plus sign joins her to Rahisisha Biashara), her website, an order, the dashboard, fees paid, her house and car, and a thank you with a Start free button. Only the CURRENT scene is drawn (sceneMarkup(id)), so the page stays light on cheap phones. The chip colours follow the tone (problem grey, join/welcome/thanks orange, solution green). The story pauses when the hero is scrolled off screen (useInView). The picture is 320 by 200 and the whole card still fits on a phone screen.

UPDATE (Week 31 Day 5, hero fits one screen, no star)
  Story card slightly narrower and the speech bubble tighter so the whole card fits beside the hero words.

UPDATE (Week 31 Day 5, Start free under the picture)
  The Start free button on the thank you scene now sits under the picture instead of over it, because it covered the Asante Rahisisha Biashara banner.
'use client';

## LINE BY LINE

Each block below is the real code. The plain-words explanation is the comment that sits above it in the file.

```js
import { useRef } from 'react';
import Link from 'next/link';
```

Plain words: this block is explained by the comments written inside it (see the code above).

```js
import { sceneMarkup } from '../../lib/storyArt';
import { HERO, HERO_SCENES, STORY_LABELS, CTA } from '../../lib/sellContent';
import { useSceneCycle } from '../../hooks/useSceneCycle';
import { useInView } from '../../hooks/useInView';
```

Plain words: this block is explained by the comments written inside it (see the code above).

```js
const KEYFRAMES = `
@keyframes rbFade { from { opacity: 0; transform: translateY(4px); } to { opacity: 1; transform: translateY(0); } }
.rb-fade { animation: rbFade .9s ease-in-out both; }
@media (prefers-reduced-motion: reduce) { .rb-fade { animation: none; } }
`;
```

The soft fade between scenes. Plain CSS, only opacity and transform move, so it is smooth on cheap phones. Nothing moves when the visitor asked for reduced motion.

```js
const CHIP = {
  problem: 'bg-gray-100 text-gray-600',
  join: 'bg-brand-orange text-white',
  welcome: 'bg-brand-orange text-white',
  solution: 'bg-green-100 text-green-700',
  thanks: 'bg-brand-orange text-white',
};
```

The chip colour for each tone: problem = grey, join / welcome / thanks = orange, solution = green.

```js
export default function HeroStory() {
  const box = useRef(null);
  // inView is false once the hero has scrolled away, so the timer stops and nothing changes in the background.
  const inView = useInView(box);
  const { scene, goTo } = useSceneCycle(HERO_SCENES.length, undefined, !inView);
  const current = HERO_SCENES[scene];
  const last = scene === HERO_SCENES.length - 1;

  return (
    <div ref={box} className="w-full max-w-xs mx-auto md:max-w-[17rem] lg:max-w-xs">
      <style>{KEYFRAMES}</style>
      {/* The speech bubble. min-h keeps the page from jumping when a longer line appears. aria-live lets screen readers follow the story. */}
      <div className="relative mb-2.5 min-h-[76px] rounded-2xl border-2 border-brand-navy bg-white px-3.5 py-2.5" aria-live="polite">
        <p key={`say-${scene}`} className="rb-fade font-display text-[15px] font-semibold leading-snug text-brand-navy">{current.say}</p>
        <p key={`en-${scene}`} className="rb-fade mt-1 text-xs text-gray-500">{current.en}</p>
        <span className="absolute -bottom-[9px] left-12 h-4 w-4 rotate-45 border-b-2 border-r-2 border-brand-navy bg-white" aria-hidden="true" />
      </div>
      {/* The picture. Only the current scene is drawn. key makes it fade in again every time the scene changes. The markup is written by us in storyArt.js, never by a visitor, so it is safe to insert. */}
      <div className="relative overflow-hidden rounded-3xl ring-1 ring-black/10">
        <svg key={current.id} role="img" aria-label={current.caption} viewBox="0 0 320 200" className="rb-fade block h-auto w-full" dangerouslySetInnerHTML={{ __html: sceneMarkup(current.id) }} />
      </div>
      {/* On the last scene (thank you) the Start free button sits UNDER the picture, so it never covers the Asante Rahisisha Biashara banner. */}
      {last && (
        <Link href={CTA.start.href} className="mt-3 block rounded-full bg-brand-orange px-6 py-2.5 text-center text-sm font-semibold text-white transition-colors hover:bg-brand-orange-dark active:scale-95">{CTA.start.label}</Link>
      )}
      {/* The chip says where the story is: before, joining, welcome, after, thank you. */}
      <div className="mt-3 flex items-center justify-between gap-2">
        <span className={`rounded-full px-3 py-1 text-[11px] font-semibold ${CHIP[current.tone] || CHIP.solution}`}>
          {STORY_LABELS[current.tone]}
        </span>
        {/* Dots: tap one to jump to that scene. */}
        <div className="flex items-center gap-1">
          {HERO_SCENES.map((s, i) => (
            <button key={s.id} type="button" onClick={() => goTo(i)} aria-label={`Show scene ${i + 1}`} className={`h-2 rounded-full transition-all ${i === scene ? 'w-5 bg-brand-orange' : 'w-2 bg-gray-300 hover:bg-gray-400'}`} />
          ))}
        </div>
        <div className="flex gap-1.5">
          <button type="button" onClick={() => goTo(scene - 1)} className="rounded-lg border border-gray-200 px-3 py-1 text-xs font-medium text-brand-navy transition-colors hover:border-brand-orange hover:text-brand-orange active:bg-gray-50">Back</button>
          <button type="button" onClick={() => goTo(scene + 1)} className="rounded-lg bg-brand-navy px-3 py-1 text-xs font-medium text-white transition-colors hover:bg-brand-navy-light active:bg-brand-orange">Next</button>
        </div>
      </div>
      {/* An honest line: the story shows what is possible, it is not a promise of results. */}
      <p className="mt-2 text-center text-[11px] text-gray-400">{HERO.storyNote}</p>
    </div>
  );
}
```

HeroStory() -> the story player: Mama Achieng speaks in a speech bubble (Kenyan style, with plain English under it), the 3D picture changes, and Back / Next let a visitor go at her own pace. It plays by itself, slowly, and pauses when off screen.

## WHEN SOMETHING GOES WRONG / WHEN A TEST FAILS

Symptom: scenes stack or nothing fades. Cause: Tailwind classes missing (check the scan paths). Symptom: no motion. Cause: reduced motion is on.

## If you only read this part

- **Why This File Exists:**   The hero picture that plays the story: two problems, then Mama Achieng gets her Rahisisha website, a customer orders and pays, and she sees it all on her dashboard.
- **What It Solves:**   Real life: a shop owner sees her own chaos on screen, then sees the calm after. She taps Start free.
- **How To Use:**   Render <HeroStory /> once where the picture should go.
