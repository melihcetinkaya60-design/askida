import Link from "next/link";

const groups = [
  {
    title: "Keşfet",
    links: [
      ["/noktalar", "Bağış noktaları"],
      ["/nasil-calisir", "Nasıl çalışır"],
      ["/etki-haritasi", "Etki haritası"],
      ["/seffaflik", "Şeffaflık"],
      ["/esnaf-vitrini", "Esnaf vitrini"],
    ],
  },
  {
    title: "İşletmeler ve kurumlar",
    links: [
      ["/isletmeler-icin", "İşletmeler için"],
      ["/kurumsal", "Kurumsal"],
      ["/sss", "Sık sorulan sorular"],
    ],
  },
  {
    title: "Yasal",
    links: [
      ["/kvkk", "KVKK aydınlatma metni"],
      ["/gizlilik", "Gizlilik politikası"],
      ["/kullanim-sartlari", "Kullanım şartları"],
      ["/cerez", "Çerez bildirimi"],
    ],
  },
];

export function Footer() {
  return (
    <footer className="mt-20 border-t border-ink/10 py-10 text-sm text-ink/80 print:hidden">
      <div className="mx-auto max-w-5xl px-5">
        <div className="grid gap-8 sm:grid-cols-4">
          <div>
            <p className="text-lg font-bold text-ink">
              <span aria-hidden className="text-brand-dark">●</span> Askıda
            </p>
            <p className="mt-2">Askıda ekmek geleneği, artık dijital.</p>
          </div>
          {groups.map((g) => (
            <nav key={g.title} aria-label={g.title}>
              <p className="font-semibold text-ink">{g.title}</p>
              <ul className="mt-2 space-y-1.5">
                {g.links.map(([href, label]) => (
                  <li key={href}>
                    <Link href={href} className="hover:text-brand-dark hover:underline">{label}</Link>
                  </li>
                ))}
              </ul>
            </nav>
          ))}
        </div>
        <p className="mt-10 border-t border-ink/10 pt-6 text-center">
          Askıda · İstanbul pilot (Beyoğlu &amp; Fatih) · Kişisel veriler KVKK kapsamında işlenir.
        </p>
      </div>
    </footer>
  );
}
