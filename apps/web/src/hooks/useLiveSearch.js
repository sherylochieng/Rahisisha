'use client';
// =============================================================================
// FILE: apps/web/src/hooks/useLiveSearch.js   (Week 30 Day 3, marketplace live search)
// =============================================================================
//
// RELATED FILES
//   apps/web/docs/src/hooks/useLiveSearch.md  (its guide, argument by argument)
//   apps/web/src/lib/liveSearch.js  (the rules: when to search and which address to open)
//   apps/web/tests/liveSearch.test.mjs  (tests those rules)
//   apps/web/src/hooks/useDebouncedValue.js  (the calm copy of the typed word, reused here)
//   apps/web/src/components/market/SearchBar.js  (the only component that uses it)
//
// WHY THIS FILE EXISTS
//   The search box must follow the address (so "Clear filters" empties it), and in live mode it must search while the shopper
//   types without flooding the database. That is two small jobs with a few tricky timing cases, so they live in one hook and
//   the component stays a plain box.
//
// WHY IMPORTANT
//   The timing cases are easy to get wrong: a result arriving late must not overwrite what the shopper is still typing, and
//   typing must not fill the Back button with ten history entries.
//
// DANGER
//   If the hook copied the address word into the box every time it changed, a slow answer for "dre" would erase the "ss" you
//   typed meanwhile. The `lastSent` note below prevents that. If it used router.push instead of replace, Back would walk
//   through every word you typed.
//
// WHAT IT SOLVES
//   Real life: on Explore shops you type "dress". After a short pause the list changes by itself. You press Clear filters:
//   the box empties too (before this hook the old word stayed in the box while the list was cleared).
//
// SYSTEM DESIGN
//   Architecture: custom hook (imperative shell) over the pure rules in lib/liveSearch.js. Layer: hook (client).
//   Flow: typing -> setText -> useDebouncedValue (400 ms of quiet) -> shouldRunLiveSearch -> router.replace(address)
//         -> server page renders with the new word -> new props -> the hook sees the word it already sent and does nothing.
//   In: { enabled, currentWord, action, baseParams, delayMs, minChars }. Out: { text, setText, pending, searchNow }.
//   Must never: fetch data itself or build addresses by hand (liveSearchHref does).
//   Scaling: per shopper at most one address change per pause in typing; the server side is protected by the page's 60 second
//   data cache and the API rate limit (see lib/liveSearch.js).
//   Where it sits: client hooks, beside useDebouncedValue and useCursorList.
//
// SYSTEM DESIGN PRINCIPLE
//   Single responsibility (one hook, one job), functional core / imperative shell, URL as state, debounce at the edge to
//   protect the database, optimistic UI with startTransition so typing never freezes while the page loads.
//
// RULES
//   1. Off unless enabled is true: the box then only mirrors the address.
//   2. Search only after the pause, only when shouldRunLiveSearch says yes.
//   3. replace, not push, and scroll stays where it is.
//   4. The box is overwritten from the address only when the address changed for a reason other than our own search.
//
// DECISIONS
//   Alternative: AbortController and fetch from the browser. Rejected: the page is a server component, the address is the
//   state, and router.replace already keeps only the latest navigation. Alternative: put the logic in SearchBar. Rejected:
//   a component that mixes markup and timing is hard to test and reuse; the hook is reusable for any search box.
//
// WHERE USED
//   SearchBar.js, in live mode, on Explore products and Explore shops.
//
// TRADEOFFS
//   Gain: results follow the typing and the database is protected. Cost: a short delay and a little client code.
//
// HOW TO USE
//   const { text, setText, pending, searchNow } = useLiveSearch({
//     enabled: true, currentWord: defaultQ, action: '/shops', baseParams: { town: 'nairobi' },
//   });
//   <input value={text} onChange={(e) => setText(e.target.value)} />
//   // when a filter changes at once (not typing): searchNow({ category: 'shoes' })
//
// REUSE IN FUTURE PROJECTS
//   Example 1, a salon booking app: <input> over stylists with action '/stylists'. Example 2, a farm produce market: live
//   search over crops. Copy the hook and lib/liveSearch.js, change the import of the address writers.
//   Rahisisha specific: nothing in the hook itself, only the address writers. First test to run: "it never searches for the
//   word already in the address". Imagined snippet:
//     const { text, setText } = useLiveSearch({ enabled: true, currentWord: q, action: '/stylists', baseParams: {} });
//
// WHEN SOMETHING GOES WRONG
//   Symptom: the box keeps an old word after Clear filters. Cause: the sync effect was removed. Symptom: the word you are
//   typing jumps back. Cause: lastSent is not updated before navigating. Symptom: Back takes you through every word.
//   Cause: router.push was used. Symptom: no search while typing. Cause: enabled is false or the word is under minChars.
// =============================================================================

