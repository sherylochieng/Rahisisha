// =============================================================================
// FILE: apps/web/src/hooks/useSceneCycle.js   (Week 31 Day 5, timer for the hero story)
// =============================================================================
//
// RELATED FILES
//   apps/web/docs/src/hooks/useSceneCycle.md  .. the guide for this file
//   apps/web/src/lib/sceneCycle.js  .. the rules
//   apps/web/src/hooks/useMediaQuery.js  .. detects reduced motion
//   apps/web/src/components/site/HeroStory.js  .. the component that uses this
//
// WHY THIS FILE EXISTS
//   Moves the hero story from scene to scene on a timer, and stops when the visitor wants less motion.
//
// WHY IMPORTANT
//   It is what makes the hero come alive; without it the story is a still picture.
//
// DANGER
//   A timer that is never cleared keeps running after the visitor leaves; the cleanup prevents that. Reduced motion must be respected.
//
// WHAT IT SOLVES
//   Real life: the owner on the hero goes from stressed to relaxed over about 17 seconds, then starts again.
//
// SYSTEM DESIGN
//   Layer: hook (client).
//   Flow: HeroStory -> [useSceneCycle] -> sceneCycle rules + useMediaQuery.
//   It must never fetch private data or change anything.
//
// SYSTEM DESIGN PRINCIPLE
//   Single source of truth, separation of concerns, DRY (one place for each job).
//
// RULES
//   - Tick every SCENE_MS.
//   - Under reduced motion show the last scene and do not tick.
//   - goTo is clamped.
//
// WHY IT IS USED
//   Used by HeroStory.js
//
// PRACTICAL EXAMPLE
//   const { scene, goTo } = useSceneCycle(5);
//
// DECISIONS
//   A hook so the component stays a thin drawing.
//
// WHERE USED
//   HeroStory.js
//
// TRADEOFFS
//   Gain: respectful motion. Cost: one small interval.
//
// HOW TO USE
//   Call useSceneCycle(sceneCount); draw scene; call goTo from the dots.
//
// REUSE IN FUTURE PROJECTS
//   1. Salon app: cycle three promo cards.
//   2. School fee tracker: cycle tips.
//   Copy checklist: hook + lib + useMediaQuery. No extra packages. Rahisisha-specific: the wording and brand colours. General: the structure.
//
// WHEN SOMETHING GOES WRONG
//   Symptom: story never moves. Cause: reduced motion is on, or count is 1. Fix: that is intended; check the phone setting.
//
// EXPLAINED PIECE BY PIECE
//   State holds the scene; an effect starts and stops the timer; goTo jumps.
//
// UPDATE (Week 31 Day 5, white-and-blue redesign)
//   goTo now wraps round (Back on scene 1 shows the last scene), restarts the timer after every press, and works even when the visitor asked for reduced motion.
//
// UPDATE (Week 31 Day 5, 11-scene story, strip, waves and call to actions)
//   New third argument paused (false by default). While paused is true the timer is stopped, so the hero story stands still when it is scrolled off screen (HeroStory passes !inView from useInView).
// =============================================================================
'use client';

import { useEffect, useState, useCallback } from 'react';

import { SCENE_MS, nextScene, clampScene } from '../lib/sceneCycle';
import { useMediaQuery } from './useMediaQuery';

// useSceneCycle(count, ms, paused) -> { scene, goTo, still }.
// paused = true stops the timer (for example when the hero is scrolled off screen). The scene stays where it is and carries on when paused goes back to false.
// scene = which scene to show now. goTo(i) jumps to one (the dots under the hero). still = true when the visitor asked their phone for less motion.
export function useSceneCycle(count, ms = SCENE_MS, paused = false) {
  const [scene, setScene] = useState(0);
  // touched = the visitor pressed Back, Next or a dot. Then we show the scene they chose, even with reduced motion, and the timer starts counting again from zero.
  const [touched, setTouched] = useState(0);
  // Visitors who turned on "reduce motion" in their phone settings get the finished story, not a moving one.
  const still = useMediaQuery('(prefers-reduced-motion: reduce)');

  useEffect(() => {
    if (still || paused || count < 2) return undefined;
    // Every ms milliseconds, move to the next scene. The cleanup stops the timer when the visitor leaves.
    const timer = setInterval(() => setScene((s) => nextScene(s, count)), ms);
    return () => clearInterval(timer);
  }, [still, paused, count, ms, touched]);

  // goTo(i) jumps to scene i. A number past either end wraps round, so Back on the first scene shows the last (and Next on the last shows the first).
  const goTo = useCallback((i) => {
    setScene(count < 1 ? 0 : ((i % count) + count) % count);
    setTouched((t) => t + 1);
  }, [count]);
  // With reduced motion and no choice made yet, show the last scene (the happy ending).
  return { scene: still && touched === 0 ? clampScene(count - 1, count) : clampScene(scene, count), goTo, still };
}

export default useSceneCycle;
