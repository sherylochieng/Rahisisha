// =============================================================================
// FILE: apps/web/src/lib/sceneCycle.js   (Week 31 Day 5, rules for the hero story animation)
// =============================================================================
//
// RELATED FILES
//   apps/web/docs/src/lib/sceneCycle.md  .. the guide for this file
//   apps/web/tests/sceneCycle.test.mjs  .. tests the rules
//   apps/web/src/hooks/useSceneCycle.js  .. the timer that uses these rules
//   apps/web/src/components/site/HeroStory.js  .. the animated hero
//
// WHY THIS FILE EXISTS
//   Which scene comes next in the hero story, and how long each one stays.
//
// WHY IMPORTANT
//   A wrong index would show an empty hero.
//
// DANGER
//   Out-of-range numbers must never reach the picture list; clampScene guarantees that.
//
// WHAT IT SOLVES
//   Real life: after scene 5 the story loops to scene 1 instead of going blank.
//
// SYSTEM DESIGN
//   Layer: lib (pure data or rules).
//   Flow: HeroStory -> useSceneCycle -> [sceneCycle] rules.
//   It must never fetch private data or change anything.
//
// SYSTEM DESIGN PRINCIPLE
//   Single source of truth, separation of concerns, DRY (one place for each job).
//
// RULES
//   - Loops after the last scene.
//   - Bad input gives scene 0.
//
// WHY IT IS USED
//   Used by useSceneCycle.js
//
// PRACTICAL EXAMPLE
//   nextScene(4, 5) -> 0
//
// DECISIONS
//   Pure rules so they are testable without a browser.
//
// WHERE USED
//   useSceneCycle.js
//
// TRADEOFFS
//   Gain: tested loop. Cost: one tiny file.
//
// HOW TO USE
//   Call nextScene(current, count) on every tick.
//
// REUSE IN FUTURE PROJECTS
//   1. Salon app: same loop for a promo banner.
//   2. School fee tracker: same for a steps carousel.
//   Copy checklist: file + hook + test. No extra packages. Rahisisha-specific: the wording and brand colours. General: the structure.
//
// WHEN SOMETHING GOES WRONG
//   Symptom: hero stuck on one scene. Cause: count is 0 or not a number. Fix: pass the real scene count.
//
// EXPLAINED PIECE BY PIECE
//   SCENE_MS is the time per scene; nextScene loops; clampScene keeps the index valid.
//
// UPDATE (Week 31 Day 5, white-and-blue redesign)
//   SCENE_MS raised from 3400 to 5200 so the story is easier to follow.
//
// UPDATE (Week 31 Day 5, calmer story, no hover shadows, white and grey)
//   SCENE_MS is now 6000 so each scene is easier to read.
// =============================================================================
// How long each scene of the hero story stays on screen, in milliseconds.
export const SCENE_MS = 6000;

// nextScene(current, count) -> the scene after this one. After the last, it goes back to the first.
export function nextScene(current, count) {
  if (!Number.isInteger(count) || count < 1) return 0;
  if (!Number.isInteger(current) || current < 0) return 0;
  return (current + 1) % count;
}

// clampScene(index, count) -> an index that always exists (never below 0, never past the last scene).
export function clampScene(index, count) {
  if (!Number.isInteger(count) || count < 1) return 0;
  if (!Number.isInteger(index) || index < 0) return 0;
  return Math.min(index, count - 1);
}