// =============================================================================
// EXPLAINED PIECE BY PIECE (simple words)
//   text: what is in the box. debounced: the same text after a quiet moment. lastSent: the word the screen already shows or
//   is about to show. Effect 1 copies a changed address word into the box. Effect 2 starts the search after the pause.
// =============================================================================
import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState, useTransition } from 'react';

import { LIVE_SEARCH_DELAY_MS, LIVE_SEARCH_MIN_CHARS, liveSearchHref, shouldRunLiveSearch } from '../lib/liveSearch';
import { useDebouncedValue } from './useDebouncedValue';

// useLiveSearch({ enabled, currentWord, action, baseParams, delayMs, minChars })
//   enabled: search while typing? (false = the box only mirrors the address)
//   currentWord: the word now in the address (from the server page).
//   action: the results page, '/shops' or '/explore'.  baseParams: the other filters on screen (town, verified, sort ...).
//   delayMs, minChars: the quiet time and the shortest word (defaults from lib/liveSearch.js).
// Returns { text, setText, pending, searchNow }.
export function useLiveSearch({
  enabled = false,
  currentWord = '',
  action = '/explore',
  baseParams = {},
  delayMs = LIVE_SEARCH_DELAY_MS,
  minChars = LIVE_SEARCH_MIN_CHARS,
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  // What is in the box.
  const [text, setText] = useState(currentWord);
  // The word the screen shows, or the one we just asked for. Starts as the address word.
  const lastSent = useRef(String(currentWord).trim());
  // The calm copy of the text: it only changes after delayMs without typing.
  const debounced = useDebouncedValue(text, delayMs);

  // The newest filters and page, kept in a ref so the effect below does not restart when the page re-renders.
  const latest = useRef({ action, baseParams });
  latest.current = { action, baseParams };

  // Effect 1: the address word changed from OUTSIDE (Clear filters, a link): show it in the box.
  // If it is only the answer to our own search, lastSent already holds it, so the box (and what you typed since) is left alone.
  useEffect(() => {
    const word = String(currentWord).trim();
    if (word !== lastSent.current) {
      lastSent.current = word;
      setText(word);
    }
  }, [currentWord]);

  // Effect 2: after the pause, search if it is worth it. replace (not push) keeps Back clean; scroll:false keeps the page still.
  useEffect(() => {
    if (!enabled) return;
    if (!shouldRunLiveSearch(debounced, lastSent.current, minChars)) return;
    lastSent.current = String(debounced).trim();
    const { action: page, baseParams: filters } = latest.current;
    startTransition(() => {
      router.replace(liveSearchHref(page, filters, debounced), { scroll: false });
    });
  }, [debounced, enabled, minChars, router]);

  // searchNow(extra): go at once, for a change that is not typing (the category box). extra overrides the filters.
  function searchNow(extra = {}) {
    lastSent.current = String(text).trim();
    const { action: page, baseParams: filters } = latest.current;
    startTransition(() => {
      router.replace(liveSearchHref(page, { ...filters, ...extra }, text), { scroll: false });
    });
  }

  return { text, setText, pending, searchNow };
}
