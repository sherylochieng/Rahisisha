# useCopyLink.js: copy a link and say so

**FILE:** `apps/web/src/hooks/useCopyLink.js`   **Added in:** Week 30 Day 3, Products page, step 2a
**RELATED FILES:** [useCopyLink.md](useCopyLink.md) (its guide) · [shareLinks.js](../../../src/lib/shareLinks.js) (builds the link and sentence copied or shared) · [ShopLinkCard.js](../../../src/components/owner/ShopLinkCard.js) (has the original inline version; switches to this hook in 2b) · `apps/web/src/components/owner/ProductRow.js` (will use it in 2b) (created in step 2b, so not a link yet)

## 1. WHY THIS FILE EXISTS
Copying a link and saying "Copied!" for a few seconds was written inside ShopLinkCard. The Products page now needs it
on the shop bar AND on every product row. This hook is that behaviour, written once.

## 2. WHY IMPORTANT
Without it each button would carry its own copy of the clipboard code and the timer. A bug (a timer left running after
the page closes, a failed clipboard) would have to be fixed in many places.

## 3. DANGER
1. The clipboard can refuse (old browser, no permission): copy must always catch and say so.
2. navigator does not exist on the server; canShare is decided in an effect (after the first paint) so the server and
   browser draw the same page first.
3. The timer must be cleared when the page closes or when a new copy starts, or it updates a page that is gone.

## 4. WHAT IT SOLVES
Real life: the owner taps Copy link on a product row; the row says "Copied!" for three seconds and the message
disappears; on a phone with a share sheet a "Share..." button can also appear.

## 5. SYSTEM DESIGN
Layer: hook (browser state). Flow: component -> useCopyLink -> navigator.clipboard / navigator.share.
In: a delay. Out: { message, canShare, copy(url), share(data) }. Must never: build the link (lib/shareLinks.js does that)
or call the API. Scale: one tiny state per button. Two taps close together: the newer cancels the older timer.

## 6. SYSTEM DESIGN PRINCIPLE
Separation of concerns: building links (pure lib) is apart from touching the browser (this hook). DRY: one clipboard
implementation for every button.

## 7. RULES
1. 'use client' at the top (it uses browser features). 2. Always catch. 3. Clean the timer in the effect cleanup.
4. Draw the message in a role="status" line so screen readers announce it.

## 8. WHY IT IS USED
ShopLinkBar and ProductRow (2b) and the dashboard ShopLinkCard (2b change) will call it.

## 9. PRACTICAL EXAMPLE
const { message, copy } = useCopyLink();  <button onClick={() => copy(url)}>Copy link</button>  <p role="status">{message}</p>

## 10. DECISIONS
- Returns the message instead of drawing a toast: each row shows it beside its own buttons.
- share() swallows the cancel error: closing the share sheet is a normal choice.
- 3 seconds default: long enough to read, short enough not to linger.

## 11. WHERE USED
Step 2b components. Behaviour checked by a harness (see guide) because the web project has no component test tool yet.

## 12. TRADEOFFS
+ One implementation. - Uses the Clipboard API, which needs a secure page (https or localhost): fine for the live site.

## 13. HOW TO USE
  const { message, canShare, copy, share } = useCopyLink();
  <button type="button" onClick={() => copy(url)}>Copy link</button>
  {canShare && <button type="button" onClick={() => share({ title, text, url })}>Share...</button>}
  <p role="status">{message}</p>

## 14. REUSE IN FUTURE PROJECTS
(a) A salon app: "Copy booking link". (b) A school app: "Copy fee payment link". Copy the file as it is, nothing in it
is Rahisisha-specific. Snippet: const { message, copy } = useCopyLink(2000); then copy(bookingUrl).
Checklist: copy the hook; no environment variables; test by clicking and pasting somewhere.

## 15. WHEN SOMETHING GOES WRONG
- "Could not copy" on a live page: the page is not on https, or the browser blocked the clipboard; the link is still
  shown for hand copying.
- The message never disappears: the timer was removed.
- Hydration warning: canShare was set during render instead of in the effect.

## 16. LINE BY LINE
```js
const [message, setMessage] = useState('');
const [canShare, setCanShare] = useState(false);
const timer = useRef(null);
```
`message` is the text under the button; `canShare` starts `false` so the server and the first browser paint agree; `timer` remembers the running timeout so a new copy can cancel the old one (a ref does not redraw the page).
```js
useEffect(() => {
  setCanShare(typeof navigator !== 'undefined' && typeof navigator.share === 'function');
  return () => clearTimeout(timer.current);
}, []);
```
Runs once after the first paint: turns the share button on if the phone supports it. The returned function runs when the component goes away: it stops the timer.
```js
const flash = useCallback((text) => {
  setMessage(text);
  clearTimeout(timer.current);
  timer.current = setTimeout(() => setMessage(''), resetMs);
}, [resetMs]);
```
Shows `text`, cancels any earlier timer, and starts a new one that clears it after `resetMs`.
```js
const copy = useCallback(async (url) => {
  try { await navigator.clipboard.writeText(url); flash('Copied!'); }
  catch { flash('Could not copy. Select the link and copy it by hand.'); }
}, [flash]);
```
Puts the link on the clipboard; if the browser refuses, says so in plain words.
```js
const share = useCallback(async (data) => { try { await navigator.share(data); } catch {} }, []);
```
Opens the phone's share sheet with `{ title, text, url }`. Closing it throws; we ignore that.
Returns `{ message, canShare, copy, share }`.

## 17. IF YOU ONLY READ THIS PART
`useCopyLink` is the one place that copies a link and says "Copied!" for a few seconds, with a safe failure message and an optional share sheet. Build the link elsewhere (shareLinks.js); this hook only touches the browser.

## ADDED (Week 30 Day 4, own failure words)

`useCopyLink(resetMs = 3000, failText = 'Could not copy. Select the link and copy it by hand.')` now takes an optional second argument. The default is exactly the old words, so existing callers do not change. The order number strip passes its own words ("Please copy the order number by hand.") so the shopper is not told to copy a link. See [OrderNumberStrip.md](../components/market/OrderNumberStrip.md).
