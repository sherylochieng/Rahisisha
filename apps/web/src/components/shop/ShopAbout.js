// =============================================================================
// FILE: apps/web/src/components/shop/ShopAbout.js   (Week 30 Day 3, shop profile)
// =============================================================================
//
// RELATED FILES
//   apps/web/docs/src/components/shop/ShopAbout.md      its guide
//   apps/web/src/app/shop/[slug]/page.js                draws it when ?tab=about
//   apps/api/src/services/shopProfile.service.js        readPublicCard: where about, description and town come from
//
// WHY THIS FILE EXISTS: the About tab: what the shop says about itself.
// WHY IMPORTANT: shoppers trust a shop that says who it is.
// DANGER: it must show only public text (the API never sends phone numbers here).
// WHAT IT SOLVES: Real life: the "Our story" board on a shop wall.
// SYSTEM DESIGN: component layer, server-safe. Shop page -> ShopAbout(shop). Reads only fields the public card carries.
// SYSTEM DESIGN PRINCIPLE: separation of concerns, least exposure.
// RULES: About text first; the one-line description if there is no longer text; a friendly line when neither exists. Line breaks the owner typed are kept.
// HOW TO USE: <ShopAbout shop={shop} />
// REUSE IN FUTURE PROJECTS: any shop-like site: an "About us" tab.
// WHEN SOMETHING GOES WRONG: the friendly empty line shows -> the owner has not filled in About or the one-line description.
// =============================================================================
import ShopCategoryCards from './ShopCategoryCards';
import { tidyText } from '../../lib/tidyText';

// (About and Contact page) ShopAbout({ shop, slug, cards }): id="about" is where the About sign jumps to; the optional cards
// (the shop's biggest aisles) sit under the text. scroll-mt keeps the heading clear of the pinned bar.
// The text is shown through tidyText (clean sentences, whatever the owner typed; the saved words are untouched).
export default function ShopAbout({ shop, slug = '', cards = [] }) {
  const text = tidyText(shop.about || shop.description || '');

  return (
    <section id="about" className="scroll-mt-40 rounded-lg border border-gray-200 bg-white p-5">
      <h2 className="font-display text-lg font-bold text-brand-navy">About {shop.name}</h2>
      {shop.town && <p className="mt-1 text-sm text-gray-600">{shop.town}</p>}
      {text ? (
        <p className="mt-3 whitespace-pre-line break-words text-base text-gray-800">{text}</p>
      ) : (
        <p className="mt-3 text-sm text-gray-600">This shop has not added its story yet.</p>
      )}
      <ShopCategoryCards slug={slug} cards={cards} />
    </section>
  );
}
