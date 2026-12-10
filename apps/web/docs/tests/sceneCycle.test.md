# sceneCycle.test.mjs

**FILE: apps/web/tests/sceneCycle.test.mjs** 

This guide is generated from the file's own header and the comment above every piece of code, so the two always agree. If you change the code, change its comments and re-read this guide.

## RELATED FILES

- [tests/sceneCycle.test.mjs](../../tests/sceneCycle.test.mjs) : the code itself.
- [apps/web/docs/tests/sceneCycle.test.md](sceneCycle.test.md) : .. the guide for this file
- [apps/web/src/lib/sceneCycle.js](../../src/lib/sceneCycle.js) : .. the rules under test
- [apps/web/src/hooks/useSceneCycle.js](../../src/hooks/useSceneCycle.js) : .. read as text
- [apps/web/src/components/site/HeroStory.js](../../src/components/site/HeroStory.js) : .. read as text

## WHY THIS FILE EXISTS

Checks the hero story loop rules and that the timer respects reduced motion.

## WHY IMPORTANT

The public page is the first thing a visitor sees. A bad index leaves the hero empty; ignoring reduced motion annoys visitors.

## DANGER

If this test is weakened, a bad index leaves the hero empty; ignoring reduced motion annoys visitors. You would learn it from a visitor, not from a failing test.

## WHAT IT SOLVES

Real life: A bad index leaves the hero empty; ignoring reduced motion annoys visitors.

## SYSTEM DESIGN PRINCIPLE

Test the real source, one reason per test.

## SYSTEM DESIGN

Layer: test (plain node --test).
  Flow: test -> imports or reads the real files -> asserts.
  Never changes any file.

## RULES

- Imports end in .js.
  - Comments are stripped before text checks.
  - Each test has a REAL LIFE line.

## WHY IT IS USED

Runs in npm test and before every push.

## PRACTICAL EXAMPLE

node --test tests/sceneCycle.test.mjs

## DECISIONS

Pure checks for rules, text checks for wiring (no browser needed).

## WHERE USED

npm test in apps/web.

## TRADEOFFS

Cannot see pixels or animation; a phone check does that.

## HOW TO USE

Run node --test tests/sceneCycle.test.mjs from apps/web.

## REUSE IN FUTURE PROJECTS

1. Salon app: copy, point at its own page words.
  2. School fee tracker: same.
  Copy checklist: this file + the lib it checks; first run: node --test tests/sceneCycle.test.mjs.

## WHEN SOMETHING GOES WRONG

Read the test name as a sentence, open the file in RELATED FILES, fix the source unless the change was intended.

## EXPLAINED PIECE BY PIECE

Numbered rule tests, each with a REAL LIFE line saying who is hurt if it fails.

UPDATE (Week 31 Day 5, 11-scene story, strip, waves and call to actions)
  Test 5 now expects the paused flag in the timer guard.

## LINE BY LINE

Each block below is the real code. The plain-words explanation is the comment that sits above it in the file.

```js
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { SCENE_MS, nextScene, clampScene } from '../src/lib/sceneCycle.js';
```

Plain words: this block is explained by the comments written inside it (see the code above).

```js
const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');
```

WHAT THIS IS: reads a source file as text.

```js
test('1. nextScene moves on and loops after the last', () => {
  assert.equal(nextScene(0, 5), 1);
  assert.equal(nextScene(3, 5), 4);
  assert.equal(nextScene(4, 5), 0);
});
```

REAL LIFE: the story must loop forever.

```js
test('2. bad input gives scene 0', () => {
  assert.equal(nextScene(2, 0), 0);
  assert.equal(nextScene(-3, 5), 0);
  assert.equal(nextScene('1', 5), 0);
  assert.equal(nextScene(1.5, 5), 0);
});
```

REAL LIFE: bad numbers must never blank the hero.

```js
test('3. clampScene keeps the index in range', () => {
  assert.equal(clampScene(9, 5), 4);
  assert.equal(clampScene(-1, 5), 0);
  assert.equal(clampScene(2, 5), 2);
  assert.equal(clampScene(2, 0), 0);
});
```

REAL LIFE: the dots must never ask for a scene that does not exist.

```js
test('4. each scene stays 2.5 to 6 seconds', () => {
  assert.ok(SCENE_MS >= 2500 && SCENE_MS <= 6000);
});
```

REAL LIFE: too fast is dizzying, too slow is boring.

```js
test('5. the timer stops under reduced motion, cleans up and the hero uses the hook', () => {
  const hook = read('src/hooks/useSceneCycle.js');
  assert.match(hook, /prefers-reduced-motion: reduce/);
  assert.match(hook, /if \(still \|\| paused \|\| count < 2\) return undefined/);
  assert.match(hook, /clearInterval\(timer\)/);
  assert.match(read('src/components/site/HeroStory.js'), /goTo\(i\)/);
});
```

REAL LIFE: visitors who asked their phone for less motion must get a still picture.

## WHEN SOMETHING GOES WRONG / WHEN A TEST FAILS

Read the test name as a sentence, open the file in RELATED FILES, fix the source unless the change was intended.

## If you only read this part

- **Why This File Exists:**   Checks the hero story loop rules and that the timer respects reduced motion.
- **What It Solves:**   Real life: A bad index leaves the hero empty; ignoring reduced motion annoys visitors.
- **How To Use:**   Run node --test tests/sceneCycle.test.mjs from apps/web.
