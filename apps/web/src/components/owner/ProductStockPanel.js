/**
 * FILE: apps/web/src/components/owner/ProductStockPanel.js   (Week 30 Day 7, Products page on the shared UI kit)
 *
 * RELATED FILES
 *  - apps/web/docs/src/components/owner/ProductStockPanel.md : this file explained in full (read it first).
 *  - apps/web/src/hooks/useProductVariants.js : loads the sizes
 *  - apps/web/src/lib/productStockPanel.js : isCounted picks which panel
 *  - apps/web/src/components/owner/UpdateStockPanel.js : the Add / Reduce / Count tabs, reused as is
 *  - apps/web/src/components/owner/CountStockPanel.js : the first-count form, reused as is
 *  - apps/web/src/hooks/useUpdateStock.js : state for the tabs
 *  - apps/web/src/hooks/useCountStock.js : state for the first count
 *  - apps/web/src/components/shared/OpenPanel.js : the blue frame for loading and error messages
 *  - apps/web/src/components/owner/ProductRow.js : opens this panel under the card
 *
 * WHY THIS FILE EXISTS: On the Stock page the Update stock panel already exists. The Products page needs the same panel under a product card. This component loads the sizes, then shows the right panel (tabs for a counted product, first count for a new one).
 *
 * WHY IMPORTANT: One panel, two pages: stock changes made from Products get the same safety (reasons, history lines, no negative stock) as from Stock.
 *
 * DANGER: If this showed the wrong panel, an owner could try to count a product twice (the API refuses, 409) or be unable to add stock to a counted one. If it did not close after saving, the old numbers would stay on screen.
 *
 * WHAT IT SOLVES: Real life: you tap Count stock on Sandals; the blue panel asks how many are on the shelf. Tap Update stock on Maxi Dress and you get Add, Reduce, Count.
 *
 * SYSTEM DESIGN: Layer = component (thin shell). Flow: Owner phone -> ProductRow -> [ProductStockPanel] -> useProductVariants + useUpdateStock/useCountStock -> API stock routes -> Postgres. In: product, onSaved, onClose. Out: JSX. It must never change stock itself; the hooks do.
 *
 * SYSTEM DESIGN PRINCIPLE: Reuse over rebuild (DRY): the panels and hooks are unchanged. Composition: the same panel gets a different close action from its parent.
 *
 * RULES: While loading show one line; on failure show the message and say to close and reopen; once ready show the tabs panel if the product has size rows, else the first-count panel. After a successful save: refresh the list and close the panel. The X and Cancel buttons close the panel.
 *
 * WHY IT IS USED: ProductRow opens it when the owner taps Update stock, Count stock or the red Restock strip button.
 *
 * PRACTICAL EXAMPLE: <ProductStockPanel product={product} onSaved={refresh} onClose={() => setPanel(null)} />
 *
 * DECISIONS: Why not edit the panels: they work and are tested on Stock. Why override toggle with onClose: the panels close through a toggle that belongs to the Stock row; here the parent decides.
 *
 * WHERE USED: ProductRow.js.
 *
 * TRADEOFFS: Gain: no duplicate stock UI. Cost: both hooks run even though only one panel shows (React rules), a few cheap state variables.
 *
 * HOW TO USE: Render it only while the panel is open: {panel === "stock" && <ProductStockPanel product={product} onSaved={refresh} onClose={close} />}.
 *
 * REUSE IN FUTURE PROJECTS: 1) A salon app: reuse one "adjust product stock" panel on both the shelf page and the services page. 2) A farm marketplace: the same panel for crates. Copy checklist: this component, the two panels, the two hooks, api.js calls. First test: node --test tests/productStockPanel.test.mjs.
 *
 * WHEN SOMETHING GOES WRONG: Symptom: nothing happens after Save. Cause: the API refused (for example "You only have 3, so you cannot reduce by 5"). Where: the red message inside the panel. Fix: change the number. Symptom: loading never ends: the variants request failed or is stuck; reopen.
 *
 * EXPLAINED PIECE BY PIECE: ProductStockPanel handles loading and failed. LoadedPanel runs the hooks and picks the right panel. closeable() swaps the panels toggle for the parents close.
 */

'use client';

import { useProductVariants } from '../../hooks/useProductVariants';
import { useUpdateStock } from '../../hooks/useUpdateStock';
import { useCountStock } from '../../hooks/useCountStock';
import { isCounted } from '../../lib/productStockPanel';
import OpenPanel from '../shared/OpenPanel';
import UpdateStockPanel from './UpdateStockPanel';
import CountStockPanel from './CountStockPanel';

// ProductStockPanel: the stock panel under a product card on the Products page.
// Real life: tap Update stock on Maxi Dress -> this loads S, M, L -> the Add / Reduce / Count tabs appear.
export default function ProductStockPanel({ product, onSaved, onClose }) {
  const { phase, variants, message } = useProductVariants(product.id);

  // Still asking the API: say so inside the same blue frame so the card does not jump.
  if (phase === 'loading') {
    return (
      <OpenPanel title={`Stock: ${product.name}`} onClose={onClose}>
        <p className="text-sm text-gray-600">Loading the current numbers...</p>
      </OpenPanel>
    );
  }

  // The request failed: a plain message, and the owner can close and open it again.
  if (phase === 'failed') {
    return (
      <OpenPanel title={`Stock: ${product.name}`} onClose={onClose}>
        <p role="alert" className="text-sm text-red-600">
          {message} Close this and open it again to try once more.
        </p>
      </OpenPanel>
    );
  }

  return <LoadedPanel product={product} variants={variants} onSaved={onSaved} onClose={onClose} />;
}

// LoadedPanel: runs once the sizes are known (hooks need them at the start, so this is its own component).
function LoadedPanel({ product, variants, onSaved, onClose }) {
  const counted = isCounted(variants);

  // After a saved change: refresh the list so the numbers and tags update, then close the panel.
  const done = () => {
    onSaved();
    onClose();
  };

  // Both hooks always run (React needs the same hooks every time); only one panel is drawn.
  const update = useUpdateStock({ variants, onSaved: done });
  const count = useCountStock({ productId: product.id, onCounted: done });

  // closeable(): the panels close through hook.toggle (made for the Stock row). Here the parent owns closing,
  // so the same object is passed with toggle replaced by onClose.
  const closeable = (hook) => ({ ...hook, toggle: onClose });

  return counted ? (
    <UpdateStockPanel update={closeable(update)} productName={product.name} />
  ) : (
    <CountStockPanel count={closeable(count)} productName={product.name} />
  );
}
