/**
 * FILE: apps/api/src/services/setupParams.js   (Week 31 Day 2, setup checklist: checking what the owner sends)
 *
 * RELATED FILES:
 *  - apps/api/docs/src/services/setupParams.md : the guide for this file.
 *  - apps/api/src/services/setup.service.js : saves the safe value this file returns.
 *  - apps/api/src/controllers/setup.controller.js : calls parsePaymentChoice and answers 400 with its details.
 *  - apps/api/src/services/daraja.service.js : normalizePhone (a phone number is stored as 254XXXXXXXXX).
 *  - sql/migrations/044_payment_choice.sql : the database limits that back these checks up.
 *  - apps/web/src/lib/setupView.js : the web twin of the words (a test keeps them equal).
 *  - apps/api/tests/setupParams.test.js : the checks.
 *
 * WHY THIS FILE EXISTS: the owner types a till, a paybill or a phone number into the setup page. This is the one place that decides what is allowed.
 * WHY IMPORTANT: the number is shown to customers on the "Pay to" card. A typo or a made-up value here sends a customer's money to the wrong place.
 * DANGER: loosen a pattern and a customer may be told to pay a number that cannot receive money. Keep the lists in step with the web twin and with
 *      the database constraints in migration 044. Nothing here reads the database.
 * WHAT IT SOLVES: "5123456" becomes till 5123456; "0712 345 678" becomes send 254712345678; "12" is refused as not a till.
 *
 * SYSTEM DESIGN: layer = lib/params (pure functional core). Flow: owner phone -> PUT /v1/setup/payment -> controller -> [parsePaymentChoice] -> service -> Postgres.
 *      In: the request body (anything). Out: { ok: true, value } or { ok: false, details }. Never throws, never reads the database.
 * SYSTEM DESIGN PRINCIPLE: validate at the edge; allow-lists; single source of truth for the words; functional core; defence in depth (database checks behind it).
 * RULES: 1) method is whatsapp or manual. 2) manual needs a kind: till, paybill or send. 3) till and paybill numbers are 5 to 7 digits. 4) a paybill also
 *      needs an account name (1 to 30 characters). 5) send needs a Kenyan mobile number, stored as 254XXXXXXXXX. 6) whatsapp stores no kind, number or account.
 *      7) unknown fields are refused.
 * DECISIONS: a till or paybill is only DISPLAYED to customers (no Safaricom keys), so a simple shape check is the most we can do; the owner is told to
 *      check it matches their M-Pesa name. Spaces in a number are ignored.
 * WHERE USED: the setup controller. TRADEOFFS: we cannot prove a till exists; we only prove it looks like one.
 *
 * HOW TO USE (worked example):
 *   const r = parsePaymentChoice({ method: 'manual', kind: 'till', number: '5123456 ' });
 *   if (!r.ok) return res.status(400).json({ data: null, error: { code: 'validation', message: 'Request validation failed', details: r.details } });
 *   await savePayment(req.db, req.user.tenantId, r.value);
 * REUSE IN FUTURE PROJECTS: 1) Salon app: how clients pay a deposit (till, paybill, number). 2) Farm marketplace: how buyers pay a farmer. Checklist: copy
 *      this file, its service, controller and test; change the lists. Rahisisha-specific: M-Pesa till, paybill and send money in Kenya.
 * WHEN SOMETHING GOES WRONG: a valid till is refused -> it is not 5 to 7 digits (tills are 5 to 7 digits; check the number on the M-Pesa certificate). A phone is
 *      refused -> it is not a Kenyan 07 or 01 mobile number.
 *
 * EXPLAINED PIECE BY PIECE: lists, text helper, parsePaymentChoice.
 */

import { normalizePhone } from './daraja.service.js';

// PIECE 1: the allowed words. Real life: the three buttons on the setup page. The web has a twin of these (a test keeps them equal).
export const PAY_METHODS = ['whatsapp', 'manual'];
export const PAY_KINDS = ['till', 'paybill', 'send'];
const ALLOWED_KEYS = ['method', 'kind', 'number', 'account'];

// PIECE 2: text(value) -> a trimmed string, or '' for anything that is not text.
const text = (value) => (typeof value === 'string' ? value.trim() : '');

// PIECE 3: parsePaymentChoice(body) -> { ok: true, value: { method, kind, number, account } } or { ok: false, details }.
// Real life: { method: 'whatsapp' } -> value with no kind or number. { method: 'manual', kind: 'paybill', number: '400 200', account: 'Order' } -> value.
export function parsePaymentChoice(body) {
  const b = body && typeof body === 'object' && !Array.isArray(body) ? body : {};
  const details = {};

  // Unknown fields are refused, so a typo like "numbr" is told to the owner instead of being ignored.
  for (const key of Object.keys(b)) if (!ALLOWED_KEYS.includes(key)) details[key] = 'Not a known field';

  const method = text(b.method);
  if (!PAY_METHODS.includes(method)) details.method = 'Choose WhatsApp or your till, paybill or number';

  // WhatsApp: nothing else to store.
  if (method === 'whatsapp' && Object.keys(details).length === 0) {
    return { ok: true, value: { method: 'whatsapp', kind: null, number: null, account: null } };
  }
  if (method !== 'manual') return { ok: false, details };

  const kind = text(b.kind);
  if (!PAY_KINDS.includes(kind)) {
    details.kind = 'Choose a till, a paybill or a phone number';
    return { ok: false, details };
  }

  let number = text(b.number).replace(/\s+/g, '');
  let account = null;
  if (kind === 'send') {
    // A phone number: stored in the 254 form.
    try {
      number = normalizePhone(number);
    } catch {
      details.number = 'Not a valid Kenyan mobile number';
    }
  } else if (!/^\d{5,7}$/.test(number)) {
    details.number = kind === 'till' ? 'A till number is 5 to 7 digits' : 'A paybill number is 5 to 7 digits';
  }
  if (kind === 'paybill') {
    account = text(b.account);
    if (account.length < 1 || account.length > 30) details.account = 'Add the account name customers should type (up to 30 characters)';
  }

  if (Object.keys(details).length > 0) return { ok: false, details };
  return { ok: true, value: { method: 'manual', kind, number, account } };
}
