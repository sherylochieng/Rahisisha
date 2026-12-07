/**
 * FILE: apps/web/src/app/(authed)/setup/page.js   (Week 31 Day 2, Setup checklist: the "Set up my shop" page, where everything lives)
 *
 * RELATED FILES:
 *  - apps/web/docs/src/app/setup.page.md : the guide for this file.
 *  - apps/web/src/lib/setupView.js : setupCardView, SETUP_API_PATH.
 *  - apps/web/src/components/owner/SetupCard.js : the steps and the bar.
 *  - apps/web/src/components/owner/TrackedShopLinkCard.js : the share step lives here (id="share").
 *  - apps/web/src/lib/ownerShop.js : shop name and link from the session.
 *  - apps/web/src/app/(authed)/setup/loading.js, payment/page.js : the loading boxes and the payment step.
 *
 * WHY THIS FILE EXISTS: one page where the whole setup is visible, and where the share step is done (steps 1 to 3 open their own pages).
 * WHY IMPORTANT: the thin line on every page and the Overview card both lead here or to a step.
 * DANGER: reads private data, so it uses serverGet (loud on failure) and no 'use client'. When the setup is complete it shows a "You are ready" note,
 *      not an empty page.
 * WHAT IT SOLVES: the owner sees the four steps and can copy or share the shop link.
 * SYSTEM DESIGN: layer = page (server). Flow: browser -> [setup/page] -> serverGet('/setup') + ownerShop -> SetupCard + TrackedShopLinkCard.
 * SYSTEM DESIGN PRINCIPLE: protect the folder (the (authed) layout checks the session), server data, thin page.
 * RULES: 1) errors are loud. 2) the share card is hidden only when the link cannot be built. 3) the card disappears when the setup is complete.
 * HOW TO USE: open /setup while signed in.
 * REUSE IN FUTURE PROJECTS: any onboarding page: fetch progress on the server, draw the steps.
 * WHEN SOMETHING GOES WRONG: error page -> the API /v1/setup failed (migration 044 not run on the database, or the API is down).
 */

import PageHeader from '../../../components/shared/PageHeader';
import SectionCard from '../../../components/shared/SectionCard';
import SetupCard from '../../../components/owner/SetupCard';
import TrackedShopLinkCard from '../../../components/owner/TrackedShopLinkCard';
import { serverGet } from '../../../lib/serverApi';
import { ownerShop } from '../../../lib/ownerShop';
import { SETUP_API_PATH, setupStepsView } from '../../../lib/setupView';

export default async function SetupPage() {
  const setup = await serverGet(SETUP_API_PATH);
  const shop = await ownerShop();
  // setupStepsView (not setupCardView): the page keeps showing the steps when the shop is ready, so they can be changed.
  const card = setupStepsView(setup);

  return (
    <div className="space-y-6">
      <PageHeader title="Set up my shop" subtitle="Four small steps so customers can find you and pay you" />
      {card ? (
        <SetupCard card={card} />
      ) : (
        <SectionCard title="Set up my shop">
          <p className="text-sm text-gray-600">We could not read your setup. Try again in a moment.</p>
        </SectionCard>
      )}
      {/* The share step. The id lets /setup#share jump straight here. */}
      <div id="share" className="scroll-mt-4">
        {shop.url && <TrackedShopLinkCard url={shop.url} shopName={shop.name} />}
      </div>
    </div>
  );
}
