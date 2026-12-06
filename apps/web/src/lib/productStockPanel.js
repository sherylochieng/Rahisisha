/**
 * FILE: apps/web/src/lib/productStockPanel.js   (Week 30 Day 7, Products page on the shared UI kit)
 *
 * RELATED FILES
 *  - apps/web/docs/src/lib/productStockPanel.md : this file explained in full (read it first).
 *  - apps/web/src/hooks/useProductVariants.js : loads the sizes and passes them through panelVariants
 *  - apps/web/src/components/owner/ProductStockPanel.js : decides Update stock or Count stock with isCounted
 *  - apps/web/src/lib/stockView.js : variantChoices reads the {id,label,stock} shape made here
 *  - apps/web/tests/productStockPanel.test.mjs : tests these two rules
 *
 * WHY THIS FILE EXISTS: The Products page has the product, but the Update stock panel (built for the Stock page) wants a list of sizes shaped {id, label, stock}. The Products API returns sizes in a different shape (option1_value, option2_value). This file converts one into the other, and decides whether the product has been counted yet.
 *
 * WHY IMPORTANT: It lets Products reuse the exact same Add / Reduce / Count panel as the Stock page, so stock is changed the same safe way (with a reason and a history line) everywhere.
 *
 * DANGER: If the label is built wrongly the owner sees "Stock (3)" instead of "M (3)" and may add stock to the wrong size. If isCounted is wrong, a counted product could be offered the first-count panel, which the API refuses (409 already_counted).
 *
 * WHAT IT SOLVES: Real life: Maxi Dress has sizes S, M, L. The Products row opens the panel; this file turns the API sizes into the three choices S, M, L.
 *
 * SYSTEM DESIGN: Layer = lib (pure functions, functional core). Flow: Owner phone -> ProductRow -> ProductStockPanel -> useProductVariants -> api.getVariants -> [panelVariants] -> useUpdateStock. In: the GET /products/:id/variants data. Out: [{id,label,stock}]. It must never call the API or touch the DOM. Same cost for 1 or 10,000 shops: one product at a time.
 *
 * SYSTEM DESIGN PRINCIPLE: Functional core, imperative shell: the rule is a pure function with plain node tests; the hook is the thin shell. Single source of truth for how a size is named (same " / " join the API uses for history).
 *
 * RULES: Label = option1 and option2 joined with " / ", empty when the product has no sizes. Stock is turned into a number. A product with NO size rows is "not counted"; one or more rows means "counted". A missing or odd response gives an empty list, never a crash.
 *
 * WHY IT IS USED: useProductVariants calls panelVariants; ProductStockPanel calls isCounted. Without it each would repeat the mapping.
 *
 * PRACTICAL EXAMPLE: panelVariants({ variants:[{id:"a",option1_value:"M",option2_value:"Red",stock:3}] }) -> [{id:"a",label:"M / Red",stock:3}]
 *
 * DECISIONS: Why not change the API: it already serves the product form. Why not reuse sizesFromApi: it builds a form table, not panel choices.
 *
 * WHERE USED: useProductVariants.js, ProductStockPanel.js, tests/productStockPanel.test.mjs.
 *
 * TRADEOFFS: Gain: one safe stock panel for both pages. Cost: one small extra request when the panel opens (it loads the sizes then, not for every row).
 *
 * HOW TO USE: const variants = panelVariants(res.data); const counted = isCounted(variants);
 *
 * REUSE IN FUTURE PROJECTS: 1) A farm produce marketplace: a crate has variants by weight; reuse to feed a "receive stock" panel. 2) A salon product shelf: same idea for bottle sizes. Copy this file and its test; rename the option fields to match your API. Rahisisha specific: option1/option2 names. General: the shape and the counted rule.
 *
 * WHEN SOMETHING GOES WRONG: Symptom: the panel offers "Stock (3)" for a product with sizes. Cause: the labels are empty (option fields missing). Where: this file and the API response. Fix: check option1_value in the response. Symptom: Count stock offered for a counted product: the list came back empty; check the request failed quietly.
 *
 * EXPLAINED PIECE BY PIECE: panelVariants maps each API size into {id,label,stock}. isCounted says whether any size rows exist.
 */

// panelVariants(set): the GET /products/:id/variants data -> the choices the Update stock panel lists.
// Real life: [{option1_value:'M', stock:3}, {option1_value:'L', stock:5}] -> [{label:'M',stock:3}, {label:'L',stock:5}].
// A missing or odd answer gives an empty list, so the page never crashes on a bad response.
export function panelVariants(set) {
  const list = set && Array.isArray(set.variants) ? set.variants : [];
  return list.map((v) => ({
    id: v.id,
    // Same " / " join the API uses in the history, so a size is named the same everywhere.
    label: [v.option1_value, v.option2_value].filter(Boolean).join(' / '),
    stock: Number(v.stock) || 0,
  }));
}

// isCounted(variants): true when the product has at least one size row (a plain product has one unnamed row).
// A product that was never counted has no rows at all, so only the first-count panel can help it.
export function isCounted(variants) {
  return Array.isArray(variants) && variants.length > 0;
}
