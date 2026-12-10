# sellContent.test.mjs

**FILE: apps/web/tests/sellContent.test.mjs** 

This guide is generated from the file's own header and the comment above every piece of code, so the two always agree. If you change the code, change its comments and re-read this guide.

## RELATED FILES

- [tests/sellContent.test.mjs](../../tests/sellContent.test.mjs) : the code itself.
- [apps/web/docs/tests/sellContent.test.md](sellContent.test.md) : .. the guide for this file
- [apps/web/src/lib/sellContent.js](../../src/lib/sellContent.js) : .. the words
- [apps/web/src/components/site/cartoons.js](../../src/components/site/cartoons.js) : .. scene drawings (read as text)
- [apps/web/src/app/sell/page.js](../../src/app/sell/page.js) : .. the page (read as text)
- [apps/web/src/components/site/Navbar.js](../../src/components/site/Navbar.js) : and Footer.js  .. read as text

## WHY THIS FILE EXISTS

Checks the words on the Become a seller page: honest claims, real links, complete blocks.

## WHY IMPORTANT

The public page is the first thing a visitor sees. A false claim, a dead menu link or a blank hero costs trust and sign-ups.

## DANGER

If this test is weakened, a false claim, a dead menu link or a blank hero costs trust and sign-ups. You would learn it from a visitor, not from a failing test.

## WHAT IT SOLVES

Real life: A false claim, a dead menu link or a blank hero costs trust and sign-ups.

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

node --test tests/sellContent.test.mjs

## DECISIONS

Pure checks for rules, text checks for wiring (no browser needed).

## WHERE USED

npm test in apps/web.

## TRADEOFFS

Cannot see pixels or animation; a phone check does that.

## HOW TO USE

Run node --test tests/sellContent.test.mjs from apps/web.

## REUSE IN FUTURE PROJECTS

1. Salon app: copy, point at its own page words.
  2. School fee tracker: same.
  Copy checklist: this file + the lib it checks; first run: node --test tests/sellContent.test.mjs.

## WHEN SOMETHING GOES WRONG

Read the test name as a sentence, open the file in RELATED FILES, fix the source unless the change was intended.

## EXPLAINED PIECE BY PIECE

Numbered rule tests, each with a REAL LIFE line saying who is hurt if it fails.

UPDATE (Week 31 Day 5, 11-scene story, strip, waves and call to actions)
  Tests 4 and 4b rewritten for 11 scenes; new tests 4c (scenes light, safe, full names), 14 (numbered labels), 15 (strip only lists what works), 16 (every call to action goes to signup or sign in), 17 (only the current scene is drawn, pauses off screen), 18 (waves and lines). Tests 8, 10, 12, 13 extended for the new files.

UPDATE (Week 31 Day 5, hero fits one screen, no star)
  Test 15 now expects the lead pill to have no icon.

## LINE BY LINE

Each block below is the real code. The plain-words explanation is the comment that sits above it in the file.

```js
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import * as C from '../src/lib/sellContent.js';
import { sceneMarkup, STORY_IDS } from '../src/lib/storyArt.js';   // (Week 31 Day 5) the 3D story drawings
```

Plain words: this block is explained by the comments written inside it (see the code above).

