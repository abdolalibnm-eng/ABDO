import type { Metadata, Viewport } from "next";
import { IBM_Plex_Sans_Arabic, Inter } from "next/font/google";
import type { ReactNode } from "react";
import { Providers } from "@/components/providers/Providers";
import { STORE_CONFIG } from "@/lib/config";
import { dictionaries, dirFor } from "@/lib/i18n/dictionaries";
import { getServerLocale } from "@/lib/i18n/server";
import { colors } from "@/lib/design-tokens";
import "./globals.css";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter", display: "swap" });
const arabic = IBM_Plex_Sans_Arabic({
  subsets: ["arabic"],
  weight: ["300", "400", "500", "600", "700"],
  variable: "--font-arabic",
  display: "swap",
});

export async function generateMetadata(): Promise<Metadata> {
  const locale = await getServerLocale();
  const dict = dictionaries[locale];
  return {
    metadataBase: new URL(STORE_CONFIG.siteUrl),
    title: { default: `${STORE_CONFIG.name} | ${dict.meta.tagline}`, template: `%s | ${STORE_CONFIG.name}` },
    description: dict.meta.description,
    applicationName: STORE_CONFIG.name,
    alternates: { canonical: "/" },
    openGraph: {
      type: "website",
      siteName: STORE_CONFIG.name,
      title: STORE_CONFIG.name,
      description: dict.meta.description,
      locale: locale === "ar" ? "ar_MA" : "en_US",
      alternateLocale: locale === "ar" ? "en_US" : "ar_MA",
      images: [
        {
          url: "https://images.unsplash.com/photo-1619603364904-c0498317e145?auto=format&fit=crop&w=1200&h=630&q=80",
          width: 1200,
          height: 630,
          alt: STORE_CONFIG.name,
        },
      ],
    },
    twitter: { card: "summary_large_image", title: STORE_CONFIG.name, description: dict.meta.description },
  };
}

export const viewport: Viewport = {
  themeColor: colors.bg,
  colorScheme: "dark",
  width: "device-width",
  initialScale: 1,
};

export default async function RootLayout({ children }: { children: ReactNode }) {
  const locale = await getServerLocale();
  return (
    <html
      lang={locale}
      dir={dirFor(locale)}
      data-scroll-behavior="smooth"
      className={`${inter.variable} ${arabic.variable}`}
    >
      <body>
        <Providers locale={locale}>{children}</Providers>
      </body>
    </html>
  );
}
