/**
 * FILE: apps/web/src/components/owner/SetupCard.js   (Week 31 Day 2, Setup checklist: the "Get your shop ready" card)
 *
 * RELATED FILES:
 *  - apps/web/docs/src/components/owner/SetupCard.md : the guide for this file.
 *  - apps/web/src/lib/setupView.js : setupCardView builds the `card` this draws.
 *  - apps/web/src/app/(authed)/dashboard/page.js : shows it at the top of Overview.
 *  - apps/web/src/app/(authed)/setup/page.js : shows it as the page's main content.
 *  - apps/web/src/components/shared/SectionCard.js, TagPill.js : the shared look.
 *  - apps/web/tests/setupLayout.test.mjs : checks it stays a plain server piece.
 *
 * WHY THIS FILE EXISTS: one card that shows progress ("2 of 4 done"), the four steps and the next action, for Overview and the /setup page.
 * WHY IMPORTANT: it is how a new owner knows what to do next without asking anyone.
 * DANGER: it only DRAWS. It never decides what is done (the API does). If `card` is null nothing is drawn, so a finished shop sees no card.
 * WHAT IT SOLVES: "Get your shop ready - 2 of 4 done" with a bar, ticks, and one orange button on the next step.
 * SYSTEM DESIGN: layer = component (server, no state). Flow: page -> setupCardView(api data) -> [SetupCard].
 * SYSTEM DESIGN PRINCIPLE: thin component, shared look (SectionCard, TagPill), accessible (progressbar role, ticks have words).
 * RULES: 1) no 'use client'. 2) the next step gets the only orange button; done steps show a green tick and "Done". 3) the bar has aria values.
 * HOW TO USE: const card = setupCardView(setup);  {card && <SetupCard card={card} />}
 * REUSE IN FUTURE PROJECTS: 1) Salon app: "Get your salon ready". 2) Farm marketplace: "Get your stall ready". Copy the file and the lib.
 * WHEN SOMETHING GOES WRONG: bar stuck at 0 -> the API says no step is done (check the data). A step will not tick -> see the API guide setup.service.md.
 */

import Link from 'next/link';
import SectionCard from '../shared/SectionCard';
import TagPill from '../shared/TagPill';

export default function SetupCard({ card }) {
  // Nothing to draw for a finished or missing setup.
  if (!card) return null;
  return (
    <SectionCard title={card.title} aside={<TagPill tag={{ text: card.doneText, tone: 'blue' }} />}>
      {/* The progress bar. Real life: 2 of 4 -> half full. role=progressbar lets a screen reader say "50 percent". */}
      <div
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={card.percent}
        aria-label="Setup progress"
        className="h-2 w-full overflow-hidden rounded-full bg-gray-100"
      >
        <div className="h-full rounded-full bg-brand-orange" style={{ width: `${card.percent}%` }} />
      </div>

      {/* The four steps. */}
      <ul className="mt-3 divide-y divide-gray-100">
        {card.steps.map((step) => (
          <li key={step.key} className="flex items-center justify-between gap-3 py-2.5">
            <div className="flex min-w-0 items-center gap-3">
              {/* Tick or empty circle. The words next to it (Done / the hint) make it clear without colour. */}
              <span
                aria-hidden="true"
                className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full border text-xs font-bold ${
                  step.done ? 'border-green-600 bg-green-100 text-green-700' : 'border-gray-300 bg-white text-transparent'
                }`}
              >
                ✓
              </span>
              <div className="min-w-0">
                <p className={`truncate text-sm font-semibold ${step.done ? 'text-gray-400 line-through' : 'text-brand-navy'}`}>{step.title}</p>
                <p className="text-xs text-gray-500">{step.done ? 'Done' : step.hint}</p>
              </div>
            </div>
            {/* A finished step offers a quiet Change link, so a ready shop can still be edited. */}
            {step.done && (
              <Link href={step.href} className="shrink-0 text-xs font-semibold text-gray-500 underline hover:text-brand-navy">
                Change
              </Link>
            )}
            {!step.done && (
              <Link
                href={step.href}
                className={
                  step.isNext
                    ? 'shrink-0 rounded-lg bg-brand-orange px-3 py-1.5 text-xs font-semibold text-white hover:opacity-90'
                    : 'shrink-0 rounded-lg border border-gray-300 bg-white px-3 py-1.5 text-xs font-semibold text-brand-navy hover:bg-gray-50'
                }
              >
                {step.cta}
              </Link>
            )}
          </li>
        ))}
      </ul>
    </SectionCard>
  );
}
