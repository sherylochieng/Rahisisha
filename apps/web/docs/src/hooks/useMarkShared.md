**FILE: apps/web/src/hooks/useMarkShared.js (Week 31 Day 2, Setup checklist: remember a share)**

RELATED FILES
- [useMarkShared.js](../../../src/hooks/useMarkShared.js) : the code.
- [TrackedShopLinkCard.md](../components/owner/TrackedShopLinkCard.md) : the only caller.
- [setupView.md](../lib/setupView.md) : the API path.
- API: [setup.controller.md](../../../../api/docs/src/controllers/setup.controller.md) : `postShared`.

## WHY THIS FILE EXISTS
The share step ticks when the owner copies or shares the shop link once. The tap happens in the browser, so the browser tells the API.

## WHY IMPORTANT / DANGER
Without it, step 4 never ticks and the card never goes away. It must never block the share itself: a failed message is ignored and retried on the next tap.

## WHAT IT SOLVES
Owner taps Copy link, the API remembers the first share, the page refreshes and the tick shows.

## SYSTEM DESIGN
Layer: hook. `tap -> [useMarkShared] -> POST /v1/setup/shared -> router.refresh()`. Principles: idempotency (sends once per visit; the API also keeps the first time), fail soft, one job.

## RULES
Sends at most once per page visit; never throws; refreshes server data after success; on failure it allows a retry.

## HOW TO USE
```js
const markShared = useMarkShared();
<button onClick={() => { copy(url); markShared(); }}>Copy</button>
```

## REUSE IN FUTURE PROJECTS
Salon app: "booking link shared". Farm marketplace: "stall link shared". Copy the hook, change the path.

## LINE BY LINE
`useRouter` gives `refresh`. `sent = useRef(false)` remembers we already sent. In the callback: return if sent; set sent; `await request(path, { method: 'POST' })`; refresh; in `catch`, set sent back to false.

## WHEN SOMETHING GOES WRONG
Step 4 never ticks: open the Network tab for `POST /setup/shared`. 401 = signed out. 500 = migration 044 missing on that database.

## IF YOU ONLY READ THIS PART
One quiet message to the API on the first share.
