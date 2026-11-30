**FILE: apps/web/src/lib/liveSearch.js**

## RELATED FILES

- [apps/web/src/lib/liveSearch.js](../../../src/lib/liveSearch.js) (the code this guide explains)
- [apps/web/tests/liveSearch.test.mjs](../../../tests/liveSearch.test.mjs) (tests every rule; guide: [liveSearch.test.md](../../tests/liveSearch.test.md))
- [apps/web/src/hooks/useLiveSearch.js](../../../src/hooks/useLiveSearch.js) (the hook that calls these rules; guide: [useLiveSearch.md](../hooks/useLiveSearch.md))
- [apps/web/src/components/market/SearchBar.js](../../../src/components/market/SearchBar.js) (the box that uses the hook)
- [apps/web/src/lib/marketplaceView.js](../../../src/lib/marketplaceView.js) (`marketplaceHref` and `shopsHref` write the addresses)

## WHY THIS FILE EXISTS

Shoppers expect results to change while they type, without pressing Enter. But every change of the address makes the server ask the API, and the API asks the database. These pure rules decide WHEN a typed word is worth a search (not on every key, not for one letter, not when nothing changed) and WHICH address to open (keeping every other filter).

## WHY IMPORTANT

Without the rules, 500 shoppers typing "dress" would send about 2,500 searches (one per key press) instead of about 500. The database is the hardest and most expensive part of the system to scale, so we protect it first.

## DANGER

If `shouldRunLiveSearch` always said yes, every key press would reach the database and a busy hour could slow every shop on the platform. If `liveSearchHref` dropped the town or verified filter, typing would silently wipe the shopper's filters.

## WHAT IT SOLVES

Real life: you are on Explore shops with "Nairobi" picked. You type "d", "dr", "dre", "dres", "dress" quickly. One search for "dress" is sent after you pause, the Nairobi filter stays, and the results change by themselves.

## SYSTEM DESIGN

- Architecture: functional core plus a thin hook. Layer: lib.
- The layers that protect the database, in order:

```
key press -> useLiveSearch waits 400 ms of quiet (debounce)
  -> shouldRunLiveSearch (at least 2 letters, and different from what is shown)
  -> router.replace(address) -> server page
  -> fetch with a 60 second data cache (same word = one answer for everyone)
  -> API rate limiter -> Postgres
```

- In: the typed text, the word now in the address, the other filters. Out: true or false, or an address string.
- Must never touch React, the network or the address bar.
- Who depends on it: `useLiveSearch.js` and, through it, `SearchBar.js`.
- Scaling: 1 shopper or 10,000, each shopper sends at most one search per pause in typing, and two shoppers searching the same word within a minute share one cached answer, so the database is asked once.
- Bad input: spaces only count as empty; the box cuts text at 60 letters and the API checks again.

## SYSTEM DESIGN PRINCIPLE

Protect the scarcest resource (the database) in layers: debounce at the edge, a minimum length, skipping no-op searches, a cache shared by everyone, a rate limit at the API. Functional core and imperative shell. URL as state.

## RULES

1. Wait for a quiet moment before searching: 400 ms.
2. Search only from 2 letters up.
3. Emptying the box is allowed; it clears the word.
4. Never search for the word that is already in the address.
5. A new search always goes back to the first page of results.

## DECISIONS

- Search on every key: rejected, needless load.
- A separate search-as-you-type endpoint with its own cache (Redis): not yet. The page cache and the debounce are enough for launch; add it when real traffic needs it.
- Push a new address on every search: rejected, Back would need ten presses. We replace instead.

## WHERE USED

`useLiveSearch.js` and `SearchBar.js` (live mode on Explore products and Explore shops).

## TRADEOFFS

Gain: results follow the typing and the database sees far fewer requests. Cost: results appear about half a second after you stop typing. Change the delay when users say it feels slow (try 300) or the database is struggling (try 600).

## HOW TO USE (worked example)

```js
shouldRunLiveSearch('dre', 'dress');   // true: 3 letters and different from the word on screen
shouldRunLiveSearch('d', 'dress');     // false: one letter is not worth a search
liveSearchHref('/shops', { town: 'nairobi' }, 'dress');  // '/shops?q=dress&town=nairobi'
```

## REUSE IN FUTURE PROJECTS

- Salon booking app: live search over stylists on `/stylists`; replace the two address writers with your own.
- School fees tracker: live search over students; keep the same delay and minimum.
- Rahisisha-specific: the two address writers from `marketplaceView.js`. General: the two rules and the numbers.
- Copy checklist: this file, `liveSearch.test.mjs`, `useLiveSearch.js`. First test to run: "it never searches for the word already in the address".

## LINE BY LINE

```js
export const LIVE_SEARCH_DELAY_MS = 400;
export const LIVE_SEARCH_MIN_CHARS = 2;
```
The pause and the shortest word. 400 ms feels instant to a person but skips most key presses. One letter matches nearly every shop and costs the database the most.

```js
export function shouldRunLiveSearch(text, currentWord = '', minChars = LIVE_SEARCH_MIN_CHARS) {
  const typed = String(text ?? '').trim();
  const shown = String(currentWord ?? '').trim();
  if (typed === shown) return false;
  if (typed === '') return true;
  return typed.length >= minChars;
}
```
- `typed` and `shown` are the cleaned texts (nothing crashes on null; spaces are ignored).
- Same word as on screen: no search (this is also what stops a loop after the answer arrives).
- Emptied box while a word is on screen: search, so the list goes back to everything.
- Otherwise only from `minChars` letters.
- Real life: `('dress','dress')` false, `('','dress')` true, `('d','')` false, `('dr','')` true.

```js
export function liveSearchHref(action, params = {}, text = '') {
  const withWord = { ...params, q: String(text ?? '').trim() };
  return action === '/shops' ? shopsHref(withWord) : marketplaceHref(action, withWord);
}
```
- Copies the current filters and sets the new word. `shopsHref` and `marketplaceHref` already leave out empty words and defaults, so an empty word gives the clean address.
- The old Show more bookmark is not part of the filters, so it is dropped on its own.
- Real life: `('/shops', { town:'nairobi', verified:true }, ' dress ')` gives `/shops?q=dress&town=nairobi&verified=1`.

## WHEN SOMETHING GOES WRONG

- Nothing happens while typing: the page did not pass `live` to `SearchBar`.
- Town or Verified vanish after typing: the page did not pass `baseParams`.
- A search runs for one letter: `LIVE_SEARCH_MIN_CHARS` was changed.
- The same word searches again and again: the "already in the address" check was removed.

## IF YOU ONLY READ THIS PART

Two rules: `shouldRunLiveSearch` says whether a typed word is worth a search, and `liveSearchHref` says where to go, keeping the other filters. Delay 400 ms, minimum 2 letters.
