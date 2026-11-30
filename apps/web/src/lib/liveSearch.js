// =============================================================================
// FILE: apps/web/src/lib/liveSearch.js   (Week 30 Day 3, marketplace live search)
// =============================================================================
//
// RELATED FILES
//   apps/web/docs/src/lib/liveSearch.md  (its guide, line by line)
//   apps/web/tests/liveSearch.test.mjs  (tests every rule in this file)
//   apps/web/src/hooks/useLiveSearch.js  (the hook that calls these rules while someone types)
//   apps/web/src/components/market/SearchBar.js  (the search box that uses the hook)
//   apps/web/src/lib/marketplaceView.js  (marketplaceHref and shopsHref write the addresses)
//
// WHY THIS FILE EXISTS
//   Shoppers expect results to change while they type, without pressing Enter. But every change of the address makes the
//   server ask the API, and the API asks the database. These pure rules decide WHEN a typed word is worth a search
//   (not on every key, not for one letter, not when nothing changed) and WHICH address to open (keeping every other filter).
//
// WHY IMPORTANT
//   Without the rules, 500 shoppers typing "dress" would send about 2,500 searches (one per key press) instead of
//   about 500. The database is the part of the system that is hardest and most expensive to scale, so we protect it first.
//
// DANGER
//   If shouldRunLiveSearch always said yes, every key press would reach the database and a busy hour could slow every shop
//   on the platform. If liveSearchHref dropped the town or verified filter, typing would silently wipe the shopper's filters.
//
// WHAT IT SOLVES
//   Real life: you are on Explore shops with "Nairobi" picked. You type "d", "dr", "dre", "dres", "dress" quickly.
//   One search for "dress" is sent (after you pause), the Nairobi filter stays, and the results change by themselves.
//
// SYSTEM DESIGN
//   Architecture: functional core plus a thin hook. Layer: lib.
//   Flow (the layers that protect the database):
//     key press -> useLiveSearch waits 400 ms of quiet (debounce) -> shouldRunLiveSearch (at least 2 letters, changed)
//       -> router.replace(address) -> server page -> fetch with 60 second data cache -> API -> rate limiter -> Postgres
//   In: the typed text, the word now in the address, the other filters. Out: true/false, or an address string.
//   Must never: touch React, the network or the address bar itself.
//   Who depends on it: useLiveSearch.js and, through it, SearchBar.js.
//   Scaling: 1 shopper or 10,000, each shopper sends at most one search per pause in typing, and two shoppers who search the
//   same word within a minute share one answer from the server's cache, so the database is asked once.
//   Bad input: spaces only count as empty, very long text is cut by the box (60 letters) and by the API.
//
// SYSTEM DESIGN PRINCIPLE
//   Protect the scarcest resource (the database) in layers: debounce at the edge, minimum length, skip no-op searches,
//   cache shared by everyone, rate limit at the API. Functional core and imperative shell. URL as state.
//
// RULES
//   1. Wait for a quiet moment before searching: LIVE_SEARCH_DELAY_MS (400 ms).
//   2. Search only from 2 letters up: LIVE_SEARCH_MIN_CHARS.
//   3. Emptying the box is allowed, it clears the word.
//   4. Never search for the word that is already in the address.
//   5. A new search always goes back to the first page of results (no old Show more bookmark).
//
// DECISIONS
//   Alternative: search on every key. Rejected: needless load. Alternative: a search-as-you-type endpoint with its own cache
//   (Redis). Not yet: the page's 60 second cache and the debounce are enough for launch; add Redis when real traffic needs it.
//   Alternative: push a new address on every search. Rejected: Back would have to be pressed ten times; we REPLACE instead.
//
// WHERE USED
//   useLiveSearch.js (hook), SearchBar.js (live mode on Explore products and Explore shops).
//
// TRADEOFFS
//   Gain: results update while you type, and the database sees far fewer requests. Cost: results appear about half a second
//   after you stop typing. Change the delay when: users say it feels slow (try 300) or the database is struggling (try 600).
//
// HOW TO USE
//   shouldRunLiveSearch('dre', 'dress')       // true: 3 letters and different from the word on screen
//   shouldRunLiveSearch('d', 'dress')         // false: one letter is not worth a search
//   liveSearchHref('/shops', { town: 'nairobi' }, 'dress')   // '/shops?q=dress&town=nairobi'
//
// REUSE IN FUTURE PROJECTS
//   Example 1, a salon booking app: live search over stylists on /stylists; call liveSearchHref('/stylists', ...) with your
//   own address writer. Example 2, a school fees tracker: live search over students; same delay and minimum.
//   Rahisisha specific: the two address writers from marketplaceView.js. General: the two rules and the numbers.
//   Copy checklist: this file, liveSearch.test.mjs, useLiveSearch.js; change the import of the address writers.
//   First test to run: "it never searches for the word already in the address".
//
// WHEN SOMETHING GOES WRONG
//   Symptom: nothing happens while typing. Cause: the box was not given live. Look at the page's SearchBar props.
//   Symptom: the filters (town, verified) vanish after typing. Cause: baseParams was not passed to SearchBar.
//   Symptom: a search runs for one letter. Cause: LIVE_SEARCH_MIN_CHARS was changed.
// =============================================================================

// =============================================================================
// EXPLAINED PIECE BY PIECE (simple words)
//   LIVE_SEARCH_DELAY_MS: how long to wait after the last key. LIVE_SEARCH_MIN_CHARS: the shortest word worth searching.
//   shouldRunLiveSearch: "is this typed word worth a search now?". liveSearchHref: "where do we go for this word?".
// =============================================================================
import { marketplaceHref, shopsHref } from './marketplaceView.js';

// How long the box must be quiet before we search. 400 ms feels instant to a person and still skips most key presses.
export const LIVE_SEARCH_DELAY_MS = 400;

// The shortest word we search while typing. One letter matches almost everything and costs the most.
export const LIVE_SEARCH_MIN_CHARS = 2;

// shouldRunLiveSearch(text, currentWord, minChars) -> true or false
// What: is this typed text worth a search right now?
//   text = what is in the box. currentWord = the word the results on screen are already for.
// How: false if nothing changed; true when the box was emptied (clears the word); otherwise true only from minChars up.
// Example: ('dress','dress') false, ('','dress') true, ('d','') false, ('dr','') true, ('  dr ','') true.
export function shouldRunLiveSearch(text, currentWord = '', minChars = LIVE_SEARCH_MIN_CHARS) {
  const typed = String(text ?? '').trim();
  const shown = String(currentWord ?? '').trim();
  if (typed === shown) return false;
  if (typed === '') return true;
  return typed.length >= minChars;
}

// liveSearchHref(action, params, text) -> an address
// What: the address to open for the typed word, keeping every other filter and dropping the old Show more bookmark.
//   action = the results page ('/shops' or '/explore'). params = the filters now on screen. text = the typed word.
// Example: ('/shops', { town:'nairobi', verified:true }, ' dress ') -> '/shops?q=dress&town=nairobi&verified=1'
export function liveSearchHref(action, params = {}, text = '') {
  const withWord = { ...params, q: String(text ?? '').trim() };
  return action === '/shops' ? shopsHref(withWord) : marketplaceHref(action, withWord);
}
