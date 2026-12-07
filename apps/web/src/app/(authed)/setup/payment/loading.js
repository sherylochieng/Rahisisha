/**
 * FILE: apps/web/src/app/(authed)/setup/payment/loading.js   (Week 31 Day 2, Setup checklist: grey boxes while the payment page waits)
 *
 * RELATED FILES:
 *  - apps/web/docs/src/app/setup.payment.loading.md : the guide for this file.
 *  - apps/web/src/app/(authed)/setup/payment/page.js : the page it stands in for.
 *
 * WHY THIS FILE EXISTS: Next shows it instantly while the server page fetches.
 * WHY IMPORTANT: a blank screen on a slow phone feels broken.
 * DANGER: keep it light. Match the page's two columns so nothing jumps.
 * WHAT IT SOLVES: a grey form card and a grey preview card.
 * SYSTEM DESIGN: layer = page (loading boundary). SYSTEM DESIGN PRINCIPLE: perceived speed; no logic.
 * RULES: role="status" and a hidden sentence for screen readers.
 * HOW TO USE: nothing to do; Next uses it for /setup/payment.
 * REUSE IN FUTURE PROJECTS: copy beside any two-column page.
 * WHEN SOMETHING GOES WRONG: layout jumps on load -> shapes differ from the page.
 */

export default function PaymentLoading() {
  return (
    <div role="status" aria-busy="true" className="animate-pulse space-y-4 p-4">
      <span className="sr-only">Loading your payment choices...</span>
      <div className="h-8 w-64 rounded bg-gray-200" />
      <div className="grid gap-3 lg:grid-cols-2">
        <div className="h-80 rounded-2xl bg-gray-200" />
        <div className="h-52 rounded-2xl bg-gray-200" />
      </div>
    </div>
  );
}
