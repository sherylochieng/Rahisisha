**FILE: apps/web/src/hooks/useLiveSearch.js**

## RELATED FILES

- [apps/web/src/hooks/useLiveSearch.js](../../../src/hooks/useLiveSearch.js) (the code this guide explains)
- [apps/web/src/lib/liveSearch.js](../../../src/lib/liveSearch.js) (the rules; guide: [liveSearch.md](../lib/liveSearch.md))
- [apps/web/src/hooks/useDebouncedValue.js](../../../src/hooks/useDebouncedValue.js) (the calm copy of the typed word, reused here)
- [apps/web/tests/liveSearch.test.mjs](../../../tests/liveSearch.test.mjs) (tests the rules)
- [apps/web/src/components/market/SearchBar.js](../../../src/components/market/SearchBar.js) (the only component that uses it)

## WHY THIS FILE EXISTS

The search box must follow the address (so "Clear filters" empties it), and in live mode it must search while the shopper types without flooding the database. Those are two small jobs with tricky timing cases, so they live in one hook and the component stays a plain box.

## WHY IMPORTANT

A result arriving late must not overwrite what the shopper is still typing, and typing must not fill the Back button with ten history entries.

## DANGER

If the hook copied the address word into the box every time the address changed, a slow answer for "dre" would erase the "ss" typed meanwhile. The `lastSent` note prevents that. With `router.push`, Back would walk through every word typed.

## WHAT IT SOLVES

Real life: on Explore shops you type "dress", and after a short pause the list changes by itself. You press Clear filters and the box empties too. (Before this hook the old word stayed in the box while the list was cleared.)

## SYSTEM DESIGN

- Architecture: custom hook (imperative shell) over the pure rules in `lib/liveSearch.js`. Layer: hook (client).
- Flow:

```
typing -> setText -> useDebouncedValue (400 ms quiet) -> shouldRunLiveSearch -> router.replace(address)
  -> server page renders with the new word -> new props -> the hook sees the word it already sent: does nothing
```

- In: `{ enabled, currentWord, action, baseParams, delayMs, minChars }`. Out: `{ text, setText, pending, searchNow }`.
- Must never fetch data itself or build addresses by hand.
- Scaling: per shopper at most one address change per pause in typing; the server side is protected by the page's 60 second data cache and the API rate limit.
- Where it sits: client hooks, beside `useDebouncedValue` and `useCursorList`.

## SYSTEM DESIGN PRINCIPLE

Single responsibility, functional core and imperative shell, URL as state, debounce at the edge, and `startTransition` so typing never freezes while the page loads.

## RULES

1. Off unless `enabled` is true: the box then only mirrors the address.
2. Search only after the pause, and only when `shouldRunLiveSearch` says yes.
3. `replace`, not `push`, and the scroll position stays.
4. The box is overwritten from the address only when the address changed for a reason other than our own search.

## DECISIONS

- `AbortController` with `fetch` from the browser: rejected. The page is a server component and the address is the state; `router.replace` already keeps only the latest navigation.
- Putting the logic inside `SearchBar`: rejected. A component that mixes markup and timing is hard to test and reuse.

## WHERE USED

`SearchBar.js`, in live mode, on Explore products and Explore shops. Home and the header use `SearchBar` with live off, because typing there must not move the shopper to another page.

## TRADEOFFS

Gain: results follow the typing and the database is protected. Cost: a short delay and a little client code.

## HOW TO USE (worked example)

```js
const { text, setText, pending, searchNow } = useLiveSearch({
  enabled: true,
  currentWord: defaultQ,          // the word in the address
  action: '/shops',
  baseParams: { town: 'nairobi' } // filters that typing must keep
});
// <input value={text} onChange={(e) => setText(e.target.value)} />
// a filter that changes at once (not typing): searchNow({ category: 'shoes' })
```

## REUSE IN FUTURE PROJECTS

- Salon booking app: an input over stylists with `action: '/stylists'`.
- Farm produce market: live search over crops.
- Copy the hook and `lib/liveSearch.js`, and change the import of the address writers. Rahisisha-specific: only those writers. First test to run: "it never searches for the word already in the address".
- Snippet for another project: `const { text, setText } = useLiveSearch({ enabled: true, currentWord: q, action: '/stylists', baseParams: {} });`

## LINE BY LINE

- `const router = useRouter();` Next's router, used to change the address without a full reload.
- `const [pending, startTransition] = useTransition();` `pending` is true while the new results load (the box shows a small spinner). Wrapping the navigation in `startTransition` keeps typing smooth.
- `const [text, setText] = useState(currentWord);` what is in the box.
- `const lastSent = useRef(...)` the word the screen shows, or the one we just asked for. A ref, not state, because changing it must not redraw the box.
- `const debounced = useDebouncedValue(text, delayMs);` the same text after `delayMs` of quiet.
- `const latest = useRef({ action, baseParams }); latest.current = ...` keeps the newest filters without restarting the search effect every time the page re-renders (`baseParams` is a new object each time).
- Effect 1 (`[currentWord]`): if the address word differs from `lastSent`, it came from outside (Clear filters, a link). Remember it and show it in the box. If it equals `lastSent` it is only the answer to our own search and nothing is touched, so what you typed since stays.
- Effect 2 (`[debounced, enabled, minChars, router]`): when live and `shouldRunLiveSearch(debounced, lastSent.current, minChars)` is true, set `lastSent` first (so the answer is recognised), then `router.replace(liveSearchHref(...), { scroll: false })` inside `startTransition`.
- `searchNow(extra)`: the same navigation at once, with `extra` overriding the filters. The category box uses it, because choosing a category is one click, not typing.

## WHEN SOMETHING GOES WRONG

- The box keeps an old word after Clear filters: Effect 1 was removed.
- The word you are typing jumps back: `lastSent` is not set before navigating.
- Back takes you through every word: `router.push` was used instead of `replace`.
- No search while typing: `enabled` is false, or the word is under `minChars`.

## IF YOU ONLY READ THIS PART

Give the hook the address word and the filters. It returns the box text, and in live mode it moves the address to the new word after a pause, once per pause, without overwriting what you type.
