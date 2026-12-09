'use client';

/**
 * FILE: apps/web/src/components/owner/NextStepBanner.js   (Week 31 Day 4, "saved, now do this next")
 *
 * RELATED FILES:
 *  - apps/web/docs/src/components/owner/NextStepBanner.md : the guide for this file.
 *  - apps/web/src/lib/setupGuide.js : nextStepView decides the words and the link.
 *  - apps/web/src/components/owner/BuyingForm.js : shows it after a successful Save.
 *  - apps/web/src/hooks/useSaveBuying.js : its `saved` flag is what shows the banner.
 *  - apps/web/tests/setupLayout.test.mjs : checks the wiring.
 *
 * WHY THIS FILE EXISTS: after a good save the owner should be told what to do next with one clear button, not left looking at the same form.
 * WHY IMPORTANT: it is what carries a new owner from step 3 to step 4 without a menu search.
 * DANGER: 1) it must appear ONLY after a real success (the `show` flag comes from the save hook), never before, or it would congratulate an unsaved form.
 *      2) it must not show a button back to the page you are on (nextStepView already avoids that).
 * WHAT IT SOLVES: "How customers buy saved. Next: Share your shop link [Share]".
 * SYSTEM DESIGN: layer = component. Flow: form hook (saved) -> [NextStepBanner] <- nextStepView(setup). role="status" so screen readers announce it.
 * SYSTEM DESIGN PRINCIPLE: thin component, accessibility (a polite live region), DRY (any step's form can reuse it).
 * RULES: 1) show false or next null -> draws only the saved line if given, never a stray button. 2) one button only.
 * PRACTICAL EXAMPLE: <NextStepBanner show={f.saved} savedText="How customers buy saved" next={next} />
 * HOW TO USE: pass show (true after save), savedText (what was saved) and next (from nextStepView, may be null).
 * REUSE IN FUTURE PROJECTS: 1) Salon app: after "Hours saved" offer "Next: Set deposits". 2) School fee app: after "Fee items saved" offer "Next: Invite parents". Copy the file; supply other words.
 * WHEN SOMETHING GOES WRONG: banner never shows -> `saved` stays false (the save failed, check the red message). Banner shows an old next step -> the page was not refreshed after saving (router.refresh).
 *
 * WHY IT IS USED:
 *      BuyingForm renders it under Save so a good save ends with a next action.
 *
 * DECISIONS:
 *      One button only (the restraint rule: one primary action). It lives beside the saved message instead of a toast so it cannot vanish before it is read.
 *
 * WHERE USED:
 *      apps/web/src/components/owner/BuyingForm.js. Other setup forms can use it the same way.
 *
 * TRADEOFFS:
 *      Gain: a clear path through setup. Cost: only the buying form shows it so far; the contact and product forms need the same one-line addition later.
 *
 * EXPLAINED PIECE BY PIECE:
 *      If show is false nothing is drawn. Otherwise a status box with the saved words and, when there is a next step, its title, hint and one link button.
 */

import Link from 'next/link';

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
