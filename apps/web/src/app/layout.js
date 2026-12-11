// FILE: apps/web/src/app/layout.js
// (Week 31 Day 5, Open Graph) RELATED FILES: apps/web/src/lib/shareMeta.js (the link-preview card), apps/web/src/lib/siteUrl.js (the real site address),
// apps/web/docs/src/app/layout.md (guide), apps/web/tests/shareWiring.test.mjs (checks this file keeps metadataBase and the default card).
import { Inter, Plus_Jakarta_Sans } from 'next/font/google';
// Next.js has a built-in Google Fonts system
// It downloads fonts at BUILD time and serves them from your own server
// No external request at runtime — faster, no privacy issue, no GDPR concern
// This is the correct Next.js way — never use a <link> tag for fonts

import './globals.css';

// (Week 31 Day 5, Open Graph) shareMeta builds the link-preview card (WhatsApp, Facebook, X); SITE_URL is the real public address.
import { shareMeta, SHARE } from '../lib/shareMeta';
import { SITE_URL } from '../lib/siteUrl';

// Inter — clean, readable, used by Linear, Vercel, Notion
// Perfect for body text, labels, inputs
const inter = Inter({
  subsets: ['latin'],
  variable: '--font-inter',
  // variable — creates a CSS variable we reference in tailwind.config.js
  display: 'swap',
  // swap — shows system font immediately while Inter loads
  // prevents invisible text (FOIT — Flash Of Invisible Text)
});

// Plus Jakarta Sans — modern, slightly rounded, feels premium
// Perfect for headings and hero text
const plusJakarta = Plus_Jakarta_Sans({
  subsets: ['latin'],
  variable: '--font-plus-jakarta',
  display: 'swap',
});

// SITE_DESCRIPTION = one sentence about the whole site. It is used for search results and as the default sentence on a link-preview card.
// (Week 31 Day 5) The old sentence described the owner dashboard only; this one also says shoppers can buy, so a shared link makes sense to a customer.
const SITE_DESCRIPTION = SHARE.description;   // (Week 31 Day 5) one sentence, kept in shareMeta.js so the site, the home page and the card always agree

export const metadata = {
  // metadataBase = the address Next.js uses to turn any short address in the metadata into a full one. Link previews need full addresses.
  metadataBase: new URL(SITE_URL),
  title: {
    default: 'Rahisisha Biashara',
    template: '%s — Rahisisha Biashara',
    // template — individual pages set their own title
    // %s gets replaced with the page title
    // Result: "Log in — Rahisisha Biashara"
  },
  description: SITE_DESCRIPTION,
  // The site-wide default card. path: null = no page address, because this default is inherited by pages like login that have no card of their own.
  ...shareMeta({ description: SITE_DESCRIPTION, path: null }),
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body className={`${inter.variable} ${plusJakarta.variable} font-sans antialiased`}>
        {/* inter.variable + plusJakarta.variable — injects the CSS variables */}
        {/* font-sans — sets Inter as the default body font (from tailwind.config.js) */}
        {/* antialiased — smoother font rendering on screens */}
        {children}
      </body>
    </html>
  );
}