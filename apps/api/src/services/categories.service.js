// =============================================================================
// FILE: apps/api/src/services/categories.service.js   (Week 30 Day 3, Batch 4a-1: categories, step 2)
// =============================================================================
//
// WHY THIS FILE EXISTS
//   Two small questions about the aisles: "what categories exist?" (the public
//   list) and "is this category id real and switched on?" (used when a shop picks
//   a category for a product).
//
// WHY IMPORTANT
//   The list is shared by every shop and, later, by the marketplace. One place
//   that reads it means one place to change a rule (for example hiding a category).
//
// DANGER
//   1. Read-only. Writing categories is head office's job (a later admin screen)
//      and the database refuses everyone else.
//   2. Never trust a category id from a request. findActiveCategory checks it is
//      shaped like an id AND exists AND is active, before it is saved on a product.
//   3. Only id, slug and name are returned. Nothing else about a category is public.
//
// WHAT IT SOLVES
//   "Fill the category dropdown" and "refuse a made-up category".
//
// SYSTEM DESIGN PRINCIPLE
//   Reference data service: small, cacheable, read-only. Takes the database
//   connection as an argument so it works with the plain pool (public list) or a
//   shop's own connection (req.db) alike.
//
// RULES
//   1. listCategories returns only active categories, smallest sort_order first.
//   2. findActiveCategory returns the row or null (never throws for a bad id).
//
// PRACTICAL EXAMPLE
//   const list = await listCategories(pool);   // [{ id, slug, name }, ...]
//   const ok = await findActiveCategory(req.db, req.body.categoryId);
//
// DECISIONS
//   - Takes `db` (anything with .query) so tests and callers choose the connection.
//   - A bad id shape returns null instead of letting Postgres throw an error.
//
// WHERE USED
//   controllers/categories.controller.js, controllers/products.controller.js
//
// TRADEOFFS
//   + Tiny and safe. - Every call reads the table (it is ten rows, so that is fine).
//
// HOW TO USE
//   import { listCategories, findActiveCategory } from './categories.service.js';
// =============================================================================

// A UUID, like 5bc6d791-ad88-41ad-93c2-4663c1d0507f.
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// The public list: active categories in head office's order.
export async function listCategories(db) {
  const { rows } = await db.query(
    `SELECT id, slug, name
       FROM categories
      WHERE active
      ORDER BY sort_order, name`
  );
  return rows;
}

// The shape of a category slug: lowercase words joined by dashes, up to 60
// characters, like 'beauty-hair'. The same rule as the CHECK in migration 032.
// ONE definition, used by every route that takes a slug from the address.
// Real life: the rule for how an aisle code is written on every sign.
const SLUG_RE = /^[a-z0-9]+(-[a-z0-9]+)*$/;
export function isCategorySlug(word) {
  return typeof word === 'string' && word.length <= 60 && SLUG_RE.test(word);
}

// The aisles ONE shop actually uses: active categories that hold at least one
// active, not-deleted product. Run it on a shop connection (req.db) so RLS keeps
// it to that shop. The shop window uses it to show filter buttons only for aisles
// that have something in them.
//
// onSaleOnly = true  (default, the PUBLIC shop window): only aisles that hold an
//   ACTIVE product, and only active aisles. Shoppers must not see an empty button.
// onSaleOnly = false (the OWNER's own Products page): every aisle any of the shop's
//   products is filed under, drafts and archived included, so the owner can always
//   find their own products.
export async function listShopCategories(db, { onSaleOnly = true } = {}) {
  const { rows } = await db.query(
    `SELECT DISTINCT c.slug, c.name, c.sort_order
       FROM products p
       JOIN categories c ON c.id = p.category_id
      WHERE p.deleted_at IS NULL
        AND ($1::boolean = false OR (p.status = 'active' AND c.active))
      ORDER BY c.sort_order, c.name`,
    [onSaleOnly]
  );
  return rows.map((c) => ({ slug: c.slug, name: c.name }));
}

// (public contacts, About cards) listFeaturedCategories(db, { limit }): the shop's BIGGEST aisles,
// each with a cover photo, for the cards on the About section.
//   - Only active categories holding active, not-deleted products (like listShopCategories).
//   - Ordered by how many products the shop has in it (biggest first), then by name.
//   - cover = the image of the NEWEST active product in that aisle that has a photo, or null.
//   - Returns [{ slug, name, count, cover }]. Never an id or anything private.
// Real life: the shop window shows its six fullest racks, each with a picture of its latest arrival.
// Run it on req.db so RLS keeps it to this one shop.
export async function listFeaturedCategories(db, { limit = 6 } = {}) {
  const cap = Math.min(Math.max(Number.isInteger(limit) ? limit : 6, 1), 12);
  const { rows } = await db.query(
    `SELECT c.slug, c.name, c.sort_order, COUNT(*)::int AS count,
            (SELECT p2.image_url FROM products p2
              WHERE p2.category_id = c.id AND p2.status = 'active'
                AND p2.deleted_at IS NULL AND p2.image_url IS NOT NULL
              ORDER BY p2.created_at DESC, p2.id DESC LIMIT 1) AS cover
       FROM products p
       JOIN categories c ON c.id = p.category_id
      WHERE p.deleted_at IS NULL AND p.status = 'active' AND c.active
      GROUP BY c.id, c.slug, c.name, c.sort_order
      ORDER BY COUNT(*) DESC, c.name
      LIMIT $1`,
    [cap]
  );
  return rows.map((c) => ({ slug: c.slug, name: c.name, count: c.count, cover: c.cover }));
}

// The word the owner's Products page uses for "products with no category yet".
// A reserved word, not a real aisle: head office must never create a category with
// the slug 'none' (the ten seeds do not use it). ONE definition for the API.
export const NO_CATEGORY = 'none';

// Does this shop have at least one live product with no category? The owner page
// shows a "No category" button only when it would find something.
export async function hasUncategorisedProducts(db) {
  const { rows } = await db.query(
    `SELECT EXISTS (
       SELECT 1 FROM products WHERE deleted_at IS NULL AND category_id IS NULL
     ) AS found`
  );
  return rows[0].found;
}

// One active category by id, or null. Real life: the clerk checks the aisle
// number written on a stock slip really exists before shelving.
export async function findActiveCategory(db, id) {
  if (typeof id !== 'string' || !UUID_RE.test(id)) return null;
  const { rows } = await db.query(
    'SELECT id, slug, name FROM categories WHERE id = $1 AND active',
    [id]
  );
  return rows[0] || null;
}
