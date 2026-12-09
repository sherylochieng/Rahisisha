# NextStepBanner.js

**FILE: apps/web/src/components/owner/NextStepBanner.js** 

This guide is generated from the file's own header and the comment above every piece of code, so the two always agree. If you change the code, change its comments and re-read this guide.

## RELATED FILES

- [src/components/owner/NextStepBanner.js](../../../../src/components/owner/NextStepBanner.js) : the code itself.
- [apps/web/docs/src/components/owner/NextStepBanner.md](NextStepBanner.md) : the guide for this file.
- [apps/web/src/lib/setupGuide.js](../../../../src/lib/setupGuide.js) : nextStepView decides the words and the link.
- [apps/web/src/components/owner/BuyingForm.js](../../../../src/components/owner/BuyingForm.js) : shows it after a successful Save.
- [apps/web/src/hooks/useSaveBuying.js](../../../../src/hooks/useSaveBuying.js) : its `saved` flag is what shows the banner.
- [apps/web/tests/setupLayout.test.mjs](../../../../tests/setupLayout.test.mjs) : checks the wiring.

## WHY THIS FILE EXISTS

after a good save the owner should be told what to do next with one clear button, not left looking at the same form.

## WHY IMPORTANT

it is what carries a new owner from step 3 to step 4 without a menu search.

## DANGER

1) it must appear ONLY after a real success (the `show` flag comes from the save hook), never before, or it would congratulate an unsaved form.
     2) it must not show a button back to the page you are on (nextStepView already avoids that).

## WHAT IT SOLVES

"How customers buy saved. Next: Share your shop link [Share]".

## SYSTEM DESIGN PRINCIPLE

thin component, accessibility (a polite live region), DRY (any step's form can reuse it).

## SYSTEM DESIGN

layer = component. Flow: form hook (saved) -> [NextStepBanner] <- nextStepView(setup). role="status" so screen readers announce it.

## RULES

1) show false or next null -> draws only the saved line if given, never a stray button. 2) one button only.

## PRACTICAL EXAMPLE

<NextStepBanner show={f.saved} savedText="How customers buy saved" next={next} />

## HOW TO USE

pass show (true after save), savedText (what was saved) and next (from nextStepView, may be null).

## REUSE IN FUTURE PROJECTS

1) Salon app: after "Hours saved" offer "Next: Set deposits". 2) School fee app: after "Fee items saved" offer "Next: Invite parents". Copy the file; supply other words.

## WHEN SOMETHING GOES WRONG

banner never shows -> `saved` stays false (the save failed, check the red message). Banner shows an old next step -> the page was not refreshed after saving (router.refresh).

## LINE BY LINE

Each block below is the real code. The plain-words explanation is the comment that sits above it in the file.

```js
import Link from 'next/link';
```

Plain words: this block is explained by the comments written inside it (see the code above).

```js
export default function NextStepBanner({ show, savedText, next }) {
  if (!show) return null;
  return (
    <div role="status" className="mt-3 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-green-200 bg-green-50 p-3">
      <div className="min-w-0">
        <p className="text-sm font-semibold text-green-800">{savedText}</p>
        {next && (
          <p className="text-xs text-gray-600">
            {next.title}. {next.hint}
          </p>
        )}
      </div>
      {next && (
        <Link href={next.href} className="shrink-0 rounded-lg bg-brand-orange px-3 py-1.5 text-sm font-semibold text-white hover:opacity-90">
          {next.cta}
        </Link>
      )}
    </div>
  );
}
```

Plain words: this block is explained by the comments written inside it (see the code above).

## WHEN SOMETHING GOES WRONG / WHEN A TEST FAILS

banner never shows -> `saved` stays false (the save failed, check the red message). Banner shows an old next step -> the page was not refreshed after saving (router.refresh).

## If you only read this part

- **Why This File Exists:** after a good save the owner should be told what to do next with one clear button, not left looking at the same form.
- **What It Solves:** "How customers buy saved. Next: Share your shop link [Share]".
- **How To Use:** pass show (true after save), savedText (what was saved) and next (from nextStepView, may be null).

## Week 31 Day 4 update

Header completion (Week 31 Day 4): this file's header was topped up with the missing sections (WHY IT IS USED, PRACTICAL EXAMPLE, DECISIONS, WHERE USED, TRADEOFFS, EXPLAINED PIECE BY PIECE); nothing was removed.
