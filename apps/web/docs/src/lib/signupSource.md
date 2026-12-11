# signupSource.js

**FILE: apps/web/src/lib/signupSource.js** 

This guide is generated from the file's own header and the comment above every piece of code, so the two always agree. If you change the code, change its comments and re-read this guide.

---

## RELATED FILES

- [src/lib/signupSource.js](../../../src/lib/signupSource.js) : the code itself.
- [apps/web/docs/src/lib/signupSource.md](signupSource.md) : the guide for this file
- [apps/web/src/components/site/SourceCapture.js](../../../src/components/site/SourceCapture.js) : reads ?ref= on the seller page and remembers it
- [apps/web/src/app/signup/SignupForm.js](../../../src/app/signup/SignupForm.js) : sends the remembered word with the signup
- [apps/web/src/components/admin/SourceChip.js](../../../src/components/admin/SourceChip.js) : shows the word in the admin
- [apps/web/src/app/admin/(panel)/shops/ShopsBrowser.js](../../../src/app/admin/%28panel%29/shops/ShopsBrowser.js) : the filter buttons
- [apps/web/src/lib/posterView.js](../../../src/lib/posterView.js) : POSTER_REF, the word the poster QR carries
- [apps/api/src/utils/signupSource.js](../../../../api/src/utils/signupSource.js) : the API copy of the same rule
- [apps/web/tests/signupSource.test.mjs](../../../tests/signupSource.test.mjs) : proves this file and that it matches the API rule

---

## WHY THIS FILE EXISTS

The poster QR opens /sell?ref=poster. The seller reads the page, then taps Start free, which opens a different page (signup). Something must carry the word 'poster' from the first page to the second. This file holds every rule for that: reading the word from the address, cleaning it, remembering it in the browser, handing it to signup, forgetting it afterwards, and the words the admin shows.
  Real life: Mama Njeri scans a poster, reads /sell for two minutes, taps Start free, and signs up. Her shop is saved as joined from Poster.

---

## WHY IMPORTANT

It is the link between a printed poster and a number in the admin. If the word is lost on the way, posters show zero shops even when they work.

---

## DANGER

If the cleaning rule drifts from the API rule, a word the website keeps is dropped by the API. If storage errors are not caught, a browser that blocks storage breaks the seller page. If the word is not forgotten after signup, a second account created on the same shared phone is counted as a poster signup.

---

## WHAT IT SOLVES

Real life: a shop owner at a market scans a poster on one day and signs up three days later on the same phone. The word is still remembered, so the signup is still counted.

---

## SYSTEM DESIGN PRINCIPLE

Single source of truth, separation of concerns, DRY (one place for each job).

---

## SYSTEM DESIGN

Layer: lib (pure data or rules).

  Flow: Poster QR -> /sell?ref=poster -> SourceCapture -> [rememberSource] -> browser notebook -> SignupForm -> [recallSource] -> POST /v1/signup (source) -> tenants.signup_source -> admin list [sourceLabel].

  Layer: lib (pure; the notebook is passed in so tests use a fake one).

  It takes in: an address query, a notebook and words. It gives out: clean words, labels and filter buttons.
  It must never throw, and never store anything but a short clean word.
  It must never fetch private data or change anything.

---

## RULES

1. The same rule as the API: 1 to 30 of a-z, 0-9, dash, underscore, after trimming and lowercasing.

  2. 'none' is reserved for the admin filter.

  3. Every notebook action is wrapped so a blocked or full notebook never breaks a page.

  4. A word read back from the notebook is cleaned again, because anyone can edit it.

  5. The word is removed after a successful signup.

  6. The word is a marketing hint, never proof, and is not personal data.

---

## WHY IT IS USED

Used by components/site/SourceCapture.js, app/signup/SignupForm.js, components/admin/SourceChip.js, app/admin/(panel)/shops/ShopsBrowser.js.

---

## PRACTICAL EXAMPLE

sourceFromSearch('?ref=poster') // 'poster'
  rememberSource(browserStorage(), 'poster') // true
  recallSource(browserStorage()) // 'poster'
  sourceLabel('poster') // 'Poster'

