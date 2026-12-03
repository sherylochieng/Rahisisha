// =============================================================================
// FILE: apps/web/src/hooks/useCopyLink.js   (Week 30 Day 3, Products page, step 2a)
// =============================================================================
//
// RELATED FILES
//   apps/web/docs/src/hooks/useCopyLink.md  (its guide)
//   apps/web/src/lib/shareLinks.js  (builds the link and sentence copied or shared)
//   apps/web/src/components/owner/ShopLinkCard.js  (has the original inline version; switches to this hook in 2b)
//   apps/web/src/components/owner/ProductRow.js  (will use it in 2b)
//
// WHY THIS FILE EXISTS
//   Copying a link and saying "Copied!" for a few seconds was written inside ShopLinkCard. The Products page now needs it
//   on the shop bar AND on every product row. This hook is that behaviour, written once.
//
// WHY IMPORTANT
//   Without it each button would carry its own copy of the clipboard code and the timer. A bug (a timer left running after
//   the page closes, a failed clipboard) would have to be fixed in many places.
//
// DANGER
//   1. The clipboard can refuse (old browser, no permission): copy must always catch and say so.
//   2. navigator does not exist on the server; canShare is decided in an effect (after the first paint) so the server and
//      browser draw the same page first.
//   3. The timer must be cleared when the page closes or when a new copy starts, or it updates a page that is gone.
//
// WHAT IT SOLVES
//   Real life: the owner taps Copy link on a product row; the row says "Copied!" for three seconds and the message
//   disappears; on a phone with a share sheet a "Share..." button can also appear.
//
// SYSTEM DESIGN
//   Layer: hook (browser state). Flow: component -> useCopyLink -> navigator.clipboard / navigator.share.
//   In: a delay. Out: { message, canShare, copy(url), share(data) }. Must never: build the link (lib/shareLinks.js does that)
//   or call the API. Scale: one tiny state per button. Two taps close together: the newer cancels the older timer.
//
// SYSTEM DESIGN PRINCIPLE
//   Separation of concerns: building links (pure lib) is apart from touching the browser (this hook). DRY: one clipboard
//   implementation for every button.
//
// RULES
//   1. 'use client' at the top (it uses browser features). 2. Always catch. 3. Clean the timer in the effect cleanup.
//   4. Draw the message in a role="status" line so screen readers announce it.
//
// WHY IT IS USED
//   ShopLinkBar and ProductRow (2b) and the dashboard ShopLinkCard (2b change) will call it.
//
// PRACTICAL EXAMPLE
//   const { message, copy } = useCopyLink();  <button onClick={() => copy(url)}>Copy link</button>  <p role="status">{message}</p>
//
// DECISIONS
//   - Returns the message instead of drawing a toast: each row shows it beside its own buttons.
//   - share() swallows the cancel error: closing the share sheet is a normal choice.
//   - 3 seconds default: long enough to read, short enough not to linger.
//
// WHERE USED
//   Step 2b components. Behaviour checked by a harness (see guide) because the web project has no component test tool yet.
//
// TRADEOFFS
//   + One implementation. - Uses the Clipboard API, which needs a secure page (https or localhost): fine for the live site.
//
// HOW TO USE
//     const { message, canShare, copy, share } = useCopyLink();
//     <button type="button" onClick={() => copy(url)}>Copy link</button>
//     {canShare && <button type="button" onClick={() => share({ title, text, url })}>Share...</button>}
//     <p role="status">{message}</p>
//
// REUSE IN FUTURE PROJECTS
//   (a) A salon app: "Copy booking link". (b) A school app: "Copy fee payment link". Copy the file as it is, nothing in it
//   is Rahisisha-specific. Snippet: const { message, copy } = useCopyLink(2000); then copy(bookingUrl).
//   Checklist: copy the hook; no environment variables; test by clicking and pasting somewhere.
//
// WHEN SOMETHING GOES WRONG
//   - "Could not copy" on a live page: the page is not on https, or the browser blocked the clipboard; the link is still
//     shown for hand copying.
//   - The message never disappears: the timer was removed.
//   - Hydration warning: canShare was set during render instead of in the effect.
//
// =============================================================================
// EXPLAINED PIECE BY PIECE
//   useState message  = THE WORDS under the button ("Copied!").
//   useState canShare = DOES THIS PHONE HAVE A SHARE SHEET? (decided after first paint)
//   timer (useRef)    = THE STOPWATCH that clears the words.
//   flash             = SHOW THE WORDS, THEN CLEAR THEM.
//   copy / share      = PUT THE LINK ON THE CLIPBOARD / OPEN THE SHARE SHEET.
// =============================================================================


'use client';

import { useCallback, useEffect, useRef, useState } from 'react';

// useCopyLink(resetMs): copy a link to the clipboard and say so for a few seconds.
//   resetMs = how long the "Copied!" words stay (default 3 seconds).
//   Returns { message, canShare, copy, share }:
//     message   "Copied!" / a failure sentence / "" (draw it in a role="status" line)
//     canShare  true when this phone can open its own share sheet (navigator.share)
//     copy(url) put the link on the clipboard
//     share({ title, text, url }) open the share sheet (cancel is not an error)
// (Week 30 Day 4) failText: optional words when the clipboard refuses. The default still talks about a link; the order number
// strip passes its own words so the shopper is told to copy the NUMBER.
export function useCopyLink(resetMs = 3000, failText = 'Could not copy. Select the link and copy it by hand.') {
  // The words under the button.
  const [message, setMessage] = useState('');
  // Whether the share sheet exists. Decided AFTER the first paint (in an effect), because the server
  // has no navigator and the page would otherwise draw one thing there and another in the browser.
  const [canShare, setCanShare] = useState(false);
  // The timer that clears the words; kept in a ref so a new copy can cancel the old timer.
  const timer = useRef(null);

  useEffect(() => {
    setCanShare(typeof navigator !== 'undefined' && typeof navigator.share === 'function');
    // When the page closes, stop the timer so it does not try to update a page that is gone.
    return () => clearTimeout(timer.current);
  }, []);

  // flash(text): show the words, then clear them after resetMs.
  const flash = useCallback((text) => {
    setMessage(text);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setMessage(''), resetMs);
  }, [resetMs]);

  // copy(url): the clipboard can refuse (old browser, no permission), so we always catch.
  const copy = useCallback(async (url) => {
    try {
      await navigator.clipboard.writeText(url);
      flash('Copied!');
    } catch {
      flash(failText);
    }
  }, [flash, failText]);

  // share(data): closing the share sheet throws an AbortError; that is a normal choice, not a problem.
  const share = useCallback(async (data) => {
    try {
      await navigator.share(data);
    } catch {
      // cancelled: nothing to do
    }
  }, []);

  return { message, canShare, copy, share };
}
