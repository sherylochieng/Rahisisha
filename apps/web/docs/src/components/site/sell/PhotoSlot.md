# PhotoSlot.js

**FILE: apps/web/src/components/site/sell/PhotoSlot.js** 

This guide is generated from the file's own header and the comment above every piece of code, so the two always agree. If you change the code, change its comments and re-read this guide.

## RELATED FILES

- [src/components/site/sell/PhotoSlot.js](../../../../../src/components/site/sell/PhotoSlot.js) : the code itself.
- [apps/web/docs/src/components/site/sell/PhotoSlot.md](PhotoSlot.md) : .. the guide for this file
- [apps/web/src/components/site/sell/ProblemsSection.js](../../../../../src/components/site/sell/ProblemsSection.js) : .. photo cards on the blue section
- [apps/web/src/components/site/sell/OneRoofSection.js](../../../../../src/components/site/sell/OneRoofSection.js) : .. item pictures in the sample shop
- [apps/web/src/lib/sellContent.js](../../../../../src/lib/sellContent.js) : .. the photo field of each card (null until you add one)
- [apps/web/tests/sellContent.test.mjs](../../../../../tests/sellContent.test.mjs) : .. checks photo paths point at real files

## WHY THIS FILE EXISTS

One small piece that shows a real photo when a card has one, and a friendly cartoon or colour block when it does not.

## WHY IMPORTANT

You asked for photos on the cards. This lets the page launch today and get real photos later, one line per card, with no layout change.

## DANGER

A photo path that points to a missing file shows a broken picture. The test checks every photo path exists under apps/web/public.

## WHAT IT SOLVES

Real life: today the chats card shows a cartoon; next week you drop chats.jpg into public/images/sell and set photo: "/images/sell/chats.jpg", and the card shows your photo.

## SYSTEM DESIGN PRINCIPLE

Single source of truth, separation of concerns, DRY (one place for each job).

## SYSTEM DESIGN

Layer: component.
  Flow: ProblemsSection / OneRoofSection -> [PhotoSlot] -> img or fallback.
  It must never fetch private data or change anything.

## RULES

- Same height with or without a photo, so nothing jumps.
  - Photos load lazily.
  - A photo always has alt text.

## WHY IT IS USED

Used by ProblemsSection.js, OneRoofSection.js.

## PRACTICAL EXAMPLE

<PhotoSlot photo={p.photo} alt={p.title} fallback={<ProblemIcon name={p.icon} size={64} />} />

## DECISIONS

A fallback prop (instead of an if in every section) keeps the rule in one place (DRY).

## WHERE USED

ProblemsSection.js, OneRoofSection.js.

## TRADEOFFS

Gain: launch now, photos later. Cost: a plain img instead of next/image, so photos should be saved already small (under 150 KB).

## HOW TO USE

Give it photo (a path or null), alt, an optional heightClass such as h-24, and the fallback to show when there is no photo.

## REUSE IN FUTURE PROJECTS

1. Salon app: photos of haircuts on the service cards, cartoon icons until the owner uploads.
  2. School fee tracker: a photo of each school on its card.
  Copy checklist: file only (uses plain Tailwind greys). No extra packages. Rahisisha-specific: the wording and brand colours. General: the structure.

## WHEN SOMETHING GOES WRONG

Symptom: broken picture. Cause: photo path wrong or file missing in public/images/sell. Symptom: card height jumps. Cause: heightClass differs between the photo and fallback (it cannot, both use the same prop).

## EXPLAINED PIECE BY PIECE

If there is a photo, draw an img; otherwise draw the fallback inside a light-grey box of the same height.

UPDATE (Week 31 Day 5, calmer story, no hover shadows, white and grey)
  The empty-slot background is light grey (was cream).
PhotoSlot({ photo, alt, heightClass, fallback }) -> the picture at the top of a card.
If photo is a path (for example '/images/sell/chats.jpg') the real photo is shown. If photo is null, the fallback (a cartoon or a colour block) is shown, so a card is never empty.

## LINE BY LINE

Each block below is the real code. The plain-words explanation is the comment that sits above it in the file.

```js
export default function PhotoSlot({ photo, alt = '', heightClass = 'h-32', fallback = null }) {
  if (photo) {
    // A plain img with lazy loading: photos far down the page are only downloaded when the visitor scrolls near them, which saves data on phones.
    return <img src={photo} alt={alt} loading="lazy" className={`${heightClass} w-full rounded-xl object-cover`} />;
  }
  // No photo yet: show the fallback in a soft light-grey box of the same size, so swapping in a photo later does not move anything.
  return (
    <div className={`${heightClass} flex w-full items-center justify-center overflow-hidden rounded-xl bg-gray-100`} role={alt ? 'img' : undefined} aria-label={alt || undefined}>
      {fallback}
    </div>
  );
}
```

Plain words: this block is explained by the comments written inside it (see the code above).

## WHEN SOMETHING GOES WRONG / WHEN A TEST FAILS

Symptom: broken picture. Cause: photo path wrong or file missing in public/images/sell. Symptom: card height jumps. Cause: heightClass differs between the photo and fallback (it cannot, both use the same prop).

## If you only read this part

- **Why This File Exists:**   One small piece that shows a real photo when a card has one, and a friendly cartoon or colour block when it does not.
- **What It Solves:**   Real life: today the chats card shows a cartoon; next week you drop chats.jpg into public/images/sell and set photo: "/images/sell/chats.jpg", and the card shows your photo.
- **How To Use:**   Give it photo (a path or null), alt, an optional heightClass such as h-24, and the fallback to show when there is no photo.
