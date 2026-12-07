**FILE: apps/web/src/components/owner/TrackedShopLinkCard.js (Week 31 Day 2, share link card that remembers a share)**

RELATED FILES
- [TrackedShopLinkCard.js](../../../../src/components/owner/TrackedShopLinkCard.js) : the code.
- [ShopLinkCard.md](ShopLinkCard.md) : the card it wraps.
- [useMarkShared.md](../../hooks/useMarkShared.md) : tells the API.
- [dashboard.page.md](../../app/dashboard.page.md), [setup.page.md](../../app/setup.page.md) : where it is used.

## WHY THIS FILE EXISTS
A server page cannot pass a function to a client card, so this tiny client wrapper joins the card to the hook.

## WHY IMPORTANT / DANGER
It ticks step 4. Keep it a wrapper: no words or layout here.

## WHAT IT SOLVES
Copy link, Share on WhatsApp and Share... all count as "shared".

## SYSTEM DESIGN
Layer: component (client wrapper). `page -> [TrackedShopLinkCard] -> ShopLinkCard -> onShared -> useMarkShared -> API`. Principles: composition over copying.

## RULES
Same props as `ShopLinkCard`. `onShared` fires on copy or share; the hook sends once per visit.

## HOW TO USE
`<TrackedShopLinkCard url={shopUrl} shopName={tenant.name} showOpen={false} />`

## REUSE IN FUTURE PROJECTS
Any card that should report "the user did X once": wrap it and pass a callback.

## LINE BY LINE
`const markShared = useMarkShared(); return <ShopLinkCard {...props} onShared={markShared} />`.

## WHEN SOMETHING GOES WRONG
Step 4 never ticks: see useMarkShared.md.

## IF YOU ONLY READ THIS PART
Same card, plus one callback.
