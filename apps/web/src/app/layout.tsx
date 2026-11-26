import type { Metadata } from "next";
import Link from "next/link";
import "./globals.css";
import { Providers } from "@/components/Providers";
import { HeaderNav } from "@/components/HeaderNav";

export const metadata: Metadata = {
  title: "Askıda — Gıda ve Giyimde Dijital Sosyal Yardım",
  description:
    "Bağış yapmak bu kadar kolay olmamıştı, yardım almak bu kadar onurlu olmamıştı. Askıda, esnafı ihtiyaç sahipleriyle buluşturur.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="tr">
      <body className="min-h-screen bg-cream text-ink antialiased">
        <Providers>
        <header className="border-b border-ink/10 print:hidden">
          <nav className="mx-auto flex max-w-5xl items-center justify-between px-5 py-4">
            <Link href="/" className="text-xl font-bold tracking-tight">
              <span className="text-brand">●</span> Askıda
            </Link>
            <HeaderNav />
          </nav>
        </header>
        <main>{children}</main>
        <footer className="mt-20 border-t border-ink/10 py-8 text-center text-sm text-ink/60 print:hidden">
          Askıda · İstanbul pilot (Beyoğlu &amp; Fatih) · Kişisel veriler KVKK kapsamında işlenir.
        </footer>
        </Providers>
      </body>
    </html>
  );
}
