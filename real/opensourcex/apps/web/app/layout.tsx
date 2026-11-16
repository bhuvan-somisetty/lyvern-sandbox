import type { ReactNode } from "react";
import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono, Instrument_Serif, Inter_Tight } from "next/font/google";
import { Analytics } from "@vercel/analytics/next";
import { SpeedInsights } from "@vercel/speed-insights/next";
import { SITE_URL } from "@/lib/security-contact";
import "../styles/globals.css";

const DESCRIPTION =
  "Every open source mentorship program in one place: GSoC, LFX Mentorship, Outreachy and more. Find organizations, analyze repositories, practise interviews and ask an AI guide, with a source behind every fact.";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: "OpenSourceX: your launchpad into open source", template: "%s · OpenSourceX" },
  description: DESCRIPTION,
  applicationName: "OpenSourceX",
  alternates: { canonical: "/" },
  openGraph: {
    type: "website",
    siteName: "OpenSourceX",
    title: "OpenSourceX: your launchpad into open source",
    description: DESCRIPTION,
    url: "/",
    locale: "en_US",
  },
  twitter: {
    card: "summary_large_image",
    title: "OpenSourceX: your launchpad into open source",
    description: DESCRIPTION,
  },
  // Google Search Console ownership check (needed for Google sign-in branding verification)
  ...(process.env.GOOGLE_SITE_VERIFICATION?.trim()
    ? { verification: { google: process.env.GOOGLE_SITE_VERIFICATION.trim() } }
    : {}),
};
// Geist for text, Geist Mono for code and numbers; self-hosted by Next at build time
const geist = Geist({ subsets: ["latin"], variable: "--font-geist", display: "swap" });
const geistMono = Geist_Mono({
  subsets: ["latin"],
  variable: "--font-geist-mono",
  display: "swap",
});

// Inter Tight for headings (a tight, confident grotesque); Instrument Serif italic for the
// highlighted words in headlines
const display = Inter_Tight({
  subsets: ["latin"],
  weight: ["600", "700", "800"],
  variable: "--font-display",
  display: "swap",
});
const serif = Instrument_Serif({
  subsets: ["latin"],
  weight: "400",
  style: ["normal", "italic"],
  variable: "--font-serif",
  display: "swap",
});

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  // the browser bar and the first paint are dark, never a white flash
  themeColor: "#05070c",
  colorScheme: "dark",
};

// structured data for search engines: who we are and what the site is
const jsonLd = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "Organization",
      "@id": `${SITE_URL}/#organization`,
      name: "OpenSourceX",
      url: SITE_URL,
      logo: `${SITE_URL}/brand/opensourcex-logo-512.png`,
    },
    {
      "@type": "WebSite",
      "@id": `${SITE_URL}/#website`,
      name: "OpenSourceX",
      url: SITE_URL,
      description: DESCRIPTION,
      publisher: { "@id": `${SITE_URL}/#organization` },
      inLanguage: "en",
    },
  ],
};

// Strictly locks to original dark mode and clears any saved light theme
const themeInit = `try{localStorage.removeItem("osx-theme");document.documentElement.setAttribute("data-theme","dark")}catch(e){}`;

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html
      lang="en"
      data-theme="dark"
      className={`${geist.variable} ${geistMono.variable} ${display.variable} ${serif.variable}`}
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInit }} />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }}
        />
      </head>
      <body>
        <a className="skip" href="#main">
          Skip to content
        </a>
        {children}
        {/* cookie-free visitor and speed analytics (Vercel), loaded from this site's own origin */}
        <Analytics />
        <SpeedInsights />
      </body>
    </html>
  );
}