```js
const src = (p) =>
  readFileSync(new URL(`../${p}`, import.meta.url), 'utf8')
    .replace(/\r\n/g, '\n').split('\n')
    .filter((l) => !l.trim().startsWith('//') && !l.trim().startsWith('*') && !l.trim().startsWith('/*') && !l.trim().startsWith('{/*'))
    .join('\n');
const text = (v) => JSON.stringify(v);

// REAL LIFE: a menu link that goes nowhere loses a visitor.
test('1. every menu anchor is drawn on the page and Contact has a page', () => {
  const ids = new Set();
  for (const f of ['ProblemsSection', 'HowSection', 'OneRoofSection', 'FoundSection', 'DashboardSection', 'PaymentsSection', 'PlansSection', 'FaqSection']) {
    for (const m of src(`src/components/site/sell/${f}.js`).matchAll(/id="(\w+)"/g)) ids.add(m[1]);
  }
  for (const a of C.SELL_ANCHORS) assert.ok(ids.has(a), `missing id ${a}`);
  for (const l of C.SITE_NAV) {
    if (l.href.startsWith('/sell#')) assert.ok(C.SELL_ANCHORS.includes(l.href.split('#')[1]), l.href);
    else assert.ok(existsSync(new URL(`../src/app${l.href}/page.js`, import.meta.url)), l.href);
  }
});

// REAL LIFE: the old page said AI replies and STK push were live. They are not. Only the coming-soon blocks may mention them.
test('2. unfinished things are only mentioned as coming soon', () => {
  const live = text({ HERO: C.HERO, PROBLEMS: C.PROBLEMS, HOW: C.HOW, FOUND: C.FOUND, DASHBOARD: C.DASHBOARD, PLANS: C.PLANS, FAQ: C.FAQ, HERO_SCENES: C.HERO_SCENES, manual: C.PAYMENTS.manual });
  assert.doesNotMatch(live, /\bAI\b/);
  assert.doesNotMatch(live, /STK/i);
  assert.doesNotMatch(live, /premium/i);
  assert.equal(C.PAYMENTS.automatic.tag, 'Coming soon');
  assert.ok(C.COMING_NEXT.items.length >= 3);
});

// REAL LIFE: "Free while we grow" must be what the page says, since prices are not decided.
test('3. everything is free for now', () => {
  assert.match(C.PLANS.title, /free/i);
  assert.match(C.HERO.note, /free/i);
  assert.ok(C.PLANS.includes.length >= 4);
});

// REAL LIFE: a story needs a start, a turn and an ending.
test('4. the hero story has 11 scenes: problems, joining, welcome, solution, thank you, each with a drawing', () => {
  const tones = C.HERO_SCENES.map((s) => s.tone);
  assert.deepEqual(C.HERO_SCENES.map((s) => s.id), ['tip', 'lost', 'track', 'signup', 'together', 'website', 'order', 'dashboard', 'fees', 'rich', 'thanks']);
  assert.equal(tones[0], 'problem');
  assert.equal(tones[tones.length - 1], 'thanks');
  // before, joining, welcome, after, thank you: the chip labels name Rahisisha Biashara.
  assert.match(C.STORY_LABELS.problem, /^Before Rahisisha Biashara/);
  assert.match(C.STORY_LABELS.join, /^Joining Rahisisha Biashara/);
  assert.match(C.STORY_LABELS.solution, /^After Rahisisha Biashara/);
  for (const t of new Set(tones)) assert.ok(C.STORY_LABELS[t], `label for ${t}`);
  // The problems come first, then joining, then the solution.
  assert.equal(tones.lastIndexOf('problem'), 2);
  assert.ok(tones.indexOf('join') > tones.lastIndexOf('problem'));
  assert.ok(tones.indexOf('solution') > tones.indexOf('welcome'));
  // Every scene has a drawing in storyArt.js and nothing extra is drawn.
  assert.deepEqual([...STORY_IDS].sort(), C.HERO_SCENES.map((s) => s.id).sort());
  for (const s of C.HERO_SCENES) assert.match(sceneMarkup(s.id), /<(rect|path|circle|ellipse|g)\b/, s.id);
  assert.equal(sceneMarkup('nope'), '');
});

// REAL LIFE: the story has to stay light on cheap phones, and the names must be written in full.
test('4c. the 3D scenes are light, safe and use the full names', () => {
  for (const s of C.HERO_SCENES) {
    const m = sceneMarkup(s.id);
    assert.ok(m.length < 12000, `${s.id} is ${m.length} characters, too heavy`);
    assert.doesNotMatch(m, /<(filter|image|script|foreignObject)|feGaussianBlur|onload|javascript:/i, `${s.id} uses something heavy or unsafe`);
  }
  // The plus-sign scene names the Seller and Rahisisha Biashara in full.
  assert.match(sceneMarkup('together'), /Seller/);
  assert.match(sceneMarkup('together'), /Rahisisha Biashara/);
  // The house and car scene and the thank you scene.
  assert.match(sceneMarkup('rich'), /Nimetajirika na Rahisisha Biashara/);
  assert.match(C.HERO_SCENES.find((s) => s.id === 'rich').say, /Nimetajirika na Rahisisha Biashara/);
});

// REAL LIFE: the speech bubble is what makes the story easy to follow. A scene with no words would be a silent, confusing picture.
test('4b. every scene has Mama Achieng\'s line and its plain English', () => {
  for (const s of C.HERO_SCENES) {
    assert.ok(s.say && s.say.length > 15, `${s.id} say`);
    assert.ok(s.en && s.en.length > 15, `${s.id} en`);
    assert.ok(s.say.length <= 90, `${s.id} line too long for the bubble`);
  }
  assert.match(text(C.HERO_SCENES.map((s) => s.say)), /Mteja|Nateseka|Nimejisajili/);
  // The ending is the happy outcome: fees paid, the business car, then thank you.
  assert.deepEqual(C.HERO_SCENES.slice(-3).map((s) => s.id), ['fees', 'rich', 'thanks']);
  assert.match(C.HERO_SCENES[C.HERO_SCENES.length - 1].say, /Asante Rahisisha Biashara/);
  // The story is labelled as an example, not a promise.
  assert.match(C.HERO.storyNote, /story|possible/i);
});

// REAL LIFE: a photo path to a file that is not there shows a broken picture on the live page.
test('9. every photo path that is set points to a real file under public', () => {
  const all = [...C.PROBLEMS.items, ...C.ONE_ROOF.shop.items];
  for (const it of all) {
    assert.ok('photo' in it, 'every card has a photo field (null is fine)');
    if (it.photo) {
      assert.match(it.photo, /^\/images\/sell\/.+\.(jpg|jpeg|png|webp)$/i);
      assert.ok(existsSync(new URL(`../public${it.photo}`, import.meta.url)), it.photo);
    }
  }
});

// REAL LIFE: the visitor asked for white-dominant with blue sections and large curved cards. This keeps the page from drifting back to orange blocks.
test('10. the look: white main, navy sections, orange How and Found, curved cards, photo slots', () => {
  const dir = 'src/components/site/sell/';
  assert.match(src(`${dir}ProblemsSection.js`), /tone="navy"/);
  assert.match(src(`${dir}DashboardSection.js`), /tone="navy"/);
  for (const f of ['HowSection', 'DashboardSection', 'FoundSection']) assert.match(src(`${dir}${f}.js`), /<CurvedCard /, f);
  // How it works: the big card is orange, the section is white. Found: the section is orange, the big card stays light grey.
  assert.match(src(`${dir}HowSection.js`), /<CurvedCard tone="orange"/);
  assert.match(src(`${dir}HowSection.js`), /<SectionShell id="how" tone="white"/);
  assert.match(src(`${dir}FoundSection.js`), /<SectionShell id="found" tone="orange"/);
  assert.match(src(`${dir}FoundSection.js`), /<CurvedCard tone="grey"/);
  assert.match(src(`${dir}DashboardSection.js`), /<CurvedCard tone="white"/);
  for (const f of ['ProblemsSection', 'OneRoofSection']) assert.match(src(`${dir}${f}.js`), /<PhotoSlot /, f);
  // No other section is orange.
  for (const f of ['ProblemsSection', 'OneRoofSection', 'DashboardSection', 'PaymentsSection', 'PlansSection', 'FaqSection']) assert.doesNotMatch(src(`${dir}${f}.js`), /<SectionShell[^>]*tone="orange"/, f);
  const whites = ['HowSection', 'OneRoofSection', 'PaymentsSection', 'PlansSection', 'FaqSection'].filter((f) => /<SectionShell[^>]*tone="white"/.test(src(`${dir}${f}.js`)));
  assert.equal(whites.length, 5, 'white stays the main colour');
});

// REAL LIFE: you asked for icons on How it works and on the discover cards, not dots or numbers alone. A typo in an icon name would show an empty orange circle.
test('13. every step and discover card has an icon that exists', async () => {
  const code = readFileSync(new URL('../src/components/site/sell/SellIcon.js', import.meta.url), 'utf8');
  const names = [...code.matchAll(/^\s{2}'?([\w-]+)'?: \(/gm)].map((m) => m[1]);
  assert.ok(names.length >= 14);
  for (const it of [...C.HOW.steps, ...C.FOUND.items]) assert.ok(names.includes(it.icon), `icon ${it.icon}`);
  assert.match(src('src/components/site/sell/HowSection.js'), /<SellIcon /);
  const found = src('src/components/site/sell/FoundSection.js');
  assert.match(found, /<SellIcon /);
  assert.doesNotMatch(found, /rounded-full \$\{dots/);
});

// REAL LIFE: you asked for no shadow on hover and plain white or light grey instead of the light orange. This keeps both from creeping back.
test('12. no hover shadows and no orange tint backgrounds on the page', () => {
  const files = ['ProblemsSection', 'HowSection', 'OneRoofSection', 'FoundSection', 'DashboardSection', 'PaymentsSection', 'PlansSection', 'FaqSection', 'LiftCard', 'CtaBand', 'CtaStrip', 'StickyCta', 'SectionWave', 'PhotoSlot', 'CurvedCard'].map((f) => `src/components/site/sell/${f}.js`);
  files.push('src/app/sell/page.js', 'src/components/site/HeroStory.js', 'src/components/site/Ticker.js', 'src/components/site/Navbar.js');
  // No section uses the old light orange tone (it stays in SectionShell only as an unused option).
  for (const f of ['ProblemsSection', 'HowSection', 'OneRoofSection', 'FoundSection', 'DashboardSection', 'PaymentsSection', 'PlansSection', 'FaqSection']) assert.doesNotMatch(src(`src/components/site/sell/${f}.js`), /tone="cream"/, f);
  assert.doesNotMatch(src('src/components/site/sell/SectionShell.js'), /hover:shadow/);
  for (const f of files) {
    const code = src(f);
    assert.doesNotMatch(code, /hover:shadow/, `${f} has a hover shadow`);
    if (!f.includes('Navbar')) assert.doesNotMatch(code, /bg-brand-cream/, `${f} uses the light orange tint`);
  }
});

// REAL LIFE: the hero must be able to speak and be steered, or visitors get lost again.
test('11. the hero shows the speech bubble and Back / Next controls', () => {
  const hero = src('src/components/site/HeroStory.js');
  assert.match(hero, /current\.say/);
  assert.match(hero, /current\.en/);
  assert.match(hero, /HERO\.storyNote/);
  assert.match(hero, /goTo\(scene - 1\)/);
  assert.match(hero, /goTo\(scene \+ 1\)/);
  assert.match(src('src/hooks/useSceneCycle.js'), /\(i % count\) \+ count\) % count/);
});

// REAL LIFE: an empty card looks broken.
test('5. every block is complete', () => {
  assert.equal(C.PROBLEMS.items.length, 4);
  for (const p of C.PROBLEMS.items) assert.ok(p.title && p.problem && p.answer && ['chat', 'profit', 'people', 'clock'].includes(p.icon));
  assert.equal(C.HOW.steps.length, 3);
  assert.ok(C.FAQ.items.length >= 4);
  for (const f of C.FAQ.items) assert.ok(f.q.endsWith('?') && f.a.length > 10);
  assert.equal(C.ONE_ROOF.shop.items.length, 4);
  assert.equal(C.DASHBOARD.tiles.length, 4);
});

// REAL LIFE: sample numbers shown as real results would mislead owners.
test('6. sample numbers and the example shop are labelled', () => {
  assert.match(C.DASHBOARD.note, /sample/i);
  assert.match(C.ONE_ROOF.note, /example/i);
});

// REAL LIFE: manual payment is the one that works today and must say what is needed.
test('7. payments explain both ways and what each needs', () => {
  assert.match(C.PAYMENTS.manual.tag, /today/i);
  assert.match(C.PAYMENTS.manual.need, /till|paybill|number/i);
  assert.match(C.PAYMENTS.automatic.need, /Paybill|Till/);
});

// REAL LIFE: the page and menu must really use these words and pieces.
test('8. the page, menu and footer are wired to the words', () => {
  const page = src('src/app/sell/page.js');
  for (const n of ['HeroStory', 'Ticker', 'StickyCta', 'ProblemsSection', 'HowSection', 'OneRoofSection', 'FoundSection', 'DashboardSection', 'PaymentsSection', 'PlansSection', 'FaqSection', 'CtaBand']) assert.match(page, new RegExp(`<${n} />`), n);
  assert.match(src('src/components/site/Navbar.js'), /SITE_NAV\.map/);
  assert.match(src('src/components/site/Footer.js'), /SITE_NAV\.map/);
  assert.match(src('src/components/site/HeroStory.js'), /useSceneCycle\(HERO_SCENES\.length, undefined, !inView\)/);
});

// REAL LIFE: a numbered label that points at a section that is not drawn would confuse a visitor ("5 Your dashboard" with no dashboard).
test('14. the numbered labels run 1 to 8 and each belongs to a section drawn on the page', () => {
  assert.deepEqual(Object.values(C.SECTIONS).map((x) => x.n), [1, 2, 3, 4, 5, 6, 7, 8]);
  const dir = 'src/components/site/sell/';
  for (const id of Object.keys(C.SECTIONS)) {
    const used = ['ProblemsSection', 'HowSection', 'OneRoofSection', 'FoundSection', 'DashboardSection', 'PaymentsSection', 'PlansSection', 'FaqSection'].some((f) => src(`${dir}${f}.js`).includes(`<SectionShell id="${id}"`));
    assert.ok(used, `section ${id}`);
  }
  const shell = src(`${dir}SectionShell.js`);
  assert.match(shell, /SECTIONS\[id\]/);
  assert.match(shell, /<SectionWave color=\{topWave\}/);
});

// REAL LIFE: the strip is a promise to every visitor. Naming something that does not work yet would mislead them.
test('15. the sliding strip only lists things that work today and every icon exists', () => {
  const icons = [...src('src/components/site/sell/SellIcon.js').matchAll(/^\s{2}'?([\w-]+)'?: \(/gm)].map((m) => m[1]);
  assert.equal(C.TICKER[0].label, 'Omoka na Rahisisha Biashara');
  assert.ok(C.TICKER[0].lead);
  assert.equal(C.TICKER[0].icon, null, 'no star on the lead pill');
  for (const t of C.TICKER.slice(1)) assert.ok(icons.includes(t.icon), `icon ${t.icon}`);
  const words = text(C.TICKER.map((t) => t.label));
  assert.doesNotMatch(words, /\bAI\b|automatic|STK|reminder|WhatsApp/i);
  const strip = src('src/components/site/Ticker.js');
  assert.match(strip, /TICKER/);
  assert.match(strip, /prefers-reduced-motion/);
  assert.match(strip, /:hover/);
  assert.match(strip, /aria-hidden=\{copy === 1\}/);
});

// REAL LIFE: a button that goes nowhere loses a signup. Every call to action must reach signup or sign in.
test('16. every call to action goes to signup or sign in and sits in all six places', () => {
  const targets = [C.CTA.start, C.CTA.signIn, C.CTA.afterProblems, C.CTA.afterHow, C.CTA.returning, C.HERO.cta, C.HERO.signIn, C.FINAL_CTA.cta];
  for (const t of targets) assert.match(t.href, /^\/(signup|login)$/);
  const nav = src('src/components/site/Navbar.js');
  assert.match(nav, /Sign in/);
  assert.match(nav, /Start free/);
  assert.doesNotMatch(nav, /Get started free|Log in\n/);
  const page = src('src/app/sell/page.js');
  assert.match(page, /HERO\.signIn\.href/);
  assert.match(page, /<CtaStrip cta=\{CTA\.afterProblems\}/);
  assert.match(page, /<CtaStrip cta=\{CTA\.afterHow\}/);
  assert.match(page, /pb-16 md:pb-0/);
  assert.match(src('src/components/site/HeroStory.js'), /CTA\.start\.href/);
  // The button sits under the picture, never over the thank you banner.
  assert.doesNotMatch(src('src/components/site/HeroStory.js'), /absolute bottom-3/);
  assert.match(src('src/components/site/sell/CtaBand.js'), /href=\{CTA\.returning\.href\}/);
  const sticky = src('src/components/site/sell/StickyCta.js');
  assert.match(sticky, /md:hidden/);
  assert.match(sticky, /CTA\.signIn/);
  assert.match(sticky, /CTA\.start/);
});

// REAL LIFE: a hero that keeps changing while nobody can see it drains a cheap phone, and drawing all 11 scenes at once would slow it down.
test('17. the story draws only the current scene and pauses when off screen', () => {
  const hero = src('src/components/site/HeroStory.js');
  assert.match(hero, /sceneMarkup\(current\.id\)/);
  assert.doesNotMatch(hero, /HERO_SCENES\.map\(\(s\) => sceneMarkup/);
  assert.match(hero, /useInView\(box\)/);
  assert.match(src('src/hooks/useInView.js'), /IntersectionObserver/);
  assert.match(src('src/hooks/useInView.js'), /observer\.disconnect\(\)/);
  assert.match(src('src/hooks/useSceneCycle.js'), /paused/);
  assert.doesNotMatch(src('src/components/site/cartoons.js'), /SCENE_ART|export function (Owner|Kid|Customer)/);
});

// REAL LIFE: where the colour changes you asked for a clear break. A missing wave would make navy meet white in a hard line.
test('18. waves sit where colours change and thin lines between white sections', () => {
  const dir = 'src/components/site/sell/';
  assert.match(src(`${dir}ProblemsSection.js`), /topWave="white"/);
  assert.match(src(`${dir}FoundSection.js`), /topWave="white"/);
  assert.match(src(`${dir}DashboardSection.js`), /topWave="orange"/);
  assert.match(src(`${dir}PaymentsSection.js`), /topWave="navy"/);
  for (const f of ['HowSection', 'OneRoofSection', 'PlansSection', 'FaqSection']) assert.match(src(`${dir}${f}.js`), /<SectionShell[^>]* line /, f);
  assert.match(src(`${dir}CtaBand.js`), /<SectionWave color="white"/);
  assert.match(src(`${dir}SectionWave.js`), /fill-brand-navy/);
  assert.match(src(`${dir}SectionWave.js`), /fill-brand-orange/);
});
```

WHAT THIS IS: reads a source file with comment lines removed, so commented-out code does not count.

## WHEN SOMETHING GOES WRONG / WHEN A TEST FAILS

Read the test name as a sentence, open the file in RELATED FILES, fix the source unless the change was intended.

## If you only read this part

- **Why This File Exists:**   Checks the words on the Become a seller page: honest claims, real links, complete blocks.
- **What It Solves:**   Real life: A false claim, a dead menu link or a blank hero costs trust and sign-ups.
- **How To Use:**   Run node --test tests/sellContent.test.mjs from apps/web.