---

## DECISIONS

localStorage versus a cookie: a cookie would be sent with every request and needs consent wording; localStorage stays in the browser and is read only by the signup form. localStorage versus sessionStorage: sessionStorage is lost when the tab closes, and a seller often signs up later. The address query versus a path (/sell/poster): the query needs no new page.

---

## WHERE USED

components/site/SourceCapture.js, app/signup/SignupForm.js, components/admin/SourceChip.js, app/admin/(panel)/shops/ShopsBrowser.js.

---

## TRADEOFFS

Gain: no cookie, no server, open to new channels. Cost: a seller who signs up on another phone is not counted. Change when: you need exact attribution, then send the word to the server on the first visit.

---

## HOW TO USE

1. On the page that receives the link: rememberSource(browserStorage(), sourceFromSearch(window.location.search)).

  2. On the signup form: const source = recallSource(browserStorage()); send it in the body.

  3. After success: forgetSource(browserStorage()).
  Copyable example for a booking app: rememberSource(browserStorage(), sourceFromSearch('?ref=flyer')).

---

## REUSE IN FUTURE PROJECTS

1. Salon booking app: remember ?ref=instagram on the landing page and send it with the first booking. Copy this file; change SOURCE_LABELS.

  2. School fee tracker: remember ?ref=sms-reminder and send it when a parent registers. Same file.

  Copy checklist: copy signupSource.js, SourceCapture.js and the test; add the same column and cleaner on your server; first test: node --test tests/signupSource.test.mjs. Rahisisha-specific: the wording and brand colours. General: the structure.

---

## WHEN SOMETHING GOES WRONG

Symptom: the admin shows No source for a poster signup. Cause: the seller opened Start free in another browser, or storage is blocked. Fix: expected; check with your own phone.

  Symptom: the word is remembered but not sent. Cause: SignupForm does not read it. Fix: check recallSource in the submit handler.

  Symptom: the website keeps a word the API drops. Cause: the two rules drifted. Fix: run tests/signupSource.test.mjs, test 8 compares them.

---

## EXPLAINED PIECE BY PIECE

cleanSource makes a word safe. sourceFromSearch reads it from an address. browserStorage finds the notebook. remember, recall and forget write, read and remove it. sourceLabel and SOURCE_FILTER_OPTIONS are the words for the admin.

SOURCE_QUERY_KEY = the word in the address that carries the source: /sell?ref=poster. The poster's join QR uses it (POSTER_REF in posterView.js).

---

## LINE BY LINE

Each block below is the real code. The plain-words explanation is the comment that sits above it in the file.

```js
export const SOURCE_QUERY_KEY = 'ref';
```

Plain words: this block is explained by the comments written inside it (see the code above).

```js
export const SOURCE_STORAGE_KEY = 'rb_signup_source';
```

SOURCE_STORAGE_KEY = the name under which the browser remembers the source between the seller page and the signup page.

```js
export const SOURCE_NONE = 'none';
```

SOURCE_NONE = the admin filter word for "shops with no source". Reserved: never a real source (same as the API).

```js
const SOURCE_RE = /^[a-z0-9_-]{1,30}$/;
```

SOURCE_RE = the safe shape of a source word. It is the SAME rule as the API file apps/api/src/utils/signupSource.js and the database CHECK; a test compares the two so they cannot drift apart.

```js
export function cleanSource(value) {
  if (typeof value !== 'string') return null;
  const word = value.trim().toLowerCase();
  if (word === SOURCE_NONE) return null;
  return SOURCE_RE.test(word) ? word : null;
}
```

cleanSource(value) = the usable word, or null. Same rule as the API. Never throws. Real life: ' Poster ' gives 'poster'; 'a b' gives null; 42 gives null.

```js
export function sourceFromSearch(search) {
  if (typeof search !== 'string') return null;
  return cleanSource(new URLSearchParams(search).get(SOURCE_QUERY_KEY));
}
```

