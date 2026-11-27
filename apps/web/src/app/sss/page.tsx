import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Sık sorulan sorular",
  description: "Askıda hakkında bağışçı, işletme ve ihtiyaç sahibi için sık sorulan sorular.",
};

const faqs: { q: string; a: string }[] = [
  { q: "Askıda nedir?", a: "“Askıda ekmek” geleneğinin dijital hâli. Bir işletmede ürün ya da porsiyonu önceden ödeyip askıya bırakırsın; ihtiyacı olan biri kapıdaki tabelayı görüp kasiyere söylediğinde ürün ona teslim edilir." },
  { q: "Bağışımın ne kadarı işletmeye gidiyor?", a: "Her ödemede tutarın işletmeye giden kısmı ile platformun işletim komisyonu açıkça gösterilir. Komisyon %6'dır." },
  { q: "Bağışım gerçekten ulaştı mı, nasıl bilirim?", a: "“Bağışım nerede” ekranında her ürünün durumunu (askıda, kısmen kullanıldı, ulaştı) görürsün; ulaştığında bildirim alırsın. Karşı tarafın hiçbir kimlik bilgisi paylaşılmaz." },
  { q: "İhtiyaç sahibi olarak kayıt olmam gerekiyor mu?", a: "Hayır. Kapıdaki Askıda tabelasını görüp kasiyere “Askıda var mı?” demen yeterli. Telefon, kayıt ya da belge istenmez. Uygulamayı kullanmak istersen isteğe bağlı, tek seferlik bir kayıt vardır; bu bilgi işletmeyle paylaşılmaz." },
  { q: "Günlük kota nedir?", a: "Aynı kişinin kötüye kullanımını önlemek için kayıtlı kullanıcılar günde bir ürün alabilir. Kayıtsız ulaşımda kişi bilgisi tutulmaz." },
  { q: "İşletmeler için ücret var mı?", a: "Hayır, katılım ücretsizdir. Platform yalnızca bağışlardan komisyon alır. Ayrıntılar için İşletmeler için sayfasına bakın." },
  { q: "Kart bilgilerim güvende mi?", a: "Kart bilgileri Askıda sunucularına ulaşmaz; ödeme lisanslı ödeme kuruluşu üzerinden alınır." },
  { q: "Hangi verilerimi topluyorsunuz?", a: "Hesap için ad, e-posta ve telefon; bağış geçmişi. Konumun yalnızca izin verirsen yakındaki noktaları sıralamak için kullanılır ve saklanmaz. Reklam ve analitik aracı yok. Ayrıntılar gizlilik politikasında." },
  { q: "Hesabımı silebilir miyim?", a: "Evet. Hesabım sayfasından hesabını silebilirsin. Ödeme kayıtları yasal süre boyunca, seninle bağlantısı koparılarak anonim saklanır." },
  { q: "Son saat indirimi nedir?", a: "İşletmeler gün sonunda kalan ürünleri önce ücretsiz askıya koyar; bitiş saatine yaklaşırken indirimli satışa açabilir. Ayırdığın ürünü 6 haneli teslim koduyla işletmeden alırsın." },
  { q: "Hangi şehirlerde var?", a: "Şu an İstanbul'da, Beyoğlu ve Fatih'te pilot olarak başlıyoruz. Yeni bölgeler eklendikçe bağış noktaları sayfasında görünür." },
];

export default function Page() {
  const ld = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faqs.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })),
  };
  return (
    <div className="mx-auto max-w-3xl px-5 py-12">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld).replace(/</g, "\\u003c") }} />
      <h1 className="text-3xl font-bold sm:text-4xl">Sık sorulan sorular</h1>
      <div className="mt-8 space-y-3">
        {faqs.map((f) => (
          <details key={f.q} className="group rounded-2xl bg-white p-5 ring-1 ring-ink/10">
            <summary className="cursor-pointer list-none font-semibold marker:hidden">
              <span aria-hidden className="mr-2 text-brand-dark group-open:hidden">+</span>
              <span aria-hidden className="mr-2 hidden text-brand-dark group-open:inline">−</span>
              {f.q}
            </summary>
            <p className="mt-3 text-ink/80">{f.a}</p>
          </details>
        ))}
      </div>
      <p className="mt-8 text-ink/80">
        Cevabını bulamadın mı? [e-posta] adresine yazabilirsin. Yasal konular için{" "}
        <Link href="/gizlilik" className="font-medium text-brand-dark underline">gizlilik politikası</Link> ve{" "}
        <Link href="/kvkk" className="font-medium text-brand-dark underline">KVKK metnine</Link> bakabilirsin.
      </p>
    </div>
  );
}
