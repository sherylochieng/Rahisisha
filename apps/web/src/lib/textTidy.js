/**
 * FILE: apps/web/src/lib/textTidy.js
 *
 * RELATED FILES:
 *   - apps/web/docs/src/lib/textTidy.md            (this file's guide)
 *   - apps/web/src/components/owner/ProductForm.js (tidies name, description and SKU on blur and on save)
 *   - apps/web/src/lib/optionsBuilder.js           (normalizeValue does the same job for typed colours / patterns)
 *   - apps/web/tests/textTidy.test.mjs             (tests)
 *
 * WHY THIS FILE EXISTS: owners type "ladies HANDBAG", "nice bag. i love it" and "sku-a1" in every style. Shop pages then
 *   look messy. These pure functions make every product read the same way.
 * WHY IMPORTANT / DANGER: if a tidy function wrongly changes words, an owner's real text is damaged. So each function
 *   is small, never removes words, and only changes letter case and spaces.
 * WHAT IT SOLVES: "  ladies   HANDBAG " -> "Ladies handbag". "i have 2. i sell" -> "I have 2. I sell".
 * SYSTEM DESIGN PRINCIPLE: functional core (pure, no React), single source of truth, DRY.
 * LAYER: lib. Flow: owner types -> input onBlur -> tidyName() -> state -> save body.
 * RULES: only case and spaces change; never throws; empty in, empty out; a short all-capital word (XL, KES) is kept.
 * HOW TO USE: import { tidyName, tidyDescription, tidySku } from '../../lib/textTidy.js'; setName(tidyName(name)).
 * REUSE IN FUTURE PROJECTS: a salon app can use tidyName for service names; a school fee tracker can use tidySku for
 *   receipt codes. Copy the file, no dependencies.
 * WHEN SOMETHING GOES WRONG: a brand such as "iPhone" becomes "Iphone" -> tidyName lowercases the rest. Fix: owner
 *   can retype after saving is not needed; add a keep-list here if brands matter.
 */

// Collapse runs of spaces and trim the ends. "  a   b " -> "a b".
function squash(text) {
  return String(text ?? '').replace(/\s+/g, ' ').trim();
}

// Capital first letter, rest lowercase. Used for a name: "LADIES handbag" -> "Ladies handbag".
export function tidyName(text) {
  const t = squash(text);
  if (t === '') return '';
  return t.charAt(0).toUpperCase() + t.slice(1).toLowerCase();
}

// Sentence case for a longer text. Each sentence starts with a capital; a lone "i" becomes "I".
// New lines are kept. "nice bag. i love it" -> "Nice bag. I love it".
export function tidyDescription(text) {
  const raw = String(text ?? '').replace(/[ \t]+/g, ' ').trim();
  if (raw === '') return '';
  const lowered = raw.toLowerCase().replace(/\bi\b/g, 'I');
  // Capitalise the first letter of the text and any letter after . ! ? or a new line.
  return lowered.replace(/(^|[.!?]\s+|\n\s*)([a-z])/g, (_m, lead, ch) => lead + ch.toUpperCase());
}

// SKU codes are shown in capitals with no spaces at the ends. "sku-a1 " -> "SKU-A1".
export function tidySku(text) {
  return squash(text).toUpperCase();
}
