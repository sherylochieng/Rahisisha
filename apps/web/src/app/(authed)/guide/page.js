// =============================================================================
// FILE: apps/web/src/app/(authed)/guide/page.js   (Week 31 Day 5, the Guide page)
// =============================================================================
//
// RELATED FILES
//   apps/web/docs/src/app/guide.page.md  .. the guide for this file
//   apps/web/src/lib/guideContent.js  .. the steps
//   apps/web/src/components/shared/PageHeader.js, SectionCard.js  .. shared page kit
//   apps/web/src/lib/pageIntros.js  .. the card above this page
//
// WHY THIS FILE EXISTS
//   The Guide page: how to use Rahisisha step by step, each step linking to the right page.
//
// WHY IMPORTANT
//   The Sidebar and Settings already point here.
//
// DANGER
//   Must stay data-driven; hand-written links go stale.
//
// WHAT IT SOLVES
//   Real life: new owner does not know where to start.
//
// SYSTEM DESIGN
//   Layer: page (server). Flow: menu -> [guide page] -> guideSteps -> links. No data fetch.
//
// SYSTEM DESIGN PRINCIPLE
//   Server-first; data not markup.
//
// RULES
//   - Steps only from guideSteps.
//   - Each step has a button to its page.
//
// WHY IT IS USED
//   Linked from sidebar, More sheet and Settings.
//
// PRACTICAL EXAMPLE
//   Open /guide.
//
// DECISIONS
//   A numbered list in one SectionCard for easy phone reading.
//
// WHERE USED
//   Route /guide.
//
// TRADEOFFS
//   No plans section yet (batch 6).
//
// HOW TO USE
//   Open Guide and tap a step.
//
// REUSE IN FUTURE PROJECTS
//   1. Salon app: same page, new steps.
//   2. School fee tracker: same.
//   Copy checklist: page + guideContent + test. No extra packages. Rahisisha-specific: the wording and page addresses. General: the structure.
//
// WHEN SOMETHING GOES WRONG
//   Symptom: 404. Cause: not deployed. Symptom: step opens 404. Cause: href in guideContent.js.
//
// EXPLAINED PIECE BY PIECE
//   Header, then one row per step with a number, title, text and link.
// =============================================================================
import Link from 'next/link';
import PageHeader from '../../../components/shared/PageHeader';
import SectionCard from '../../../components/shared/SectionCard';
import { guideSteps } from '../../../lib/guideContent';

// The Guide page. Server page, no data to load.
export default function GuidePage() {
  return (
    <div className="space-y-5">
      <PageHeader title="Guide" subtitle="How to use Rahisisha to run and grow your shop, one step at a time." />
      <SectionCard title="Your first steps">
        <ol className="space-y-4">
          {guideSteps().map((s) => (
            <li key={s.n} className="flex gap-3">
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-brand-orange text-sm font-bold text-white">{s.n}</span>
              <div className="min-w-0">
                <h3 className="text-sm font-semibold text-brand-navy">{s.title}</h3>
                <p className="text-sm text-gray-600">{s.what}</p>
                <Link href={s.href} className="mt-1 inline-block text-sm font-semibold text-brand-orange">{s.cta}</Link>
              </div>
            </li>
          ))}
        </ol>
      </SectionCard>
    </div>
  );
}
