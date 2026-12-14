import type { Metadata, Viewport } from "next";
import { Sofia_Sans } from "next/font/google";
import { AnnouncementBanner } from "@/components/layout/AnnouncementBanner";
import { Footer } from "@/components/layout/Footer";
import { Header } from "@/components/layout/Header";
import { getSofiaTodayInfo } from "@/components/pages/format-bg";
import { getAnnouncementBanner, getSiteSettings } from "@/lib/content";
import { DEFAULT_OG_IMAGE, OG_LOCALE, SITE_NAME } from "@/lib/seo";
import "./globals.css";

// Sofia Sans is the official typeface of the City of Sofia (variable weight).
const sofiaSans = Sofia_Sans({
  subsets: ["cyrillic", "latin"],
  variable: "--font-sofia-sans",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(
    process.env.NEXT_PUBLIC_SITE_URL || "https://ilindenche.net"
  ),
  title: {
    default: "ДГ № 52 „Илинденче“ – София",
    template: "%s – ДГ № 52 „Илинденче“ – София",
  },
  description:
    "Официален сайт на Общинска детска градина № 52 „Илинденче“ в ж.к. Света Троица, София. Седмично меню, прием, документи, събития и контакти на Сграда 1 и Сграда 2.",
  alternates: {
    canonical: "/",
  },
  // Pages that set their own `openGraph` must repeat these fields (see
  // `pageOpenGraph` in `src/lib/seo.ts`): Next replaces, not merges, it.
  openGraph: {
    type: "website",
    locale: OG_LOCALE,
    siteName: SITE_NAME,
    images: [DEFAULT_OG_IMAGE],
  },
  twitter: {
    card: "summary_large_image",
  },
};

export const viewport: Viewport = {
  themeColor: "#1A6340",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const announcement = getAnnouncementBanner();
  const { eDiaryUrl } = getSiteSettings();

  return (
    <html lang="bg" className={sofiaSans.variable}>
      <body className="flex min-h-screen flex-col bg-background text-foreground">
        <a href="#main-content" className="skip-link">
          Към основното съдържание
        </a>
        <AnnouncementBanner
          active={announcement.active}
          kind={announcement.kind}
          message={announcement.message}
          linkHref={announcement.linkHref}
          linkLabel={announcement.linkLabel}
          showUntil={announcement.showUntil}
          initialTodayIso={getSofiaTodayInfo().isoDate}
        />
        <Header eDiaryUrl={eDiaryUrl} />
        {/* <main> owns the gap above the footer. A page whose last band must
            meet the footer sets data-flush-footer on its root element. */}
        <main
          id="main-content"
          tabIndex={-1}
          className="flex-1 pb-16 outline-none has-[>[data-flush-footer]]:pb-0"
        >
          {children}
        </main>
        <Footer />
      </body>
    </html>
  );
}
