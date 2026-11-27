import type { Metadata, Viewport } from "next";
import Link from "next/link";
import "./globals.css";
import { Providers } from "@/components/Providers";
import { HeaderNav } from "@/components/HeaderNav";
import { Footer } from "@/components/Footer";
import { CookieBanner } from "@/components/CookieBanner";
import { SITE_DESCRIPTION, SITE_NAME, SITE_URL } from "@/lib/site";

const TITLE = "Askıda — Gıda ve Giyimde Dijital Sosyal Yardım";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: TITLE, template: "%s · Askıda" },
  description: SITE_DESCRIPTION,
  applicationName: SITE_NAME,
  openGraph: {
    type: "website",
    locale: "tr_TR",
    siteName: SITE_NAME,
    title: TITLE,
    description: SITE_DESCRIPTION,
    url: "/",
  },
  twitter: { card: "summary_large_image", title: TITLE, description: SITE_DESCRIPTION },
};

export const viewport: Viewport = { themeColor: "#e8590c" };

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="tr">
      <body className="min-h-screen bg-cream text-ink antialiased">
        <a
          href="#icerik"
          className="sr-only z-[60] rounded-full bg-ink px-5 py-2 font-semibold text-white focus:not-sr-only focus:fixed focus:left-3 focus:top-3"
        >
          İçeriğe geç
        </a>
        <Providers>
          <header className="relative border-b border-ink/10 print:hidden">
            <div className="mx-auto flex max-w-5xl items-center justify-between px-5 py-3">
              <Link href="/" className="text-xl font-bold tracking-tight">
                <span aria-hidden className="text-brand-dark">●</span> Askıda
              </Link>
              <nav aria-label="Ana menü">
                <HeaderNav />
              </nav>
            </div>
          </header>
          <main id="icerik" tabIndex={-1} className="outline-none">{children}</main>
          <Footer />
          <CookieBanner />
        </Providers>
      </body>
    </html>
  );
}
