'use client';

/**
 * FILE: apps/web/src/components/owner/CustomerMessageBuilder.js   (Week 31 Day 2, customer page: the editable WhatsApp message)
 *
 * RELATED FILES:
 *  - apps/web/docs/src/components/owner/CustomerMessageBuilder.md : the guide for this file.
 *  - apps/web/src/lib/customersView.js : customerMessage (writes the text) and the builder data from customerPage.
 *  - apps/web/src/lib/shopContacts.js : whatsappHref (turns phone + text into the wa.me link).
 *  - apps/web/src/app/(authed)/customers/[id]/page.js : draws it.
 *  - apps/web/tests/customersLayout.test.mjs : checks the link is safe and external.
 *
 * WHY THIS FILE EXISTS: you should see and change the message before WhatsApp opens: tick or untick the last order and the shop link, and edit the words.
 * WHY IMPORTANT: this text goes to a real customer in your shop's name.
 * DANGER: ticking a box rewrites the text from scratch (your edits are replaced); edit after you choose the boxes. The text never contains money. No hook is
 *      needed: one component holds this state (a hook is only worth it when two components share it).
 * WHAT IT SOLVES: Mercy (gone quiet): "Hi Mercy, this is Zawadi Fashions. It has been a while since your order #3F9A1C on 28 Sept 2026..." then one tap on Message on WhatsApp.
 * SYSTEM DESIGN: layer = component (client, local state). Flow: page -> [builder] -> customerMessage(...) -> whatsappHref -> <a href> (new tab). Nothing is sent by Rahisisha.
 * SYSTEM DESIGN PRINCIPLE: thin shell over a pure lib (the words are in customersView.js); least privilege (no money); the owner stays in control.
 * RULES: 1) two boxes: last order, shop link (each only shown when there is something to add). 2) the text box is editable. 3) the button is a plain external link.
 * HOW TO USE: <CustomerMessageBuilder builder={view.builder} />  (builder is null when there is no usable phone, and the page does not draw this).
 * REUSE IN FUTURE PROJECTS: any "write a message, then send on WhatsApp" step: swap the lib function and the boxes.
 * WHEN SOMETHING GOES WRONG: the button opens WhatsApp with an empty chat -> the text was empty; the link must be built with encodeURIComponent (whatsappHref does it).
 */

import { useState } from 'react';
import { customerMessage } from '../../lib/customersView';
import { whatsappHref } from '../../lib/shopContacts';

export default function CustomerMessageBuilder({ builder }) {
  const { phone, name, stats, lastOrder, shopName, shopUrl } = builder;
  const canOrder = Boolean(lastOrder);
  const canLink = Boolean(shopUrl);

  // The two boxes, ticked when there is something to add.
  const [includeOrder, setIncludeOrder] = useState(canOrder);
  const [includeLink, setIncludeLink] = useState(canLink);

  // The message for the current boxes. Real life: tick off "last order" -> the order sentence disappears.
  const write = (order, link) => customerMessage({ name }, stats, { shopName, shopUrl, lastOrder, includeOrder: order, includeLink: link });
  const [text, setText] = useState(() => write(canOrder, canLink));

  // A box changes: remember it and write the message again.
  function toggleOrder(checked) {
    setIncludeOrder(checked);
    setText(write(checked, includeLink));
  }
  function toggleLink(checked) {
    setIncludeLink(checked);
    setText(write(includeOrder, checked));
  }

  return (
    <div className="space-y-3">
      {(canOrder || canLink) && (
        <div className="space-y-1.5 text-sm text-brand-navy">
          {canOrder && (
            <label className="flex items-center gap-2">
              <input type="checkbox" checked={includeOrder} onChange={(e) => toggleOrder(e.target.checked)} />
              Mention their last order (number, date, items)
            </label>
          )}
          {canLink && (
            <label className="flex items-center gap-2">
              <input type="checkbox" checked={includeLink} onChange={(e) => toggleLink(e.target.checked)} />
              Add a link to your shop
            </label>
          )}
        </div>
      )}
      <label className="block text-xs font-medium text-gray-600" htmlFor="customer-message">Message (you can edit it)</label>
      <textarea
        id="customer-message"
        value={text}
        onChange={(e) => setText(e.target.value)}
        rows={6}
        maxLength={1000}
        className="w-full rounded-xl border border-gray-300 p-3 text-sm text-brand-navy"
      />
      <p className="text-xs text-gray-500">It opens in your own WhatsApp, where you can change it again before sending. It never includes prices or totals.</p>
      <a
        href={whatsappHref(phone, text)}
        target="_blank"
        rel="noopener noreferrer"
        className="inline-block rounded-full bg-brand-orange px-4 py-2 text-sm font-semibold text-white hover:opacity-90"
      >
        Message on WhatsApp
      </a>
    </div>
  );
}
