// ═══════════════════════════════════════════════════════════
// FILE: apps/api/src/services/shopProfile.service.js   (Week 30 Day 3, Batch 4b)
// ═══════════════════════════════════════════════════════════
//
// WHY THIS FILE EXISTS
//   A shop has a small "business card": the town, one line about the shop, a
//   WhatsApp number, delivery areas, and the owner's yes or no to the marketplace. This file reads and saves that card in the table brand_profiles.
//
// WHY IMPORTANT
//   The owner's Shop profile page and the public shop page both use it, and the
//   marketplace (Batch 6) will read the same facts. One place that knows how the
//   card is stored means a change is made once.
//
// DANGER
//   1. Always pass req.db (the shop-locked connection from withTenant). Then the
//      database itself refuses to show or change another shop's card. Never pass the
//      plain pool.
//   2. A shop that has never saved its card has NO row yet. readProfile then returns
//      an "empty card" (all empty, marketplace OFF) instead of an error, and
//      saveProfile creates the row on the first save.
//   3. The WhatsApp number is private. readPublicCard never returns it. It is kept for
//      later, when the platform sends messages and shows contact through its own
//      channel.
//      (UPDATED, public contacts) Since the About and Contact page, the owner's switch
//      show_contacts decides: ON (the default) = readPublicCard also returns the WhatsApp
//      and call numbers in a `contacts` box so shoppers can reach the shop before paying;
//      OFF = `contacts` is null and the numbers come out only after payment (readContacts).
//
// WHAT IT SOLVES
//   - readProfile: the owner's whole card, for the form.
//   - saveProfile: create or update the card (only the fields you send change).
//   - readPublicCard: only the two facts a stranger may see: town and description.
//
// SYSTEM DESIGN PRINCIPLE
//   Separation of concerns: the controller checks the form and answers HTTP; this
//   file only talks to the database. "Upsert": one row per shop, created on first
//   save, changed after that (brand_profiles.tenant_id is UNIQUE).
//
// RULES
//   1. tenantId comes from the login (req.tenantId), never from the request body.
//   2. Empty text is stored as NULL, never as "".
//   3. list_in_marketplace is only ever true when the owner sent true.
//
// PRACTICAL EXAMPLE
//   Mama Njeri opens Shop profile for the first time: readProfile gives an empty card.
//   She types "Kitengela" and saves: saveProfile creates her row. Later she changes only
//   her delivery areas: the other fields stay exactly as they were.
//
// DECISIONS
//   - Merge in code, then write the whole row: simple to read, and one owner edits
//     one shop, so two saves at the same instant are not a real risk.
//   - Responses use snake_case (town, short_description...), like the rest of the API.
//   - No opening hours: an online shop takes orders 24/7. (The older column working_hours
//     is left alone and unused.)
//
// WHERE USED
//   shopProfile.controller.js, storefront.controller.js (readPublicCard)
//
// TRADEOFFS
//   + Very readable. - One extra read before a save.
//
// HOW TO USE
//   const card = await readProfile(req.db);
//   const saved = await saveProfile(req.db, req.tenantId, { town: 'Kitengela' });
//
// ═══════════════════════════════════════════════════════════
// EXPLAINED PIECE BY PIECE
// ═══════════════════════════════════════════════════════════
// FIELDS             = THE LIST OF BOXES ON THE CARD, with the column each one lives in.
// emptyCard()        = A BLANK CARD for a shop that has not filled one in yet.
// readProfile(db)    = TAKE THE CARD OUT OF THE DRAWER (or hand over a blank one).
// saveProfile(...)   = WRITE ONLY THE BOXES THAT CHANGED, then file the card back.
//                      ON CONFLICT (tenant_id) = "if this shop already has a card, update it".
// readPublicCard(db) = THE SHOP WINDOW VERSION: town and description only.
// ═══════════════════════════════════════════════════════════

// The boxes on the card, as "API name : database column". They are the same today; keeping
// the list in one place means adding a box later is a one-line change here.
const FIELDS = {
  town: 'town',
  short_description: 'short_description',
  whatsapp_number: 'whatsapp_number',
  delivery_areas: 'delivery_areas',
  list_in_marketplace: 'list_in_marketplace',
  // (shop profile, migration 039) contacts after payment, delivery rules, hours, About
  call_number: 'call_number',
  delivery_note: 'delivery_note',
  about: 'about',
  working_hours: 'working_hours',
  show_contacts: 'show_contacts',
};

// emptyCard: a BLANK card for a shop that has never saved one (it has no row yet).
// Real life: a new blank form. Note list_in_marketplace is false: not listed until
// the owner says yes.
function emptyCard() {
  return {
    town: null,
    short_description: null,
    whatsapp_number: null,
    delivery_areas: null,
    list_in_marketplace: false,
    call_number: null,
    delivery_note: null,
    about: null,
    working_hours: null,
    show_contacts: true,
  };
}

// toCard: copy ONLY the five card fields out of a database row. Anything else the row
// holds (ids, logo, colours...) stays behind, so it can never leak out by accident.
function toCard(row) {
  const card = {};
  for (const key of Object.keys(FIELDS)) card[key] = row[FIELDS[key]];
  return card;
}

