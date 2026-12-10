// =============================================================================
// FILE: apps/web/src/components/shop/TrackView.js   (Week 31 Day 4, Interest and visits: the page-open doorbell)
// =============================================================================
//
// RELATED FILES
//   apps/web/docs/src/components/shop/TrackView.md  .. the guide for this file
//   apps/web/src/hooks/useTrackEvent.js  .. does the counting
//   apps/web/src/lib/trackEvent.js  .. the rules
//   apps/web/src/app/shop/[slug]/page.js  .. draws it once on the shop home page (visit)
//   apps/web/src/app/shop/[slug]/p/[id]/page.js  .. draws it on a product page (visit and product_view)
//   apps/web/tests/interestLayout.test.mjs  .. checks both pages draw it
//
// WHY THIS FILE EXISTS
//   The shop pages are server components, which cannot run code in the shopper's browser. This tiny client component is the doorbell: when the page opens in the browser it rings once for each thing to count, and draws nothing.
//
// WHY IMPORTANT
//   It is the only way a visit is ever counted. Without it Interest and visits would show taps but no visitors.
//
// DANGER
//   If it drew something, the shop page layout would shift. If it did not depend only on its props, it could ring again on every redraw (the throttle would still stop double counting, but the work is wasted).
//
// WHAT IT SOLVES
//   Real life: Wanjiru opens a link to Black heels. The product page draws <TrackView slug='bree-shoes' events=[visit, product_view heels] /> and both are counted once.
//
// SYSTEM DESIGN
//   Layer: component (client, renders nothing).
//   Flow: server page -> TrackView (browser) -> useTrackEvent -> API.
//   In: slug, events [{ kind, productId? }]. Out: null. Must never render markup.
//   Scaling: one effect per page open.
//
// SYSTEM DESIGN PRINCIPLE
//   Thin shell: all rules are in trackEvent.js, memory in the hook. Island architecture: only this small piece is client code on an otherwise server-drawn page.
//
// RULES
//   - Renders null.
//   - Runs once per page open (dependency is the slug and the events text).
//   - Sends only the kinds it is given.
//
// WHY IT IS USED
//   Both shop pages need to ring the doorbell; one component means one place to change.
//
// PRACTICAL EXAMPLE
//   <TrackView slug={slug} events={[{ kind: 'visit' }]} />
//
// DECISIONS
//   A component rather than code inside each page, because pages are server components.
//
// WHERE USED
//   app/shop/[slug]/page.js and app/shop/[slug]/p/[id]/page.js.
//
// TRADEOFFS
//   Counts only when JavaScript runs; a shopper with scripts blocked is not counted. Fine for a rough count.
//
// HOW TO USE
//   Put <TrackView slug={slug} events={[{ kind: 'product_view', productId: id }]} /> anywhere in the page.
//
// REUSE IN FUTURE PROJECTS
//   1. Salon app: <TrackView slug={salon} events={[{kind:'page_view'}]} /> on the services page.
//   2. School fees app: on the fees page to see how many parents looked.
//   Copy checklist: TrackView.js + useTrackEvent.js + trackEvent.js; first test: tests/interestLayout.test.mjs equivalent. Rahisisha-specific: slug and kind words.
//
// WHEN SOMETHING GOES WRONG
//   Symptom: visits stay 0. Cause: TrackView missing from the page, or the API not redeployed. Where: view the page source for the component, then the Network tab. Fix: add it or redeploy.
//
// EXPLAINED PIECE BY PIECE
//   The component runs an effect after the page shows. For each event it calls track. It returns null so nothing is drawn.
// =============================================================================
'use client';

import { useEffect } from 'react';

import { useTrackEvent } from '../../hooks/useTrackEvent';

// TrackView({ slug, events }) -> draws nothing; counts each event once when the page opens in the browser.
// The effect depends on the events written as text, so a page that passes a new array with the same content does not ring again.
export default function TrackView({ slug, events = [] }) {
  const { track } = useTrackEvent(slug);
  const text = JSON.stringify(events);

  useEffect(() => {
    for (const e of JSON.parse(text)) track(e.kind, e.productId);
  }, [track, text]);

  return null;
}
