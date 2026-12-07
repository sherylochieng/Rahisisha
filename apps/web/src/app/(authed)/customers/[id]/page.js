/**
 * FILE: apps/web/src/app/(authed)/customers/[id]/page.js   (Week 31 Day 2, customer page)
 *
 * RELATED FILES:
 *  - apps/web/docs/src/app/customers.id.page.md : the guide for this file.
 *  - apps/web/src/app/(authed)/customers/[id]/loading.js : the grey boxes while it waits.
 *  - apps/web/src/app/(authed)/customers/page.js : the list this page comes from (the Back link).
 *  - apps/web/src/lib/customersView.js : customerApiPath, customerPage (stats, orders, WhatsApp link and suggested message).
 *  - apps/web/src/lib/ownerShop.js : the shop name and link for the message (Week 31 Day 2).
 *  - apps/web/src/components/owner/CustomerMessageBuilder.js : the editable message and the WhatsApp button (Week 31 Day 2).
 *  - apps/web/src/lib/serverApi.js : serverGetOptional (a missing customer is null, so we show Not found, not a crash).
 *  - apps/web/src/app/(authed)/orders/[id]/page.js : where each order line leads.
 *  - apps/web/src/components/shared/ : PageHeader, StatTile, SectionCard, TagPill.
 *  - apps/api/src/controllers/customers.controller.js : GET /v1/customers/:id.
 *  - apps/web/tests/customersLayout.test.mjs : layout rules.
 *
 * WHY THIS FILE EXISTS: one customer: what they bought, how much, when, and a button to message them on WhatsApp right after you saw the insight.
 * WHY IMPORTANT: this is the moment the insight turns into a sale: "gone quiet" -> one tap -> a ready message.
 * DANGER: a bad or other-shop id must give Not found (serverGetOptional + notFound), never an error page. The message must never carry money.
 *      The WhatsApp link opens the owner's own WhatsApp; nothing is sent by Rahisisha.
 * WHAT IT SOLVES: Mercy Atieno, last order 74 days ago -> "Message on WhatsApp" opens a chat with "Hi Mercy, it has been a while...".
 * SYSTEM DESIGN: layer = page (server). Flow: row tap -> [this page] -> serverGetOptional /v1/customers/:id -> customerPage -> tiles, button, order list.
 * SYSTEM DESIGN PRINCIPLE: server-first rendering; thin page over pure rules; defence in depth (the API 404s other shops' ids).
 * RULES: 1) no phone that WhatsApp can open -> no button, and a note says why. 2) orders listed are the latest 20 paid-or-later ones.
 *      3) each order opens the normal order page.
 * HOW TO USE: tap a row on Customers.
 * REUSE IN FUTURE PROJECTS: any person page with a one-tap contact button and a history list.
 * WHEN SOMETHING GOES WRONG: Not found for a real customer -> they belong to another shop or the id was edited. No button -> the phone is not 254XXXXXXXXX.
 */

import Link from 'next/link';
import { notFound } from 'next/navigation';
import { serverGetOptional } from '../../../../lib/serverApi';
import PageHeader from '../../../../components/shared/PageHeader';
import StatTile from '../../../../components/shared/StatTile';
import SectionCard from '../../../../components/shared/SectionCard';
import TagPill from '../../../../components/shared/TagPill';
import { ownerShop } from '../../../../lib/ownerShop';
import CustomerMessageBuilder from '../../../../components/owner/CustomerMessageBuilder';
import { customerApiPath, customerPage } from '../../../../lib/customersView';

export default async function CustomerDetailPage({ params }) {
  const { id } = await params;

  // A missing or other-shop customer is null -> the normal Not found page.
  // (Week 31 Day 2) the shop's name and link, for the message.
  const shop = await ownerShop();
  const view = customerPage(await serverGetOptional(customerApiPath(id)), shop);
  if (!view) notFound();

  return (
    <div className="space-y-6">
      <Link href="/customers" className="text-sm font-medium text-brand-orange hover:underline">← All customers</Link>

      {/* NAME, tags, phone, and the WhatsApp button. */}
      {/* (Week 31 Day 2) the WhatsApp button now lives in the Message card below, with the editable text. */}
      <PageHeader title={view.name} subtitle={[view.phoneText, view.sinceText].filter(Boolean).join(' · ')} />
      {view.tags.length > 0 && (
        <div className="-mt-3 flex flex-wrap gap-1.5">{view.tags.map((tag) => <TagPill key={tag.text} tag={tag} />)}</div>
      )}

      {/* FOUR NUMBERS (read-outs, no links). */}
      <section aria-label="Customer summary" className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {view.tiles.map((x) => (
          <StatTile key={x.key} label={x.label} value={x.value} hint={x.hint} active={false} href={null} />
        ))}
      </section>

      {/* THE MESSAGE: tick what to include, edit the words, then open WhatsApp (your own WhatsApp; Rahisisha sends nothing). */}
      <SectionCard title="Message on WhatsApp">
        {view.builder ? (
          <CustomerMessageBuilder builder={view.builder} />
        ) : (
          <p className="text-sm text-gray-600">This customer has no phone number WhatsApp can open, so there is no message button.</p>
        )}
      </SectionCard>

      {/* THEIR ORDERS, newest first. Each opens the normal order page. */}
      <SectionCard title="Orders">
        {view.orders.length === 0 ? (
          <p className="text-sm text-gray-600">No paid orders yet.</p>
        ) : (
          <ul className="divide-y divide-gray-100">
            {view.orders.map((o) => (
              <li key={o.key}>
                <Link href={o.href} className="flex items-center justify-between gap-3 rounded-lg px-2 py-3 transition hover:bg-gray-50">
                  <span className="min-w-0">
                    <span className="block truncate text-sm font-semibold text-brand-navy">Order {o.ref} · {o.whenText}</span>
                    <span className="mt-0.5 block truncate text-xs text-gray-500">{o.itemsText}</span>
                  </span>
                  <span className="flex shrink-0 items-center gap-2">
                    <span className="text-sm font-semibold text-brand-navy">{o.amountText}</span>
                    <span className={`inline-block whitespace-nowrap rounded-full px-2 py-0.5 text-[10px] font-bold ${o.tag.classes}`}>{o.tag.label}</span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </SectionCard>
    </div>
  );
}
