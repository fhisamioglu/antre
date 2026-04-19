import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { cn } from "@/lib/utils";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";

const inter = Inter({ subsets: ['latin'], variable: '--font-sans' });

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || 'https://antre.com';

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: "Antre - Türkiye'nin Startup & SME Pazarı",
    template: "%s | Antre",
  },
  description: "Şirketinizi değerinde satın veya büyümek için doğru şirketi bulun. KYC doğrulama, AI destekli değerleme ve güvenli işlem süreci.",
  keywords: [
    "startup",
    "sme",
    "şirket satışı",
    "şirket değerleme",
    "kobı satışı",
    "acquire.com türkiye",
    "şirket alım satım",
    "startup pazarı",
    "girişim satışı",
    "şirket devri",
  ],
  authors: [{ name: "Antre" }],
  creator: "Antre",
  publisher: "Antre",
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      'max-video-preview': -1,
      'max-image-preview': 'large',
      'max-snippet': -1,
    },
  },
  alternates: {
    canonical: siteUrl,
  },
  openGraph: {
    type: "website",
    locale: "tr_TR",
    url: siteUrl,
    siteName: "Antre",
    title: "Antre - Türkiye'nin Startup & SME Pazarı",
    description: "Şirketinizi değerinde satın veya büyümek için doğru şirketi bulun. KYC doğrulama, AI destekli değerleme ve güvenli işlem süreci.",
    images: [
      {
        url: `${siteUrl}/og-image.jpg`,
        width: 1200,
        height: 630,
        alt: "Antre - Türkiye'nin Startup & SME Pazarı",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Antre - Türkiye'nin Startup & SME Pazarı",
    description: "Şirketinizi değerinde satın veya büyümek için doğru şirketi bulun.",
    images: [`${siteUrl}/og-image.jpg`],
    creator: "@antre",
  },
  verification: {
    google: process.env.NEXT_PUBLIC_GOOGLE_VERIFICATION,
  },
  category: "business",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="tr" className={cn("font-sans", inter.variable)}>
      <head>
        {/* JSON-LD Structured Data */}
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify({
              "@context": "https://schema.org",
              "@graph": [
                {
                  "@type": "Organization",
                  "@id": `${siteUrl}/#organization`,
                  name: "Antre",
                  url: siteUrl,
                  logo: {
                    "@type": "ImageObject",
                    url: `${siteUrl}/logo.png`,
                  },
                  sameAs: [
                    "https://twitter.com/antre",
                    "https://linkedin.com/company/antre",
                    "https://instagram.com/antre",
                  ],
                  contactPoint: {
                    "@type": "ContactPoint",
                    telephone: "+90-212-123-4567",
                    contactType: "customer service",
                    availableLanguage: ["Turkish", "English"],
                  },
                },
                {
                  "@type": "WebSite",
                  "@id": `${siteUrl}/#website`,
                  url: siteUrl,
                  name: "Antre",
                  description: "Türkiye'nin ilk startup ve SME pazarı",
                  publisher: {
                    "@id": `${siteUrl}/#organization`,
                  },
                  potentialAction: {
                    "@type": "SearchAction",
                    target: {
                      "@type": "EntryPoint",
                      urlTemplate: `${siteUrl}/listings?search={search_term_string}`,
                    },
                    "query-input": "required name=search_term_string",
                  },
                },
                {
                  "@type": "WebPage",
                  "@id": `${siteUrl}/#webpage`,
                  url: siteUrl,
                  name: "Antre - Türkiye'nin Startup & SME Pazarı",
                  isPartOf: {
                    "@id": `${siteUrl}/#website`,
                  },
                  about: {
                    "@id": `${siteUrl}/#organization`,
                  },
                },
              ],
            }),
          }}
        />
      </head>
      <body className={cn("min-h-screen bg-background font-sans antialiased", inter.variable)}>
        <div className="relative flex min-h-screen flex-col">
          <Navbar />
          <main className="flex-1">{children}</main>
          <Footer />
        </div>
      </body>
    </html>
  );
}
