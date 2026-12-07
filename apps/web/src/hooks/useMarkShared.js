'use client';

/**
 * FILE: apps/web/src/hooks/useMarkShared.js   (Week 31 Day 2, Setup checklist: remember that the owner shared the shop link)
 *
 * RELATED FILES:
 *  - apps/web/docs/src/hooks/useMarkShared.md : the guide for this file.
 *  - apps/web/src/components/owner/TrackedShopLinkCard.js : the only caller.
 *  - apps/web/src/lib/setupView.js : SETUP_SHARED_API_PATH.
 *  - apps/web/src/lib/apiClient.js : request().
 *  - apps/api/src/controllers/setup.controller.js : postShared, the other end.
 *
 * WHY THIS FILE EXISTS: the share step of the checklist ticks when the owner copies or shares the link once. The tap happens in the browser, so the browser
 *      must tell the API. This hook is that small message, kept out of the card so the card stays plain.
 * WHY IMPORTANT: without it the "Share your shop link" step never ticks and the setup card never goes away.
 * DANGER: it must never block or break the share itself. A failed call is ignored (the owner still copied the link); the next share tries again.
 * WHAT IT SOLVES: owner taps Copy link -> the API remembers the first share -> step 4 ticks on the next page load.
 * SYSTEM DESIGN: layer = hook (browser). Flow: button tap -> [useMarkShared] -> POST /v1/setup/shared -> router.refresh() -> the card and line re-read.
 * SYSTEM DESIGN PRINCIPLE: idempotency (sharing twice is harmless, and the hook sends once per page visit), fail soft, one job per hook.
 * RULES: 1) sends at most once per page visit. 2) never throws to the caller. 3) refreshes the server data afterwards so the tick shows.
 * HOW TO USE: const markShared = useMarkShared();  <button onClick={() => { copy(url); markShared(); }}>
 * REUSE IN FUTURE PROJECTS: 1) Salon app: "booking link shared". 2) Farm marketplace: "stall link shared". Copy the hook; change the path.
 * WHEN SOMETHING GOES WRONG: step 4 never ticks -> check the Network tab for POST /setup/shared (401 = signed out; 500 = migration 044 missing on the database).
 */

import { useCallback, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { request } from '../lib/apiClient';
import { SETUP_SHARED_API_PATH } from '../lib/setupView';

export function useMarkShared() {
  const router = useRouter();
  // WHAT THIS IS: remembers we already told the API on this visit, so five taps send one message.
  const sent = useRef(false);

  // Real life: the owner copies the link, then shares on WhatsApp. Only the first tap calls the API.
  return useCallback(async () => {
    if (sent.current) return;
    sent.current = true;
    try {
      await request(SETUP_SHARED_API_PATH, { method: 'POST' });
      router.refresh(); // re-read the server pages so the tick and the progress bar update
    } catch {
      sent.current = false; // try again on the next tap; the owner's share itself already worked
    }
  }, [router]);
}
