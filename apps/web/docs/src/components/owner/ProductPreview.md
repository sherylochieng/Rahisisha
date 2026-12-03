# ProductPreview.js: the live "how it will look" card

**FILE:** `apps/web/src/components/owner/ProductPreview.js`   **Added in:** Week 30 Day 3, Batch 4c-3b

## 1. WHY THIS FILE EXISTS
While the owner fills the form she sees a small card that looks like what a shopper will see: photo, name, price, shop name and stock note. It also shows a disabled "Link to share" with Copy and Share on WhatsApp marked "coming soon".

## 2. WHY IMPORTANT
Seeing the result as she types catches mistakes (wrong price, no photo) before buyers do, and shows why the stock note matters.

## 3. DANGER
It is **display only**. It must never show exact stock; it receives `stockNote` already worded by `previewStockNote`. The share buttons are intentionally disabled until the product page and link exist (Batch 5); do not enable them early or owners will share dead links.

## 4. WHAT IT SOLVES
Confidence for new sellers; a visible place for the future share link.

## 5. SYSTEM DESIGN PRINCIPLE
Pure presentational component fed by the same state the form already holds (no extra state, no duplicate truth).

## 6. RULES
Empty name shows a soft "Product name" placeholder; empty price shows no price; no photo shows a grey box.

## 7. PRACTICAL EXAMPLE
Typing "Kitenge dress" and 1500 updates the card instantly to "Kitenge dress, KES 1,500.00, by Mama Njeri Fashions".

## 8. DECISIONS
Shop name comes from the login session (passed by the page), never typed by the visitor.

## 9. WHERE USED
`ProductForm.js` (inside card 5 "Check and add").

## 10. TRADEOFFS
The preview is an approximation of the shop page, not the exact component, to keep the form light.

## 11. HOW TO USE
`<ProductPreview name={name} priceCents={cents} imageUrl={imageUrl} shopName={shopName} stockNote={note} />`

## 12. PIECE BY PIECE
Props: `name`, `priceCents`, `imageUrl`, `shopName`, `stockNote`. Price uses the shared `formatKes`. The share block is three disabled controls with a "coming soon" label.

---

## UPDATE (Week 30 Day 5, Product form revamp): share box replaced by one line

The disabled "Link to share" input and the disabled Copy / WhatsApp buttons were replaced by one sentence: the product link and the WhatsApp share button appear on the Products list as soon as the product is added. Nothing else in the preview changed. [ReadyChecklist.js](../../../../src/components/owner/ReadyChecklist.js) shows the preview beside the checklist on step 5.


---

## UPDATE (Week 30 Day 5, batch 2)

The card outline is now `rounded-2xl border border-gray-100 bg-white shadow-sm`, the same as the product card on the Products list. The one-line share note moved to [ReadyChecklist.js](../../../../src/components/owner/ReadyChecklist.js).
