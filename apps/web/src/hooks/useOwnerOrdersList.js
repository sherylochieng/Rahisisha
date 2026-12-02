// =============================================================================
// FILE: apps/web/src/hooks/useOwnerOrdersList.js   (Week 30 Day 4, owner orders screen)
// =============================================================================
//
// RELATED FILES
//   apps/web/docs/src/hooks/useOwnerOrdersList.md   its guide
//   apps/web/src/lib/ownerOrdersView.js   listParams and toQueryString: turn the chosen chip, search and sort into the API question
//   apps/web/src/lib/ownerSignedOut.js   isSignedOutError: when to send the owner to /login
//   apps/web/src/lib/api.js   api.listOrders, the one network call
//   apps/web/src/components/owner/orders/OwnerOrdersScreen.js   the only user of this hook
//   apps/web/src/hooks/useCursorList.js   the admin twin (same paging idea, but it signs out to the ADMIN login, so it cannot be reused here)
//   apps/web/src/hooks/useDebouncedValue.js   the caller debounces the search text BEFORE passing it in
//   apps/api/src/controllers/orders.controller.js   GET /v1/orders, the list this hook reads
//
// WHY THIS FILE EXISTS: the Orders screen shows a list that changes when the owner taps a chip, types in search or flips newest/oldest, and that grows when she taps "Load more". The loading, the paging, the "ignore an old answer" safety and the quiet refresh live here, not inside the component.
// WHY IMPORTANT: without the "ignore old answers" rule, typing fast could show the answer to "wan" after the answer to "wanjiru", and the owner would see the wrong list. Without the hook the component would be 200 lines of fetch code.
// DANGER: 1. Every new question bumps a counter; an answer that arrives after a newer question is thrown away. Remove that and the list can flicker to a stale result. 2. A quiet refresh keeps the list on screen; it must never blank it. 3. The list is read-only here; changes to an order go through the detail panel, then patchItem() updates the row without refetching.
// WHAT IT SOLVES: Real life: Amina types "wanj" then "wanjiru" quickly. Both questions fly to the API; the answer for "wanj" comes back last. The hook ignores it and shows the "wanjiru" result.
// SYSTEM DESIGN: web hook layer. Component -> useOwnerOrdersList({ filter, search, sort }) -> listParams -> api.listOrders -> API -> { items, nextCursor }. State is local to the screen; nothing is cached across pages. Paging uses the API's keyset bookmark (nextCursor), so no order is skipped or repeated while new ones arrive.
// SYSTEM DESIGN PRINCIPLE: separation of concerns (decisions in lib, network in api.js, state here, drawing in components), idempotent loading (the same question twice gives the same list), last-request-wins.
// RULES: 1. A change of filter, search or sort starts again from the first page. 2. Load more appends the next page and ignores rows already shown. 3. 401 sends the owner to /login. 4. Other errors are shown as text with a Try again button (retry).
// HOW TO USE: const list = useOwnerOrdersList({ filter: 'new', search: debouncedText, sort: 'newest' }); list.items, list.loading, list.error, list.nextCursor; list.loadMore(); list.refresh(); list.retry(); list.patchItem(id, { opened_at: '...' }).
// REUSE IN FUTURE PROJECTS: a salon booking app (bookings list with status chips and a name search), a school fee tracker (payments list). Copy the hook, change api.listOrders to your own call and listParams to your own filter rules. Ready-to-paste snippet for another project: const list = useCursorLikeList({ filter, search: useDebouncedValue(text, 350) });
// WHEN SOMETHING GOES WRONG: the list never loads -> look at the browser Network tab for GET /orders (401 = signed out, 400 = a param name does not match the API rules, 500 = migration 041 not run). The list shows the old filter's rows -> a stale answer got through; check the counter logic. "Load more" repeats rows -> the cursor was not replaced.
// =============================================================================
//
// EXPLAINED PIECE BY PIECE (simple words, real life)
//   PIECE 1  paramsKey                the question as text, so React can tell when the question changed.
//   PIECE 2  the first-page effect    ask the API for page one whenever the question changes; ignore old answers.
//   PIECE 3  refresh (quiet)          ask again without blanking the screen (used when a new order arrives).
//   PIECE 4  loadMore                 fetch the next handful and add them to the bottom.
//   PIECE 5  patchItem                change one card on screen without asking the API again (e.g. the New tag disappears).

