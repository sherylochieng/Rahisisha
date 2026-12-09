# page.js

**FILE: apps/web/src/app/(authed)/setup/buying/page.js** 

This guide is generated from the file's own header and the comment above every piece of code, so the two always agree. If you change the code, change its comments and re-read this guide.

## RELATED FILES

- [src/app/(authed)/setup/buying/page.js](../../../src/app/%28authed%29/setup/buying/page.js) : the code itself.
- [apps/web/docs/src/app/setup.buying.page.md](setup.buying.page.md) : the guide for this file.
- [apps/web/src/components/owner/BuyingForm.js](../../../src/components/owner/BuyingForm.js) : the form and live preview.
- [apps/web/src/lib/buyingView.js](../../../src/lib/buyingView.js) : BUYING_API_PATH.
- [apps/web/src/lib/ownerShop.js](../../../src/lib/ownerShop.js) : the shop name for the preview.
- [apps/web/src/app/(authed)/setup/buying/loading.js](../../../src/app/%28authed%29/setup/buying/loading.js) : the loading boxes.
- [apps/api/src/controllers/buying.controller.js](../../../../api/src/controllers/buying.controller.js) : GET /v1/buying.

## WHY THIS FILE EXISTS

loads what the shop saved (so the form starts filled in) and the shop name.

## WHY IMPORTANT

it is where owners choose Order now / WhatsApp / Call; the sidebar link "How customers buy" opens it.

## DANGER

shop name comes from the session (ownerShop), never the address. Errors are loud (serverGet).

## WHAT IT SOLVES

Zawadi opens the page, sees last time's choices and changes them.

## SYSTEM DESIGN PRINCIPLE

server loads, client edits; thin page.

## SYSTEM DESIGN

layer = page (server). Flow: browser -> [page] -> serverGet('/buying') -> BuyingForm (client).

## RULES

1) no 'use client'. 2) the API answer already has hasWhatsapp / hasCallNumber for the form's quick checks.

## HOW TO USE

open /setup/buying while signed in.

## REUSE IN FUTURE PROJECTS

any settings sub-page: load on the server, hand to a client form.

## WHEN SOMETHING GOES WRONG

error page -> GET /v1/buying failed (migration 045 not run on this database?).

## LINE BY LINE

Each block below is the real code. The plain-words explanation is the comment that sits above it in the file.

```js
import Link from 'next/link';
import PageHeader from '../../../../components/shared/PageHeader';
import BuyingForm from '../../../../components/owner/BuyingForm';
import { serverGet } from '../../../../lib/serverApi';
import { ownerShop } from '../../../../lib/ownerShop';
import { BUYING_API_PATH } from '../../../../lib/buyingView';
```

Plain words: this block is explained by the comments written inside it (see the code above).

```js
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
```

Plain words: this block is explained by the comments written inside it (see the code above).

## WHEN SOMETHING GOES WRONG / WHEN A TEST FAILS

error page -> GET /v1/buying failed (migration 045 not run on this database?).

## If you only read this part

- **Why This File Exists:** loads what the shop saved (so the form starts filled in) and the shop name.
- **What It Solves:** Zawadi opens the page, sees last time's choices and changes them.
- **How To Use:** open /setup/buying while signed in.

## Week 31 Day 4 update (added, nothing above was removed)

**What changed:** the page now draws `<SetupTrackerLoader current="payment" />` as its first element and reads the setup answer with `serverGetOptional(SETUP_API_PATH).catch(() => null)`. From it, `nextStepView(setup, { saved: 'payment' })` builds the `nextStep` passed to `BuyingForm`.

**Why the one `catch`:** the buying read (`serverGet(BUYING_API_PATH)`) is still NOT caught: a failed read must show the error page, never a calm form with wrong switches. Only the extra, decorative setup read may fail softly. The test `buyingLayout.test.mjs` test 1 was widened to say exactly that (one catch, on the setup read only).

**When something goes wrong:** no strip on top -> setup is complete or the setup read failed (by design). After saving, no next button -> the setup read failed or no other step is open.
