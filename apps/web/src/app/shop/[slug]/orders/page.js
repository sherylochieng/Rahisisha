// =============================================================================
// FILE: apps/web/src/app/shop/[slug]/orders/page.js   (single-shop flow)
// =============================================================================
// RELATED FILES
//   - apps/web/docs/src/app/shop/[slug]/orders/page.md      its guide
//   - apps/web/src/components/shop/ShopBagView.js            the tabs, baskets and orders
//   - apps/web/src/components/shop/ShopFooter.js             the footer
//   - apps/web/src/components/shop/OrdersLink.js             the header icon that leads here
//
// WHY THIS FILE EXISTS: the shopper's baskets and orders, inside the shop's own look.
// WHY IMPORTANT: the Orders icon used to open the marketplace page from a single shop.
// DANGER: no CartProvider here means the basket tab shows nothing.
// WHAT IT SOLVES: Real life: coming back to the shop's link to check "did my order go through?".
// SYSTEM DESIGN: server page -> client ShopBagView. Reads only the public shop name.
// SYSTEM DESIGN PRINCIPLE: separation of concerns (server shell, client island).
// RULES: not indexed by search engines; unknown shop = 404.
// HOW TO USE: opens at /shop/<slug>/orders.
// REUSE IN FUTURE PROJECTS: a "my account" page in any single-vendor site.
// WHEN SOMETHING GOES WRONG: 404 -> slug wrong; blank -> check the browser console.
// =============================================================================
import Link from 'next/link';
import { notFound } from 'next/navigation';

import { fetchStorefront } from '../../../../lib/publicApi';
import { CartProvider } from '../../../../components/shop/CartProvider';
import ShopBagView from '../../../../components/shop/ShopBagView';
import ShopFooter from '../../../../components/shop/ShopFooter';

async function getShop(params) {
  const { slug } = await params;
  const page = await fetchStorefront(slug);
  return { slug, shop: page ? page.shop : null };
}

export async function generateMetadata({ params }) {
  const { shop } = await getShop(params);
  if (!shop) return { title: 'Shop not found' };
  return { title: `Your baskets and orders - ${shop.name}`, robots: { index: false, follow: false } };
}

export default async function ShopOrdersPage({ params }) {
  const { slug, shop } = await getShop(params);
  if (!shop) notFound();

  return (
    <CartProvider slug={slug} shopName={shop.name}>
      <div className="flex min-h-screen flex-col bg-gray-50">
        <header className="bg-brand-navy text-white">
          {/* (Week 30 Day 4) was max-w-lg: the orders cards were squeezed into two tiny columns. Now the same width as the marketplace orders page (max-w-5xl). */}
          <div className="mx-auto max-w-5xl px-4 py-6">
            <Link href={`/shop/${slug}`} className="text-sm text-gray-300 transition hover:text-white">← Back to the shop</Link>
            <h1 className="mt-3 font-display text-2xl font-bold">{shop.name}</h1>
            <p className="mt-1 text-sm text-gray-300">Your baskets and orders</p>
          </div>
        </header>
        <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-6">
          <ShopBagView slug={slug} />
        </main>
        <ShopFooter />
      </div>
    </CartProvider>
  );
}
