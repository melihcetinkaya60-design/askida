import Link from "next/link";
import { BusinessCard } from "@/components/BusinessCard";
import { listBusinesses } from "@/lib/api";

const steps = [
  {
    title: "Bağışçı",
    text: "Uygulamadan ya da kasadaki QR'ı okutarak tek tıkla bir porsiyon yemek veya bir giyim kalemi askıya bırakır.",
  },
  {
    title: "İşletme",
    text: "Bağış işletmenin askıda bakiyesine eklenir. Camdaki Askıda rozeti, sosyal sorumluluğunu herkese gösterir.",
  },
  {
    title: "İhtiyaç sahibi",
    text: "Telefona, kayda, belgeye gerek yok. Kapıdaki tabelayı görür, kasiyere söyler; kasiyer tek tuşla bakiyeden düşer.",
  },
];

export default async function Home() {
  const points = await listBusinesses("?limit=4");

  return (
    <>
      <section className="mx-auto max-w-5xl px-5 pt-16 pb-12">
        <p className="text-sm font-medium text-brand">Askıda ekmek geleneği, artık dijital</p>
        <h1 className="mt-3 max-w-3xl text-4xl font-bold leading-tight sm:text-5xl">
          Bağış yapmak bu kadar kolay olmamıştı, yardım almak bu kadar onurlu olmamıştı.
        </h1>
        <p className="mt-5 max-w-2xl text-lg text-ink/70">
          Askıda; lokanta, restoran ve giyim mağazalarını ihtiyaç sahipleriyle buluşturur. Yardım isteyen kimse
          kayıt olmak, beklemek ya da kendini açıklamak zorunda kalmaz.
        </p>
        <div className="mt-8 flex flex-wrap gap-3">
          <Link href="/noktalar" className="rounded-full bg-brand px-6 py-3 font-semibold text-white hover:bg-brand-dark">
            Askıya bırak
          </Link>
          <Link href="/panel" className="rounded-full border border-ink/20 px-6 py-3 font-semibold hover:border-brand">
            İşletmemi kaydet
          </Link>
        </div>
      </section>

      <section className="mx-auto grid max-w-5xl gap-4 px-5 sm:grid-cols-3">
        {steps.map((s, i) => (
          <div key={s.title} className="rounded-2xl bg-white p-6 ring-1 ring-ink/10">
            <p className="text-sm font-bold text-brand">{i + 1}</p>
            <h2 className="mt-2 text-lg font-semibold">{s.title}</h2>
            <p className="mt-2 text-sm text-ink/70">{s.text}</p>
          </div>
        ))}
      </section>

      <section className="mx-auto max-w-5xl px-5 pt-16">
        <div className="flex items-end justify-between">
          <h2 className="text-2xl font-bold">Askıdaki noktalar</h2>
          <Link href="/noktalar" className="text-sm font-medium text-brand">Tümünü gör →</Link>
        </div>
        {points === null ? (
          <p className="mt-4 rounded-xl bg-white p-5 text-sm text-ink/60 ring-1 ring-ink/10">
            API şu an çalışmıyor. <code>pnpm dev:api</code> ile başlatın.
          </p>
        ) : (
          <div className="mt-6 grid gap-4 sm:grid-cols-2">
            {points.map((b) => <BusinessCard key={b.id} b={b} />)}
          </div>
        )}
      </section>
    </>
  );
}
