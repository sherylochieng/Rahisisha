// =============================================================================
// FILE: apps/web/src/components/owner/VisibilitySwitches.js   (Week 30 Day 5, Product form revamp)
// =============================================================================
//
// RELATED FILES
//   apps/web/docs/src/components/owner/VisibilitySwitches.md ... its guide
//   apps/web/src/components/owner/ProductForm.js .... owns status and listInMarketplace
//   apps/web/src/lib/productVisibility.js ........... the rules: switchShop, switchMarketplace, pillFor, marketplaceNeeds
//   apps/web/src/components/owner/FormCard.js ....... shows StatusPill in the card's top right
//   apps/web/src/hooks/useProductSwitch.js .......... the same marketplace switch on the Products list
//   apps/api/src/controllers/products.controller.js . saves status and listInMarketplace
//
// WHY THIS FILE EXISTS
//   Card 4 'Who can see it': two plain switches (Show on my shop link, Show on the marketplace), the one-line list of what the marketplace needs, and a 'What does this mean? Show details' link that opens the long explanation. It also exports StatusPill, the Active/Draft badge.
//
// WHY IMPORTANT
//   It replaces the Status drop-down and the disabled 'Coming soon' tick-box. The owner now controls both places in words she understands, and the same marketplace switch exists on the Products list.
//
// DANGER
//   1. Marketplace on forces shop link on; shop link off forces marketplace off (rules live in productVisibility.js). 2. Details are hidden with a state flag, but the one-line need list is always visible. 3. role=switch + aria-checked make it usable by screen readers.
//
// WHAT IT SOLVES
//   Amina switches the marketplace on; the shop link switch follows and the badge reads Active. If a photo is missing, an orange line says 'Still missing: a photo'.
//
// SYSTEM DESIGN
//   Layer: presentational component. Flow: ProductForm (state) -> lib decision -> this component -> the owner's screen;
//   taps go back up through the props. Must never call the API or keep form data of its own.
//   Scale: a few small elements; no cost at 10,000 shops (it runs in one browser).
//
// SYSTEM DESIGN PRINCIPLE
//   Thin component, decisions in lib files (functional core, imperative shell); single source of truth in ProductForm.
//
// RULES
//   1. Props: status, listInMarketplace, onChange({status, listInMarketplace}), needs (array from marketplaceNeeds), disabled. 2. Archived products show a short note and the shop link switch brings them back.
//
// WHY IT IS USED
//   Without it the look would be copied into ProductForm, which is already long.
//
// PRACTICAL EXAMPLE
//   Inside card 4: <VisibilitySwitches status={status} listInMarketplace={on} onChange={apply} needs={needs} />
//
// DECISIONS
//   Plain Tailwind classes from the brand set (brand-orange, brand-navy), real <button>s for keyboard use, no icon library
//   (small inline SVG) so nothing extra loads.
//
// WHERE USED
//   components/owner/ProductForm.js
//
// TRADEOFFS
//   + Reusable and easy to read. - Colours are Tailwind class names, not tokens.
//
// HOW TO USE
//   (a) Farm marketplace: 'Show on my farm page' and 'Show on the county market'. (b) Salon app: 'Bookable online'. Copy the file and productVisibility.js; rename the labels. First check: tap both switches.
//
// REUSE IN FUTURE PROJECTS
//   VisibilitySwitches.js0
//
// WHEN SOMETHING GOES WRONG
//   VisibilitySwitches.js1
// =============================================================================

// =============================================================================
// EXPLAINED PIECE BY PIECE
//   Switch       = ONE ROW: A TRACK AND A KNOB, A TITLE AND ONE SENTENCE.
//   StatusPill   = THE ACTIVE / DRAFT BADGE (green or grey).
//   details      = THE HIDDEN LONG EXPLANATION, OPENED BY THE LINK.
//   needs line   = ALWAYS-VISIBLE REMINDER OF WHAT THE MARKETPLACE WANTS.
// =============================================================================

import { useState } from 'react';
import { shopIsOn, pillFor, switchShop, switchMarketplace } from '../../lib/productVisibility';

// The Active / Draft badge from lib/productVisibility.js.
export function StatusPill({ status }) {
  const pill = pillFor(status);
  return (
    <span className={`rounded-full px-3 py-1 text-xs font-bold ${pill.tone === 'green' ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-700'}`}>
      {pill.text}
    </span>
  );
}

// One switch row. `on` colours the track orange; the knob slides with translate.
function Switch({ on, onClick, disabled, title, text }) {
  return (
    <div className="flex items-center gap-4 rounded-xl border border-gray-200 p-4">
      <button
        type="button"
        role="switch"
        aria-checked={on}
        aria-label={title}
        onClick={onClick}
        disabled={disabled}
        className={`relative h-8 w-14 shrink-0 rounded-full transition-colors disabled:opacity-60 ${on ? 'bg-brand-orange' : 'bg-gray-400'}`}
      >
        <span className={`absolute left-1 top-1 h-6 w-6 rounded-full bg-white transition-transform ${on ? 'translate-x-6' : ''}`} />
      </button>
      <div className="min-w-0">
        <p className="font-bold text-gray-900">{title}</p>
        <p className="text-sm text-gray-600">{text}</p>
      </div>
    </div>
  );
}

export default function VisibilitySwitches({ status, listInMarketplace, onChange, needs = [], disabled = false }) {
  const [details, setDetails] = useState(false);
  const current = { status, listInMarketplace };

  return (
    <div className="flex flex-col gap-3">
      {status === 'archived' && (
        <p className="rounded-lg bg-gray-100 px-3 py-2 text-sm text-gray-700">
          This product is archived (hidden but kept). Switch the shop link on to bring it back.
        </p>
      )}
      <Switch
        on={shopIsOn(status)}
        disabled={disabled}
        onClick={() => onChange(switchShop(current, !shopIsOn(status)))}
        title="Show on my shop link"
        text="Anyone you send your shop link to can see this product and order it."
      />
      <Switch
        on={listInMarketplace && shopIsOn(status)}
        disabled={disabled}
        onClick={() => onChange(switchMarketplace(current, !(listInMarketplace && shopIsOn(status))))}
        title="Show on the marketplace"
        text="Shoppers browsing Rahisisha Biashara can find it and your shop too."
      />
      <p className="text-sm text-gray-600">
        The marketplace needs a photo, a price, a category and some stock, and your shop switched on in Shop profile.
      </p>
      {listInMarketplace && needs.length > 0 && (
        <p className="rounded-lg border border-orange-200 bg-orange-50 px-3 py-2 text-sm font-semibold text-orange-900">
          Still missing: {needs.join(', ')}.
        </p>
      )}
      <button
        type="button"
        onClick={() => setDetails((d) => !d)}
        aria-expanded={details}
        className="self-start py-2 text-sm font-semibold text-orange-800 underline"
      >
        What does this mean? {details ? 'Hide details' : 'Show details'}
      </button>
      {details && (
        <div className="flex flex-col gap-1.5 rounded-xl bg-gray-100 p-4 text-sm leading-relaxed text-gray-700">
          <p><strong>Shop link only:</strong> only people you share your shop link with can see it.</p>
          <p><strong>Marketplace too:</strong> it also appears when anyone browses or searches Rahisisha Biashara, as long as your shop is switched on for it in Shop profile.</p>
          <p><strong>Both off:</strong> it is a draft. Only you can see it and nobody can buy it. Nothing is deleted.</p>
          <p>Switching the marketplace on also switches your shop link on. You can change these any time from the Products list.</p>
        </div>
      )}
    </div>
  );
}
