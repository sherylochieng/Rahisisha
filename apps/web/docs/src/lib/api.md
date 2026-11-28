# lib/api.js: the owner area's API client

**FILE:** `apps/web/src/lib/api.js`   **Updated in:** Week 30 Day 3, Batch 4c-3b (this guide covers only the 4c-3b additions; the file header explains the rest)

## ADDED IN BATCH 4c-3b
1. **`err.code`**: the API's short machine word from `{error:{code}}` (`stale`, `duplicate`, `validation`, `not_found` ...), stapled to the thrown error beside `status` and `details`. Needed because "someone else saved first" and "two rows are the same" both arrive as HTTP 409 and need different messages.
2. **`api.saveVariants(productId, body)`**: `PUT /products/:id/variants`. Replaces the product's whole sizes table in one request (the API either applies all rows or refuses the whole thing). Body comes from `sizesToBody` in `lib/sizesTable.js`.

Nothing else changed. Real life: the counter gets one new form to hand over (the stock sheet) and the clerk now writes the reason code on every refusal slip.
