import type { Metadata } from "next";
import type { BusinessSummary } from "@askida/shared";
import { api } from "@/lib/api";

/** page.tsx'e dokunmadan işletmeye özel başlık ve açıklama. */
export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const b = await api<BusinessSummary>(`/q/${encodeURIComponent(slug)}`).catch(() => null);
  if (!b) return { title: "Bağış noktası" };
  const description = `${b.name} işletmesinde bir porsiyon ya da ürün askıya bırak; ihtiyacı olana ulaşsın.`;
  return {
    title: `${b.name} — Askıya bırak`,
    description,
    openGraph: { title: `${b.name} — Askıda`, description },
  };
}

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
