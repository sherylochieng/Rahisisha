// =============================================================================
// FILE: apps/web/src/hooks/useOrdersOverview.js   (Week 30 Day 4, owner orders screen)
// =============================================================================
//
// RELATED FILES
//   apps/web/docs/src/hooks/useOrdersOverview.md   its guide
//   apps/web/src/lib/api.js   api.getOrdersOverview, the one network call
//   apps/web/src/lib/ownerSignedOut.js   isSignedOutError: when to send the owner to /login
//   apps/web/src/lib/ownerOrdersView.js   overviewCards and filterCount read what this hook returns
//   apps/web/src/components/owner/orders/OwnerOrdersScreen.js   the only user of this hook
//   apps/api/src/controllers/ownerOrders.controller.js   GET /v1/orders/overview, the tally this hook reads
//
// WHY THIS FILE EXISTS: the cards and the chip numbers come from one small answer (the overview). It must be fetched on arrival, refreshed every half minute, refreshed when the owner comes back to the tab, and refreshed on demand after she changes an order.
// WHY IMPORTANT: this is how a new customer order shows up without the owner pressing reload. A stale tally would hide a paid order.
// DANGER: 1. The poll only runs while the tab is visible (an open tab in a bag must not hammer the API). 2. The first failure shows nothing wrong (the cards stay as dashes) because the list below still works; only a 401 changes the page. 3. Never poll faster than every 15 seconds: the API has a rate limit per login.
// WHAT IT SOLVES: Real life: a customer pays at 10:02. At 10:02:30 the "New orders" card on Amina's open screen says 1 more, with no click.
// SYSTEM DESIGN: web hook layer. Component -> useOrdersOverview() -> api.getOrdersOverview -> API aggregate query. 1 shop: 2 requests a minute. 10,000 shops with the screen open: 20,000 cheap aggregate queries a minute, each one indexed and shop-scoped.
// SYSTEM DESIGN PRINCIPLE: polling with visibility awareness, last-request-wins, separation of concerns.
// RULES: 1. Fetch on mount. 2. Poll every 30 seconds while the tab is visible. 3. Fetch again when the tab becomes visible or the window gets focus. 4. refresh() fetches now.
// HOW TO USE: const { overview, refresh } = useOrdersOverview(); overview is null until the first answer, then { counts, newCount, needsFeeMessage, today }. Call refresh() after you change an order.
// REUSE IN FUTURE PROJECTS: a salon booking app (today's bookings count), a school fee tracker (fees collected today). Copy the hook and change the api call. Snippet: const { overview, refresh } = useOrdersOverview({ intervalMs: 60000 });
// WHEN SOMETHING GOES WRONG: numbers never update -> the tab is hidden, or GET /orders/overview fails (Network tab). Numbers flash between two values -> two polls overlap; the counter below drops the older one.
// =============================================================================
//
// EXPLAINED PIECE BY PIECE (simple words, real life)
//   PIECE 1  load()          ask the API for the tally and keep the newest answer.
//   PIECE 2  the effect      ask now, then every 30 seconds, and again when the owner returns to the tab.

'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { api } from '../lib/api';
import { isSignedOutError } from '../lib/ownerSignedOut';

// How often to ask while the tab is visible.
const DEFAULT_INTERVAL_MS = 30000;

export function useOrdersOverview({ intervalMs = DEFAULT_INTERVAL_MS } = {}) {
  const router = useRouter();
  const [overview, setOverview] = useState(null);
  const latest = useRef(0);

  // PIECE 1: one fetch. Only the newest question's answer is kept.
  const load = useCallback(() => {
    latest.current += 1;
    const mine = latest.current;
    return api
      .getOrdersOverview()
      .then((res) => {
        if (mine === latest.current && res && res.data) setOverview(res.data);
      })
      .catch((err) => {
        if (mine === latest.current && isSignedOutError(err)) router.replace('/login');
      });
  }, [router]);

  // PIECE 2: now, every intervalMs while visible, and when the owner comes back.
  useEffect(() => {
    load();
    const tick = () => {
      if (document.visibilityState === 'visible') load();
    };
    const timer = setInterval(tick, intervalMs);
    document.addEventListener('visibilitychange', tick);
    window.addEventListener('focus', tick);
    return () => {
      clearInterval(timer);
      document.removeEventListener('visibilitychange', tick);
      window.removeEventListener('focus', tick);
    };
  }, [load, intervalMs]);

  return { overview, refresh: load };
}
