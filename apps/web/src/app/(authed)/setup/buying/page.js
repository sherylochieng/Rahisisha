/**
 * FILE: apps/web/src/app/(authed)/setup/buying/page.js   (Week 31 Day 3, How customers buy: the settings page)
 *
 * RELATED FILES:
 *  - apps/web/docs/src/app/setup.buying.page.md : the guide for this file.
 *  - apps/web/src/components/owner/BuyingForm.js : the form and live preview.
 *  - apps/web/src/lib/buyingView.js : BUYING_API_PATH.
 *  - apps/web/src/lib/ownerShop.js : the shop name for the preview.
 *  - apps/web/src/app/(authed)/setup/buying/loading.js : the loading boxes.
 *  - apps/api/src/controllers/buying.controller.js : GET /v1/buying.
 *
 * WHY THIS FILE EXISTS: loads what the shop saved (so the form starts filled in) and the shop name.
 * WHY IMPORTANT: it is where owners choose Order now / WhatsApp / Call; the sidebar link "How customers buy" opens it.
 * DANGER: shop name comes from the session (ownerShop), never the address. Errors are loud (serverGet).
 * WHAT IT SOLVES: Zawadi opens the page, sees last time's choices and changes them.
 * SYSTEM DESIGN: layer = page (server). Flow: browser -> [page] -> serverGet('/buying') -> BuyingForm (client).
 * SYSTEM DESIGN PRINCIPLE: server loads, client edits; thin page.
 * RULES: 1) no 'use client'. 2) the API answer already has hasWhatsapp / hasCallNumber for the form's quick checks.
 * HOW TO USE: open /setup/buying while signed in.
 * REUSE IN FUTURE PROJECTS: any settings sub-page: load on the server, hand to a client form.
 * WHEN SOMETHING GOES WRONG: error page -> GET /v1/buying failed (migration 045 not run on this database?).
 */

import Link from 'next/link';
import PageHeader from '../../../../components/shared/PageHeader';
import BuyingForm from '../../../../components/owner/BuyingForm';
import { serverGet } from '../../../../lib/serverApi';
import { ownerShop } from '../../../../lib/ownerShop';
import { BUYING_API_PATH } from '../../../../lib/buyingView';

export default async function BuyingPage() {
  const buying = await serverGet(BUYING_API_PATH);
  const shop = await ownerShop();
  return (
    <div className="space-y-6">
      <PageHeader title="How customers buy" subtitle="Choose the buttons shoppers see. You can change this any time">
        <Link href="/setup" className="rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm font-semibold text-brand-navy hover:bg-gray-50">
          Back to setup
        </Link>
      </PageHeader>
      <BuyingForm buying={buying} shopName={shop.name} />
    </div>
  );
}