sourceFromSearch(search) = the clean source in an address query like '?ref=poster', or null. Real life: window.location.search on /sell?ref=poster gives 'poster'; on /sell it gives null.

```js
export function browserStorage() {
  try {
    return typeof window === 'undefined' ? null : window.localStorage || null;
  } catch {
    return null;
  }
}
```

browserStorage() = the browser's small notebook (localStorage), or null where there is none (the server, or a browser that blocks it). Real life: a private window that forbids storage gives null, and the rest of the code simply does nothing.

```js
export function rememberSource(storage, source) {
  const word = cleanSource(source);
  if (!storage || !word) return false;
  try {
    storage.setItem(SOURCE_STORAGE_KEY, word);
    return true;
  } catch {
    return false;
  }
}
```

rememberSource(storage, source) = write a clean word in the notebook. Returns true when it was saved. Bad words and a missing notebook do nothing.

```js
export function recallSource(storage) {
  if (!storage) return null;
  try {
    return cleanSource(storage.getItem(SOURCE_STORAGE_KEY));
  } catch {
    return null;
  }
}
```

recallSource(storage) = the remembered clean word, or null. A word that was changed by hand in the notebook is cleaned again.

```js
export function forgetSource(storage) {
  if (!storage) return;
  try {
    storage.removeItem(SOURCE_STORAGE_KEY);
  } catch {
    // Nothing to do: a blocked notebook has nothing to forget.
  }
}
```

forgetSource(storage) = remove the word once the signup has worked, so it is never sent twice or to another account on a shared phone.

```js
const SOURCE_LABELS = Object.freeze({ poster: 'Poster' });
```

SOURCE_LABELS = the words the platform admin sees for the known sources. A new source needs no code: it shows as its own word, with a capital.

```js
export function sourceLabel(source) {
  const word = cleanSource(source);
  if (!word) return 'No source';
  return SOURCE_LABELS[word] || word.charAt(0).toUpperCase() + word.slice(1);
}
```

sourceLabel(source) = the words shown in the admin. Empty gives 'No source'. Real life: 'poster' gives 'Poster'; 'whatsapp-link' gives 'Whatsapp-link'; null gives 'No source'.

```js
export const SOURCE_FILTER_OPTIONS = Object.freeze([
  { value: '', label: 'Any' },
  { value: 'poster', label: 'Poster' },
  { value: SOURCE_NONE, label: 'No source' },
]);
```

SOURCE_FILTER_OPTIONS = the buttons of the "Joined from" filter in the admin shops list. value '' means any shop.

---

## WHEN SOMETHING GOES WRONG / WHEN A TEST FAILS

Symptom: the admin shows No source for a poster signup. Cause: the seller opened Start free in another browser, or storage is blocked. Fix: expected; check with your own phone.

  Symptom: the word is remembered but not sent. Cause: SignupForm does not read it. Fix: check recallSource in the submit handler.

  Symptom: the website keeps a word the API drops. Cause: the two rules drifted. Fix: run tests/signupSource.test.mjs, test 8 compares them.

---

## If you only read this part

- **Why This File Exists:**   The poster QR opens /sell?ref=poster. The seller reads the page, then taps Start free, which opens a different page (signup). Something must carry the word 'poster' from the first page to the second. This file holds every rule for that: reading the word from the address, cleaning it, remembering it in the browser, handing it to signup, forgetting it afterwards, and the words the admin shows.   Real life: Mama Njeri scans a poster, reads /sell for two minutes, taps Start free, and signs up. Her shop is saved as joined from Poster.
- **What It Solves:**   Real life: a shop owner at a market scans a poster on one day and signs up three days later on the same phone. The word is still remembered, so the signup is still counted.
- **How To Use:**   1. On the page that receives the link: rememberSource(browserStorage(), sourceFromSearch(window.location.search)).   2. On the signup form: const source = recallSource(browserStorage()); send it in the body.   3. After success: forgetSource(browserStorage()).   Copyable example for a booking app: rememberSource(browserStorage(), sourceFromSearch('?ref=flyer')).