// readProfile: the owner's whole card.
//   db = the shop-locked connection (req.db). Row level security in the database means
//        the query below can only ever see THIS shop's row, even without a WHERE.
export async function readProfile(db) {
  const { rows } = await db.query(
    `SELECT town, short_description, whatsapp_number, delivery_areas,
            list_in_marketplace, call_number, delivery_note, about,
            working_hours, show_contacts
       FROM brand_profiles`
  );
  // No row yet? Hand back a blank card instead of an error.
  return rows[0] ? toCard(rows[0]) : emptyCard();
}

// saveProfile: create or update the card.
//   changes = ONLY the boxes to change (API names). Boxes not mentioned keep their
//             value; a box set to null is cleared.
export async function saveProfile(db, tenantId, changes) {
  // 1. Start from what is saved now (or a blank card) and lay the changes on top.
  //    Real life: take the card out of the drawer, correct the boxes that changed.
  const merged = { ...(await readProfile(db)), ...changes };

  // 2. Write the whole card back in ONE statement.
  //    INSERT ... ON CONFLICT (tenant_id) DO UPDATE = "if this shop has no card yet,
  //    create it; if it already has one, update it". tenant_id is UNIQUE, so there is
  //    only ever one card per shop.
  const { rows } = await db.query(
    `INSERT INTO brand_profiles
       (tenant_id, town, short_description, whatsapp_number,
        delivery_areas, list_in_marketplace,
        call_number, delivery_note, about, working_hours, show_contacts)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
     ON CONFLICT (tenant_id) DO UPDATE SET
       town = EXCLUDED.town,
       short_description = EXCLUDED.short_description,
       whatsapp_number = EXCLUDED.whatsapp_number,
       delivery_areas = EXCLUDED.delivery_areas,
       list_in_marketplace = EXCLUDED.list_in_marketplace,
       call_number = EXCLUDED.call_number,
       delivery_note = EXCLUDED.delivery_note,
       about = EXCLUDED.about,
       working_hours = EXCLUDED.working_hours,
       show_contacts = EXCLUDED.show_contacts,
       updated_at = NOW()
     RETURNING town, short_description, whatsapp_number,
               delivery_areas, list_in_marketplace, call_number,
               delivery_note, about, working_hours, show_contacts`,
    [
      tenantId,                               // $1: from the login, never from the form
      merged.town,                            // $2
      merged.short_description,               // $3
      merged.whatsapp_number,                 // $4
      merged.delivery_areas,                  // $5
      // $6: only a real `true` lists the shop. Anything else (a string, undefined)
      // means "not listed". Listing is the owner's clear yes, never a guess.
      merged.list_in_marketplace === true,
      merged.call_number,                     // $7 (shop profile)
      merged.delivery_note,                   // $8
      merged.about,                           // $9
      merged.working_hours,                   // $10
      merged.show_contacts !== false,         // $11: anything but a clear false means yes
    ]
  );

  // 3. Give back the card exactly as it is now saved.
  return toCard(rows[0]);
}

// readPublicCard: what a STRANGER may see on the shop page: town and description only.
// It never selects the WhatsApp number, so the number cannot leak from here.
export async function readPublicCard(db) {
  const { rows } = await db.query(
    `SELECT town, short_description, about, working_hours, delivery_areas, delivery_note,
            whatsapp_number, call_number, show_contacts
       FROM brand_profiles`
  );
  // (public contacts) The numbers go out ONLY when the owner's switch is not a clear false
  // and at least one number is filled in. Real life: the shop's card is on the counter for
  // anyone, unless the owner chose to keep it in the drawer until you buy.
  const r0 = rows[0];
  const publicContacts =
    r0 && r0.show_contacts !== false && (r0.whatsapp_number || r0.call_number)
      ? { whatsappNumber: r0.whatsapp_number ?? null, callNumber: r0.call_number ?? null }
      : null;
  return {
    town: rows[0]?.town ?? null,                       // ?. and ?? = "if there is no row, use null"
    description: rows[0]?.short_description ?? null,   // the public name for short_description
    // (shop profile) public text for the About and Contact tabs. NEVER the phone numbers:
    // those go out only through readContacts, and only for a paid order.
    about: rows[0]?.about ?? null,
    hours: rows[0]?.working_hours ?? null,
    area: rows[0]?.delivery_areas ?? null,
    deliveryNote: rows[0]?.delivery_note ?? null,
    // (public contacts) null when hidden or empty; the page then draws no contact buttons.
    contacts: publicContacts,
  };
}

// (shop profile, migration 039) readContacts(db): the shop's numbers for a customer who has PAID.
// Returns null when the owner switched show_contacts off or there is nothing to show.
// Real life: the shopkeeper hands you a card with her number only after you have bought something.
// db must be the tenant-locked connection (req.db), so only THIS shop's card can be read.
export async function readContacts(db) {
  const { rows } = await db.query(
    `SELECT whatsapp_number, call_number, delivery_note, working_hours, delivery_areas, show_contacts
       FROM brand_profiles`
  );
  const r = rows[0];
  if (!r || r.show_contacts === false) return null;
  const contacts = {
    whatsappNumber: r.whatsapp_number ?? null,
    callNumber: r.call_number ?? null,
    deliveryNote: r.delivery_note ?? null,
    hours: r.working_hours ?? null,
    area: r.delivery_areas ?? null,
  };
  // Nothing filled in: answer null so the screen draws nothing.
  return Object.values(contacts).some((v) => v) ? contacts : null;
}
