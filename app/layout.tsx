import type { Metadata } from "next";
import { Poppins, Playfair_Display } from "next/font/google";
import Script from "next/script";
import "./globals.css";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import CartProvider from "@/components/CartProvider";
import CartDrawer from "@/components/CartDrawer";
import WishlistProvider from "@/components/WishlistProvider";
import AuthProvider from "@/components/AuthProvider";
import WhatsAppFloat from "@/components/WhatsAppFloat";
import { SITE } from "@/lib/wp";

// GA4 property "InviteMart.in" (stream: InviteMart.in Web). Env var overrides.
const GA4_ID = process.env.NEXT_PUBLIC_GA4_ID || "G-G7EWMPXRXT";

const siteSchema = [
  {
    "@context": "https://schema.org",
    "@type": "Organization",
    "@id": `${SITE}/#organization`,
    name: "InviteMart",
    url: SITE,
    contactPoint: {
      "@type": "ContactPoint",
      telephone: "+91-73073-44844",
      contactType: "customer service",
      areaServed: "IN",
      availableLanguage: ["en", "hi"],
    },
  },
  {
    "@context": "https://schema.org",
    "@type": "WebSite",
    "@id": `${SITE}/#website`,
    name: "InviteMart",
    url: SITE,
    inLanguage: "en-IN",
    publisher: { "@id": `${SITE}/#organization` },
    potentialAction: {
      "@type": "SearchAction",
      target: `${SITE}/shop?q={search_term_string}`,
      "query-input": "required name=search_term_string",
    },
  },
];

const poppins = Poppins({
  variable: "--font-poppins",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});

const playfair = Playfair_Display({
  variable: "--font-playfair",
  subsets: ["latin"],
  weight: ["500", "600", "700", "800"],
});

export const metadata: Metadata = {
  metadataBase: new URL(SITE),
  title: {
    default: "InviteMart — Online Digital Invitation Card Maker",
    template: "%s",
  },
  description:
    "Create custom digital invitation cards, e-cards and invitation videos for weddings, birthdays and every celebration.",
  verification: {
    google: "2XqZx36NQpj93rl3SV-on0xj_BYxqgI5C643lFX7E84",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${poppins.variable} ${playfair.variable} h-full antialiased`}
    >
      <body className="flex min-h-full flex-col bg-cream text-ink">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(siteSchema) }}
        />
        {GA4_ID && (
          <>
            <Script
              src={`https://www.googletagmanager.com/gtag/js?id=${GA4_ID}`}
              strategy="afterInteractive"
            />
            <Script id="ga4" strategy="afterInteractive">
              {`window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}
gtag('js',new Date());gtag('config','${GA4_ID}');
document.addEventListener('click',function(e){var a=e.target&&e.target.closest&&e.target.closest('a[href*="wa.me"],a[href*="whatsapp"]');
if(a)gtag('event','whatsapp_click',{link_url:a.href,page_path:location.pathname});});`}
            </Script>
          </>
        )}
        <AuthProvider>
          <WishlistProvider>
            <CartProvider>
              <Header />
              <main className="flex-1">{children}</main>
              <Footer />
              <CartDrawer />
              <WhatsAppFloat />
            </CartProvider>
          </WishlistProvider>
        </AuthProvider>
      </body>
    </html>
  );
}
