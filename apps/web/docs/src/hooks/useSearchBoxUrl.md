# useSearchBoxUrl.js

**FILE: apps/web/src/hooks/useSearchBoxUrl.js** 

This guide is generated from the file's own header and the comment above every piece of code, so the two always agree. If you change the code, change its comments and re-read this guide.

## RELATED FILES

- [src/hooks/useSearchBoxUrl.js](../../../src/hooks/useSearchBoxUrl.js) : the code itself.
- [apps/web/docs/src/hooks/useSearchBoxUrl.md](useSearchBoxUrl.md) : its own guide
- [apps/web/src/components/owner/payments/PaymentsSearch.js](../../../src/components/owner/payments/PaymentsSearch.js) : the component that uses it
- [apps/web/src/components/shared/SearchBox.js](../../../src/components/shared/SearchBox.js) : the box it drives (value, onChange, onSearch, onClear)
- [apps/web/src/hooks/useDebouncedValue.js](../../../src/hooks/useDebouncedValue.js) : the calm copy of the typed word, reused here
- [apps/web/src/components/owner/ProductsToolbar.js](../../../src/components/owner/ProductsToolbar.js) : does the same job inline today; it can switch to this hook later
- [apps/web/tests/paymentsSearch.test.mjs](../../../tests/paymentsSearch.test.mjs) : checks the wiring

## WHY THIS FILE EXISTS

A list page whose search word lives in the address (?q=wanjiru) needs the same small dance every time: show what is typed, wait until the person pauses, put the word in the address, and clear it again.

## WHY IMPORTANT

Without the pause, every key press asks the server and the list flickers; without keeping the word in the address, Refresh and Back lose the search.

## DANGER

1. Pushing instead of replacing fills the Back button with one entry per letter. 2. Not comparing with the current word makes an endless loop of identical address changes.
  3. A word longer than the limit would be refused by the API, so it is cut here.

## WHAT IT SOLVES

Real life: Amina types w-a-n-j; after a short pause the list shows only Wanjiru's orders and the address says ?q=wanj. She presses the x and the full list returns.

## SYSTEM DESIGN PRINCIPLE

Single responsibility (typing to address), the address is the single source of truth, DRY (any list page can use it).

## SYSTEM DESIGN

Architecture: custom React hook (client). Flow: person types -> [useSearchBoxUrl] -> router.replace(hrefFor(word)) -> server page re-reads ?q -> new list.
  In: the word now in the address, a function that makes an address for a new word, and a delay. Out: { text, setText, searchNow, clear }. Must never: fetch data or know what is being searched.
  Scale: one address change per pause, not per key.

## RULES

1. Replace, never push. 2. Skip when the word did not change (compared with the last word this hook sent, not with the address, so fast typing is never overwritten). 3. An empty word removes the search. 4. Cut at maxLength.

## WHY IT IS USED

PaymentsSearch uses it for the Paid orders and Waiting tabs.

## PRACTICAL EXAMPLE

const { text, setText, searchNow, clear } = useSearchBoxUrl({ word: q, hrefFor: (w) => paymentsHref({ view, q: w }) });
  <SearchBox value={text} onChange={setText} onSearch={searchNow} onClear={clear} ... />

## DECISIONS

A hook (not copy-paste) because Products already does this inline and Payments needs it too: the third copy would be the one that drifts.

## WHERE USED

apps/web/src/components/owner/payments/PaymentsSearch.js.

## TRADEOFFS

Gain: one tested pattern. Cost: ProductsToolbar still has its own copy until someone moves it over, which is safe to do later.

## HOW TO USE

1. Pass word (the current ?q), hrefFor (a function from a word to an address) and optionally delayMs and maxLength. 2. Give text, setText, searchNow and clear to the SearchBox.

## REUSE IN FUTURE PROJECTS

1. A salon booking app: search bookings by client. hrefFor = (w) => `/bookings?q=${w}`. 2. A school fee tracker: search fee payments by parent.
  Copy this file and useDebouncedValue.js; nothing here is specific to Rahisisha. First test: type, pause, and watch the address change.

## WHEN SOMETHING GOES WRONG

Symptom: the list flickers on every key. Cause: delayMs too small. Symptom: Back needs ten presses. Cause: push instead of replace.
  Symptom: the box shows an old word after Clear. Cause: the word prop did not change; clear sets the text itself.

## EXPLAINED PIECE BY PIECE

useState keeps what is typed. useDebouncedValue gives a calm copy. The effect changes the address when the calm copy differs from the address word. searchNow and clear do it immediately.

## LINE BY LINE

Each block below is the real code. The plain-words explanation is the comment that sits above it in the file.

```js
import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useDebouncedValue } from './useDebouncedValue';
```

Plain words: this block is explained by the comments written inside it (see the code above).

```js
export function useSearchBoxUrl({ word = '', hrefFor, delayMs = 350, maxLength = 60 }) {
  const router = useRouter();
  const [text, setTextRaw] = useState(word);
  const calm = useDebouncedValue(text, delayMs);

  // The last word WE put in the address. If the address later shows a different word, someone else changed it (Clear filters, the Back button) and the box must follow.
  // Real life: Amina types "wanj", the address becomes ?q=wanj and the box must NOT be rewritten while she is already typing "wanjiru".
  const sent = useRef(word);
  useEffect(() => {
    if (word !== sent.current) {
      sent.current = word;
      setTextRaw(word);
    }
  }, [word]);

  // After the person pauses, put the word in the address, unless it is already there.
  useEffect(() => {
    const wanted = calm.trim();
    if (wanted === sent.current) return;
    sent.current = wanted;
    router.replace(hrefFor(wanted), { scroll: false });
    // hrefFor is rebuilt every render on purpose; the word and the calm text are what decide.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [calm]);

  // Pressing the orange button or Enter searches at once.
  function searchNow() {
    const wanted = text.trim();
    if (wanted === sent.current) return;
    sent.current = wanted;
    router.replace(hrefFor(wanted), { scroll: false });
  }

  // The x in the box: empty it and remove the search.
  function clear() {
    setTextRaw('');
    if (sent.current === '') return;
    sent.current = '';
    router.replace(hrefFor(''), { scroll: false });
  }

  return { text, setText: (next) => setTextRaw(String(next).slice(0, maxLength)), searchNow, clear };
}
```

useSearchBoxUrl({ word, hrefFor, delayMs, maxLength }) -> { text, setText, searchNow, clear }. word = the word now in the address ('' when none). hrefFor(word) = the address to open for a word ('' means no search).

## WHEN SOMETHING GOES WRONG / WHEN A TEST FAILS

Symptom: the list flickers on every key. Cause: delayMs too small. Symptom: Back needs ten presses. Cause: push instead of replace.
  Symptom: the box shows an old word after Clear. Cause: the word prop did not change; clear sets the text itself.

## If you only read this part

- **Why This File Exists:**   A list page whose search word lives in the address (?q=wanjiru) needs the same small dance every time: show what is typed, wait until the person pauses, put the word in the address, and clear it again.
- **What It Solves:**   Real life: Amina types w-a-n-j; after a short pause the list shows only Wanjiru's orders and the address says ?q=wanj. She presses the x and the full list returns.
- **How To Use:**   1. Pass word (the current ?q), hrefFor (a function from a word to an address) and optionally delayMs and maxLength. 2. Give text, setText, searchNow and clear to the SearchBox.
