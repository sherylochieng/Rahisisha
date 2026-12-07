**FILE: apps/web/src/app/%28authed%29/setup/page.js (Week 31 Day 2, "Set up my shop" page: where everything lives)**

RELATED FILES
- [page.js](../../../src/app/%28authed%29/setup/page.js) : the code.
- [SetupCard.md](../components/owner/SetupCard.md), [TrackedShopLinkCard.md](../components/owner/TrackedShopLinkCard.md) : the pieces.
- [setupView.md](../lib/setupView.md), [ownerShop.md](../lib/ownerShop.md) : the data helpers.
- [setup.loading.md](setup.loading.md), [setup.payment.page.md](setup.payment.page.md) : neighbours.

## WHY THIS FILE EXISTS
The "Set up my shop" page. Every other page, Overview included, shows a thin line that opens it. It is the one page where the whole setup is visible and where the share step is done. Steps 1 to 3 open their own pages.

## WHY IMPORTANT / DANGER
The thin line and the Overview card lead here. It reads private data: `serverGet`, loud on failure, no `'use client'`. When complete it shows "You are ready", never a blank page.

## WHAT IT SOLVES
The owner sees the four steps and can copy or share the shop link (`/setup#share` jumps to it).

## SYSTEM DESIGN
Layer: page (server). `browser -> [setup/page] -> serverGet('/setup') + ownerShop -> SetupCard + TrackedShopLinkCard`. Principles: protect the folder, server data, thin page.

## RULES
Errors are loud. The share card hides only when the link cannot be built.

## HOW TO USE
Open `/setup` while signed in.

## REUSE IN FUTURE PROJECTS
Any onboarding page: fetch progress on the server, draw the steps.

## LINE BY LINE
Fetch setup, fetch shop, build the card view. Draw the header, the card (or the "ready" note) and the share card inside `<div id="share">`.

## WHEN SOMETHING GOES WRONG
Error page: `/v1/setup` failed (migration 044 not run on that database, or the API is down).

## IF YOU ONLY READ THIS PART
Steps on top, share card below.

## UPDATE (Week 31 Day 2)
The page keeps showing the four steps when the shop is ready (it uses `setupStepsView`), each with a Change link, instead of a single "You are ready" note. If the setup cannot be read it says so and offers a retry in a moment.
