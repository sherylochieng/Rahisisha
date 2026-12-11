/**
 * FILE: apps/web/src/lib/ownerShop.js   (Week 31 Day 2, Customers: the shop name and shop link for WhatsApp messages)
 *
 * RELATED FILES:
 *  - apps/web/docs/src/lib/ownerShop.md : the guide for this file.
 *  - apps/web/src/app/print/poster/page.js : (Week 31 Day 5) reads the seller's own shop name and link for the poster.
 *  - apps/web/src/lib/session.js : requireSession (who is signed in, and their shop).
 *  - apps/web/src/lib/shopUrl.js : buildShopUrl (turns the shop word into the public address).
 *  - apps/web/src/app/(authed)/customers/page.js, [id]/page.js : the two pages that call it.
 *  - apps/web/src/lib/customersView.js : puts the name and link into the message.
 *  - apps/web/tests/customersLayout.test.mjs : checks both pages use it.
 *
 * WHY THIS FILE EXISTS: two pages need the same two facts (the shop's name and its public link); one helper means one place that knows how to get them.
 * WHY IMPORTANT: the name and link go into messages that real customers read, so they must come from the signed-in session, never from the address bar.
 * DANGER: server only (it reads cookies and headers). If the shop word is invalid the link is '' and the message simply has no link. Never take the
 *      name or link from the page address: anyone could then write a message in your shop's name.
 * WHAT IT SOLVES: "Hi Mercy, this is Zawadi Fashions. ... See what is new: https://zawadi.rahisisha.com".
 * SYSTEM DESIGN: layer = lib (server helper). Flow: page -> [ownerShop] -> requireSession (/me) + request host -> { name, url } -> customersView. One extra
 *      small call per page; the layout already makes it, so it stays cheap.
 * SYSTEM DESIGN PRINCIPLE: DRY (one helper, two pages); trust the session, not the visitor; least surprise (an unknown link is '').
 * RULES: 1) name and slug come from the session. 2) the host only chooses http or https and the port (buildShopUrl). 3) failure to build gives ''.
 * HOW TO USE: const shop = await ownerShop();   // { name: 'Zawadi Fashions', url: 'https://zawadi.rahisisha.com' }
 * REUSE IN FUTURE PROJECTS: 1) Salon app: salon name and booking link for reminder messages. 2) Farm marketplace: farm name and stall link.
 *      Checklist: copy this file, session.js and shopUrl.js; set ROOT_DOMAIN.
 * WHEN SOMETHING GOES WRONG: no link in the message -> ROOT_DOMAIN or the shop word is missing. Wrong domain -> check ROOT_DOMAIN in Vercel.
 */

import { headers } from 'next/headers';
import { requireSession } from './session';
import { buildShopUrl } from './shopUrl';

export async function ownerShop() {
  // The signed-in shop (redirects to login when there is no session).
  const { tenant } = await requireSession();
  // The host only decides http/https and the port; the shop word comes from the session.
  const host = (await headers()).get('host');
  const url = buildShopUrl({ slug: tenant?.slug, host, rootDomain: process.env.ROOT_DOMAIN });
  // (Week 31 Day 5, shop poster) plan = the shop's plan (starter, growth or pro) as the sign-in check reports it. The poster page uses it to decide whether the
  // Rahisisha branding may be hidden. An empty string (plan missing) is treated as a plan that cannot hide it, so we always fail towards showing the branding.
  return { name: typeof tenant?.name === 'string' ? tenant.name.trim() : '', url: url ?? '', plan: typeof tenant?.plan === 'string' ? tenant.plan : '' };
}
