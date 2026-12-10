# cartoons.js

**FILE: apps/web/src/components/site/cartoons.js** 

This guide is generated from the file's own header and the comment above every piece of code, so the two always agree. If you change the code, change its comments and re-read this guide.

## RELATED FILES

- [src/components/site/cartoons.js](../../../../src/components/site/cartoons.js) : the code itself.
- [apps/web/docs/src/components/site/cartoons.md](cartoons.md) : .. the guide for this file
- [apps/web/src/lib/storyArt.js](../../../../src/lib/storyArt.js) : .. the hero story drawings now live there (3D style)
- [apps/web/src/components/site/sell/ProblemsSection.js](../../../../src/components/site/sell/ProblemsSection.js) : .. uses ProblemIcon
- [apps/web/src/lib/sellContent.js](../../../../src/lib/sellContent.js) : .. PROBLEMS icon names
- [apps/web/tests/sellContent.test.mjs](../../../../tests/sellContent.test.mjs) : .. checks the page uses only ProblemIcon from here

## WHY THIS FILE EXISTS

All the SVG cartoons in one file: the owner, the customer, five story scenes and four problem icons.

## WHY IMPORTANT

They are the story. Without them the page is only text.

## DANGER

A scene id in sellContent with no drawing here would show an empty hero; the test checks this.

## WHAT IT SOLVES

Real life: the owner goes from sweating over 99+ chats to relaxed with her dashboard.

## SYSTEM DESIGN PRINCIPLE

Separation of concerns (drawing apart from timing), DRY (characters drawn once).

## SYSTEM DESIGN

Layer: component.
  Flow: HeroStory -> [cartoons SCENE_ART[id]] -> SVG.
  It must never fetch private data or change anything.

## RULES

- Original characters only.
  - Plain SVG with aria-label, no image files.
  - rb-* classes are animated elsewhere and harmless without it.

## WHY IT IS USED

Used by HeroStory.js, ProblemsSection.js.

## PRACTICAL EXAMPLE

SCENE_ART.chats is the first scene.

## DECISIONS

SVG in code (instant, sharp on any phone, no copyright worries) rather than image files.

## WHERE USED

HeroStory.js, ProblemsSection.js.

## TRADEOFFS

Gain: tiny and crisp. Cost: changing a drawing means editing SVG; for real photos use image files later.

## HOW TO USE

Draw SCENE_ART[sceneId] or <ProblemIcon name="chat" />.

## REUSE IN FUTURE PROJECTS

1. Salon app: swap the notebook for an appointment book.
  2. School fee tracker: swap for a fee ledger.
  Copy checklist: file + the keyframes in HeroStory. No extra packages. Rahisisha-specific: the wording and brand colours. General: the structure.

## WHEN SOMETHING GOES WRONG

Symptom: nothing moves. Cause: the rb- keyframes (in HeroStory) are missing. Symptom: a scene is blank. Cause: id mismatch.

## EXPLAINED PIECE BY PIECE

Owner and Customer are characters; each SCENE_ART entry is one 320x230 picture; ProblemIcon is the small round icon.

UPDATE (Week 31 Day 5, white-and-blue redesign)
  ProblemIcon takes an optional size (40 by default) so the photo cards can show it bigger.

UPDATE (Week 31 Day 5, calmer story, no hover shadows, white and grey)
  Problem scenes calmed (light grey background, no sweat drop, no red alarms). Happy scenes are on plain white. Two new scenes: fees (school fees, rent and shopping paid) and car (a small business car, nothing lost).

UPDATE (Week 31 Day 5, before / after / thank you, icons, orange sections)
  New Kid character and Owner mood cheer (fists up); the owner now wears a headband, a bead collar and kitenge dots. New last scene thanks: Mama Achieng and two children jumping for joy under Asante, Rahisisha Biashara. Style inspired by joyful African children's illustrations; every drawing is original SVG.
UPDATE (Week 31 Day 5, 3D story)
  The hero story moved to src/lib/storyArt.js (11 lightweight 3D-style scenes). The old flat characters and scenes (Owner, Customer, Kid, Bubble, SCENE_ART, about 186 lines) were removed here because nothing uses them any more; the file now holds only ProblemIcon. The earlier UPDATE notes above describe the old drawings and are kept as history.
All the cartoon drawings of the Become a seller page. Plain SVG, no image files, so they load instantly and stay sharp.

## LINE BY LINE

Each block below is the real code. The plain-words explanation is the comment that sits above it in the file.

```js
const SKIN = '#8d5a3b';
const INK = '#0f172a';
const ORANGE = '#f97316';
```

Plain words: this block is explained by the comments written inside it (see the code above).

```js
export function ProblemIcon({ name, size = 40 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 36 36" aria-hidden="true">
      <circle cx="18" cy="18" r="17" fill="#fff" />
      {name === 'chat' && (<><rect x="8" y="9" width="14" height="9" rx="4" fill={ORANGE} /><rect x="14" y="19" width="14" height="9" rx="4" fill={INK} /></>)}
      {name === 'profit' && <path d="M9 24l6-7 5 4 7-9" stroke="#16a34a" strokeWidth="3" fill="none" strokeLinecap="round" />}
      {name === 'people' && (<><circle cx="14" cy="15" r="4" fill={SKIN} /><circle cx="23" cy="15" r="4" fill={INK} /><path d="M8 27q6-8 12 0M16 27q6-8 12 0" fill={ORANGE} /></>)}
      {name === 'clock' && (<><circle cx="18" cy="19" r="9" fill="none" stroke={INK} strokeWidth="2.5" /><path d="M18 13v6l4 2" stroke={ORANGE} strokeWidth="2.5" fill="none" strokeLinecap="round" /></>)}
    </svg>
  );
}
```

ProblemIcon({ name, size }) -> a round icon (size in pixels, 40 by default; the photo cards on the blue section use a bigger one) for the problem cards. name: chat | profit | people | clock.

## WHEN SOMETHING GOES WRONG / WHEN A TEST FAILS

Symptom: nothing moves. Cause: the rb- keyframes (in HeroStory) are missing. Symptom: a scene is blank. Cause: id mismatch.

## If you only read this part

- **Why This File Exists:**   All the SVG cartoons in one file: the owner, the customer, five story scenes and four problem icons.
- **What It Solves:**   Real life: the owner goes from sweating over 99+ chats to relaxed with her dashboard.
- **How To Use:**   Draw SCENE_ART[sceneId] or <ProblemIcon name="chat" />.
