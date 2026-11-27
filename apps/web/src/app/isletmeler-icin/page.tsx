import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "İşletmeler için",
  description: "Askıda'ya katılmak ücretsiz. Camına tabela ve QR as, fazla ürününü ihtiyaç sahibine ulaştır.",
};

const benefits = [
  ["Ücretsiz katılım", "İşletmelerden üyelik ya da kurulum ücreti alınmaz. Platform, bağışlardan alınan komisyonla işler ve bu komisyon her ödemede açıkça gösterilir."],
  ["Tek tuşla düşüm", "Kasiyer paneli ile askıdaki ürün tek dokunuşla bakiyeden düşülür. İhtiyaç sahibinden hiçbir bilgi istenmez."],
  ["Fazla ürün, sıfır israf", "Gün sonunda kalan yemek ya da giyimi adet ve bitiş saatiyle askıya ekle; önce ücretsiz verilir, istersen son saatte indirimli satışa açılır."],
  ["Görünür sosyal sorumluluk", "Camdaki Askıda tabelası ve QR, müşterilerine sosyal sorumluluğunu gösterir. Şeffaflık sayfasında ve esnaf vitrininde yer alırsın."],
  ["Şeffaf kayıt", "Bırakılan, ulaşan ve bekleyen ürün sayıları canlı görünür; her işlem kayıt altındadır."],
];

const steps = [
  "Panelden işletmeni vergi numaranla kaydet.",
  "Tabelayı ve QR'ı bas, camına as.",
  "Bağışlar bakiyene eklenir; ihtiyaç sahibi geldiğinde kasadan düş.",
];

export default function Page() {
  return (
    <div className="mx-auto max-w-5xl px-5 py-12">
      <h1 className="text-3xl font-bold sm:text-4xl">İşletmeler için Askıda</h1>
      <p className="mt-3 max-w-2xl text-lg text-ink/80">
        Lokantan, restoranın ya da mağazan mahallesine dokunsun. Katılmak ücretsiz, kullanmak kolay.
      </p>
      <div className="mt-8 flex flex-wrap gap-3">
        <Link href="/giris/isletme-kayit" className="rounded-full bg-brand-dark px-6 py-3 font-semibold text-white hover:bg-ink">
          İşletmemi kaydet
        </Link>
        <Link href="/giris/isletme" className="rounded-full border border-ink/30 px-6 py-3 font-semibold hover:border-brand-dark">
          İşletme girişi
        </Link>
      </div>

      <ul className="mt-12 grid gap-4 sm:grid-cols-2">
        {benefits.map(([t, d]) => (
          <li key={t} className="rounded-2xl bg-white p-6 ring-1 ring-ink/10">
            <h2 className="font-semibold">{t}</h2>
            <p className="mt-2 text-sm text-ink/80">{d}</p>
          </li>
        ))}
      </ul>

      <section className="mt-12" aria-labelledby="baslangic">
        <h2 id="baslangic" className="text-2xl font-bold">Nasıl başlarım?</h2>
        <ol className="mt-4 space-y-2 text-ink/80">
          {steps.map((s, i) => (
            <li key={s}><span className="font-bold text-brand-dark">{i + 1}.</span> {s}</li>
          ))}
        </ol>
      </section>

      <p className="mt-10 text-ink/80">
        Büyük bir kuruluşsanız <Link href="/kurumsal" className="font-medium text-brand-dark underline">kurumsal bağış</Link> seçeneğine, sorularınız için{" "}
        <Link href="/sss" className="font-medium text-brand-dark underline">SSS</Link> sayfasına bakabilirsiniz.
      </p>
    </div>
  );
}