'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { api } from '../lib/api';
import { listParams, toQueryString } from '../lib/ownerOrdersView';
import { isSignedOutError } from '../lib/ownerSignedOut';

// How many orders one page holds. Matches what the old Orders page showed (20).
const PAGE_SIZE = 20;

export function useOwnerOrdersList({ filter, search, sort }) {
  const router = useRouter();

  // PIECE 1: the question, as text. JSON text compares by value, so an equal question does not refetch.
  const paramsKey = JSON.stringify(listParams({ filter, search, sort }));

  const [state, setState] = useState({ items: [], nextCursor: null, loading: true, loadingMore: false, error: '' });
  // The number of the newest question. An answer whose number is older is ignored.
  const latest = useRef(0);
  // Bumped by retry() to ask the same question again.
  const [attempt, setAttempt] = useState(0);

  // One page of the current question. cursor = the API bookmark for "the page after this one" (null = the first page).
  const fetchPage = useCallback(
    (cursor) => api.listOrders(toQueryString({ ...JSON.parse(paramsKey), limit: PAGE_SIZE, cursor })),
    [paramsKey]
  );

  // PIECE 2: the first page, whenever the question (or a retry) changes.
  useEffect(() => {
    latest.current += 1;
    const mine = latest.current;
    setState((s) => ({ ...s, loading: true, error: '' }));
    fetchPage(null)
      .then((res) => {
        if (mine !== latest.current) return; // a newer question exists, ignore this answer
        setState({ items: res.data, nextCursor: res.nextCursor ?? null, loading: false, loadingMore: false, error: '' });
      })
      .catch((err) => {
        if (mine !== latest.current) return;
        if (isSignedOutError(err)) {
          router.replace('/login');
          return;
        }
        setState({ items: [], nextCursor: null, loading: false, loadingMore: false, error: err.message || 'Could not load your orders.' });
      });
  }, [fetchPage, attempt, router]);

  // PIECE 3: refresh quietly. The old rows stay on screen until the new ones arrive; a failure changes nothing.
  const refresh = useCallback(() => {
    latest.current += 1;
    const mine = latest.current;
    fetchPage(null)
      .then((res) => {
        if (mine !== latest.current) return;
        setState({ items: res.data, nextCursor: res.nextCursor ?? null, loading: false, loadingMore: false, error: '' });
      })
      .catch((err) => {
        if (mine === latest.current && isSignedOutError(err)) router.replace('/login');
      });
  }, [fetchPage, router]);

  // PIECE 4: the next page. Does nothing when there is none or one is already loading.
  const loadMore = useCallback(async () => {
    if (!state.nextCursor || state.loadingMore) return;
    const mine = latest.current;
    setState((s) => ({ ...s, loadingMore: true, error: '' }));
    try {
      const res = await fetchPage(state.nextCursor);
      if (mine !== latest.current) return; // the question changed meanwhile, drop this page
      setState((s) => {
        const seen = new Set(s.items.map((o) => o.id));
        const fresh = res.data.filter((o) => !seen.has(o.id));
        return { ...s, items: [...s.items, ...fresh], nextCursor: res.nextCursor ?? null, loadingMore: false };
      });
    } catch (err) {
      if (mine !== latest.current) return;
      if (isSignedOutError(err)) {
        router.replace('/login');
        return;
      }
      setState((s) => ({ ...s, loadingMore: false, error: err.message || 'Could not load more orders.' }));
    }
  }, [state.nextCursor, state.loadingMore, fetchPage, router]);

  // The Try again button.
  const retry = useCallback(() => setAttempt((n) => n + 1), []);

  // PIECE 5: change one card in place. patch is merged over the row (for example { opened_at: '2026-12-02T08:00:00Z' }).
  const patchItem = useCallback((id, patch) => {
    setState((s) => ({ ...s, items: s.items.map((o) => (o.id === id ? { ...o, ...patch } : o)) }));
  }, []);

  return { ...state, loadMore, refresh, retry, patchItem };
}
