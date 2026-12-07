'use client';

/**
 * FILE: apps/web/src/components/owner/SetupLine.js   (Week 31 Day 2, Setup checklist: the thin reminder line on every other page)
 *
 * RELATED FILES:
 *  - apps/web/docs/src/components/owner/SetupLine.md : the guide for this file.
 *  - apps/web/src/lib/setupView.js : setupLineView (the words and link) and hideSetupLine (where not to show).
 *  - apps/web/src/app/(authed)/layout.js : fetches the setup once and passes `line`.
 *  - apps/web/tests/setupLayout.test.mjs, setupView.test.mjs : the checks.
 *
 * WHY THIS FILE EXISTS: the full card lives on Overview; on every other page a thin line keeps the reminder in view without taking over the page.
 * WHY IMPORTANT: owners who go straight to Orders or Products still get nudged until the shop is ready.
 * DANGER: it is a client piece only because it needs the current address (usePathname) to hide itself on Overview and the setup pages. Keep it tiny.
 * WHAT IT SOLVES: "Finish setting up your shop (2 of 4) · Continue" above every private page until the setup is complete.
 * SYSTEM DESIGN: layer = component (client, tiny). Flow: layout (server) -> setupLineView -> [SetupLine] -> Link to the next step.
 * SYSTEM DESIGN PRINCIPLE: do the data on the server, only the "where am I" check in the browser; one rule for the next step (shared with the card).
 * RULES: 1) no line prop = nothing drawn. 2) hidden on /dashboard and /setup. 3) one link, one tap.
 * HOW TO USE: <SetupLine line={setupLineView(setup)} />
 * REUSE IN FUTURE PROJECTS: any "finish your profile" banner: copy the file and change the rule that hides it.
 * WHEN SOMETHING GOES WRONG: line shows on Overview too -> hideSetupLine does not match the address. Line never shows -> the layout got no setup data (API down is caught on purpose).
 */

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { hideSetupLine } from '../../lib/setupView';

export default function SetupLine({ line }) {
  const pathname = usePathname();
  if (!line || hideSetupLine(pathname)) return null;
  return (
    <div className="flex items-center justify-between gap-3 border-b border-orange-100 bg-orange-50 px-4 py-2 text-xs text-orange-900 sm:px-8">
      <span className="font-semibold">{line.text}</span>
      <Link href={line.href} className="shrink-0 font-bold text-brand-orange underline">
        {line.linkText}
      </Link>
    </div>
  );
}
