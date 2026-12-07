'use client';

/**
 * FILE: apps/web/src/components/owner/TrackedShopLinkCard.js   (Week 31 Day 2, Setup checklist: the shop link card that remembers a share)
 *
 * RELATED FILES:
 *  - apps/web/docs/src/components/owner/TrackedShopLinkCard.md : the guide for this file.
 *  - apps/web/src/components/owner/ShopLinkCard.js : the card it wraps (now accepts an optional onShared).
 *  - apps/web/src/hooks/useMarkShared.js : tells the API.
 *  - apps/web/src/app/(authed)/dashboard/page.js, setup/page.js : where it is used.
 *
 * WHY THIS FILE EXISTS: a server page cannot pass a function to a client card, so this tiny client wrapper joins the card to the hook.
 * WHY IMPORTANT: it is what ticks step 4 of the checklist.
 * DANGER: none for the share itself (a failed message is ignored). Keep it a wrapper: no layout or words here.
 * WHAT IT SOLVES: Copy link / Share on WhatsApp / Share... all count as "shared".
 * SYSTEM DESIGN: layer = component (client wrapper). Flow: page -> [TrackedShopLinkCard] -> ShopLinkCard -> onShared -> useMarkShared -> API.
 * SYSTEM DESIGN PRINCIPLE: composition over copying (ShopLinkCard stays the one card), separation of concerns.
 * RULES: 1) same props as ShopLinkCard. 2) onShared fires on the first copy or share only (the hook sends once).
 * HOW TO USE: <TrackedShopLinkCard url={shopUrl} shopName={tenant.name} showOpen={false} />
 * REUSE IN FUTURE PROJECTS: any card that should report "the user did X once": wrap it and pass a callback.
 * WHEN SOMETHING GOES WRONG: step 4 never ticks -> see useMarkShared.md.
 */

import ShopLinkCard from './ShopLinkCard';
import { useMarkShared } from '../../hooks/useMarkShared';

export default function TrackedShopLinkCard(props) {
  const markShared = useMarkShared();
  return <ShopLinkCard {...props} onShared={markShared} />;
}
