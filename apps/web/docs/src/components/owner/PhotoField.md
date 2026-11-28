# PhotoField.js: the photo box, moved out of the product form

**FILE:** `apps/web/src/components/owner/PhotoField.js`   **Added in:** Week 30 Day 3, Batch 4c-3b

## 1. WHY THIS FILE EXISTS
The photo upload (choose file, check type and size, upload, show preview, remove) was a large block inside `ProductForm`. The form grew with sizes, steps and preview, so the photo logic was extracted **unchanged in behaviour** into its own file.

## 2. WHY IMPORTANT
`ProductForm` stays readable, and the photo code can be reused (and in Batch 4d replaced with a multi-photo manager) without touching the form's other parts.

## 3. DANGER
Saving while a photo is still uploading would save the product without it. The field reports "busy" through `onBusyChange` and the form disables its Save buttons meanwhile. Keep that link.

## 4. WHAT IT SOLVES
Same upload as before, now a clean unit: `imageUrl` in, `onChange(newUrl)` out.

## 5. SYSTEM DESIGN PRINCIPLE
**Separation of concerns** and **controlled component**: the parent owns the value; this file owns only the upload mechanics.

## 6. RULES
JPG, PNG or WebP, up to 5 MB (as before). One photo only for now; "Adding more photos is coming soon" is shown (multiple photos arrive in Batch 4d).

## 7. PRACTICAL EXAMPLE
She picks a photo, sees "Uploading photo...", keeps typing the name, the preview appears, she can still press Save once it ends.

## 8. DECISIONS
Upload runs while she keeps typing (as in Batch 4a-3 field order). Errors appear under the box via the `error` prop.

## 9. WHERE USED
`ProductForm.js` (card 1).

## 10. TRADEOFFS
One extra file and one callback (`onBusyChange`) in exchange for a much smaller form file.

## 11. HOW TO USE
`<PhotoField imageUrl={imageUrl} onChange={setImageUrl} disabled={loading} error={fieldErrors.imageUrl} onBusyChange={setUploading} />`

## 12. PIECE BY PIECE
Props: `imageUrl`, `onChange`, `disabled`, `error`, `onBusyChange`. It validates type and size before sending, calls the upload API, then `onChange` with the returned URL. A Remove link calls `onChange('')`.
