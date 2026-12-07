/**
 * FILE: apps/web/src/app/(authed)/setup/payment/page.js   (Week 31 Day 2, Setup checklist: step 3, "Choose how customers pay you")
 *
 * RELATED FILES:
 *  - apps/web/docs/src/app/setup.payment.page.md : the guide for this file.
 *  - apps/web/src/components/owner/PaymentChoiceForm.js : the form and live preview.
 *  - apps/web/src/lib/setupView.js : SETUP_API_PATH.
 *  - apps/web/src/lib/ownerShop.js : the shop name for the preview.
 *  - apps/web/src/app/(authed)/setup/page.js, payment/loading.js : the page we came from and the loading boxes.
 *
 * WHY THIS FILE EXISTS: loads what the shop saved before (so the form starts filled in) and the shop's name (for the preview).
 * WHY IMPORTANT: it is step 3 of the setup and decides where customers send money.
 * DANGER: the shop name comes from the session (ownerShop), never from the address. Errors are loud (serverGet).
 * WHAT IT SOLVES: Zawadi Fashions opens the page, sees what it chose last time, and can change it.
 * SYSTEM DESIGN: layer = page (server). Flow: browser -> [payment/page] -> serverGet('/setup') -> PaymentChoiceForm (client).
 * SYSTEM DESIGN PRINCIPLE: server loads, client edits; thin page.
 * RULES: 1) no 'use client'. 2) setup.payment may be null (nothing chosen yet): the form then starts on WhatsApp.
 * HOW TO USE: open /setup/payment while signed in.
 * REUSE IN FUTURE PROJECTS: any settings sub-page: load on the server, hand to a client form.
 * WHEN SOMETHING GOES WRONG: error page -> API /v1/setup failed (migration 044 not run?).
 */

import Link from 'next/link';
import PageHeader from '../../../../components/shared/PageHeader';
import PaymentChoiceForm from '../../../../components/owner/PaymentChoiceForm';
import { serverGet } from '../../../../lib/serverApi';
import { ownerShop } from '../../../../lib/ownerShop';
import { SETUP_API_PATH } from '../../../../lib/setupView';

export default async function SetupPaymentPage() {
  const setup = await serverGet(SETUP_API_PATH);
  const shop = await ownerShop();
  return (
    <div className="space-y-6">
      <PageHeader title="Choose how customers pay you" subtitle="You can change this any time">
        <Link href="/setup" className="rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm font-semibold text-brand-navy hover:bg-gray-50">
          Back to setup
        </Link>
      </PageHeader>
      <PaymentChoiceForm initialPayment={setup.payment ?? null} shopName={shop.name} />
    </div>
  );
}
