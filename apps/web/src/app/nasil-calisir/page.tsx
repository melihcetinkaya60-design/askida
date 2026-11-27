import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Nasıl çalışır?",
  description: "Askıda üç adımda işler: bağışçı bırakır, işletme bakiyeye ekler, ihtiyaç sahibi kasiyere söyler.",
};

const roles = [
  {
    id: "bagisci",
    title: "Bağışçı",
    steps: [
      "Bağış noktaları sayfasından ya da kapıdaki QR'dan bir işletme seç.",
      "Kaç porsiyon ya da ürün bırakmak istediğini belirle ve öde. Tutarın ne kadarının işletmeye gittiğini, ne kadarının komisyon olduğunu görürsün.",
      "Bırakılan ürün işletmenin askıda bakiyesine eklenir; kullanıldığında haber alırsın.",
      "İstersen makbuzunu ve doğrulama bağlantılı sertifikanı indirirsin.",
    ],
    cta: ["/noktalar", "Askıya bırak"],
  },
  {
    id: "isletme",
    title: "İşletme",
    steps: [
      "Kayıt ol, cama Askıda tabelasını ve QR'ı as. Üyelik ücreti yok.",
      "Bağışlar bakiyene eklenir; fazla ürünü adet ve bitiş saatiyle ayrıca askıya koyabilirsin.",
      "Askıda var mı diyen biri geldiğinde kasiyer panelde tek tuşla bakiyeden düşer.",
      "Her işlem şeffaf kaydedilir; ne bırakıldı, ne ulaştı hepsi görünür.",
    ],
    cta: ["/isletmeler-icin", "İşletmeler için"],
  },
  {
    id: "ihtiyac-sahibi",
    title: "İhtiyaç sahibi",
    steps: [
      "Kapıda Askıda tabelasını gör.",
      "İçeri gir, kasiyere “Askıda var mı?” de.",
      "Telefon, kayıt, belge ya da açıklama istenmez; ürünün sana teslim edilir.",
      "İstersen uygulamadan isteğe bağlı, tek seferlik kayıt yapabilirsin; bu bilgi işletmeyle paylaşılmaz.",
    ],
    cta: null,
  },
] as const;

export default function Page() {
  return (
    <div className="mx-auto max-w-5xl px-5 py-12">
      <h1 className="text-3xl font-bold sm:text-4xl">Nasıl çalışır?</h1>
      <p className="mt-3 max-w-2xl text-lg text-ink/80">
        Askıda ekmek geleneğini dijitale taşıdık: kimse kendini açıklamak zorunda kalmaz, kimsenin bağışı kaybolmaz.
      </p>
      <div className="mt-10 grid gap-5 lg:grid-cols-3">
        {roles.map((r) => (
          <section key={r.id} id={r.id} aria-labelledby={`${r.id}-b`} className="rounded-2xl bg-white p-6 ring-1 ring-ink/10">
            <h2 id={`${r.id}-b`} className="text-xl font-semibold">{r.title}</h2>
            <ol className="mt-4 space-y-3 text-sm text-ink/80">
              {r.steps.map((s, i) => (
                <li key={s} className="flex gap-3">
                  <span aria-hidden className="font-bold text-brand-dark">{i + 1}</span>
                  <span>{s}</span>
                </li>
              ))}
            </ol>
            {r.cta && (
              <Link href={r.cta[0]} className="mt-5 inline-block rounded-full bg-brand-dark px-5 py-2 text-sm font-semibold text-white hover:bg-ink">
                {r.cta[1]}
              </Link>
            )}
          </section>
        ))}
      </div>
      <p className="mt-10 text-ink/80">
        Aklına takılan var mı? <Link href="/sss" className="font-medium text-brand-dark underline">Sık sorulan sorulara</Link> göz at.
      </p>
    </div>
  );
}
