import type { Metadata } from "next";
import Link from "next/link";
import { LegalPage } from "@/components/LegalPage";

export const metadata: Metadata = { title: "Çerez Bildirimi" };

export default function Page() {
  return (
    <LegalPage
      title="Çerez Bildirimi"
      draft
      intro="Askıda yalnızca sitenin çalışması için gerekli tarayıcı depolamasını kullanır. Analitik, reklam ya da izleme çerezi yoktur."
    >
      <h2>Kullandıklarımız</h2>
      <table>
        <thead><tr><th>Ad / tür</th><th>Amaç</th><th>Süre</th></tr></thead>
        <tbody>
          <tr><td>Oturum bilgisi (tarayıcı depolaması)</td><td>Giriş yaptığınızda oturumunuzu açık tutar.</td><td>Çıkış yapana kadar</td></tr>
          <tr><td>Çerez bildirimi tercihi</td><td>Bilgilendirme bandını bir daha göstermemek için “Tamam” seçiminizi hatırlar.</td><td>Tarayıcı verisi silinene kadar</td></tr>
        </tbody>
      </table>

      <h2>Kullanmadıklarımız</h2>
      <ul>
        <li>Analitik ve istatistik araçları,</li>
        <li>Reklam ve yeniden hedefleme çerezleri,</li>
        <li>Sosyal medya takip kodları.</li>
      </ul>
      <p>Bu nedenle zorunlu depolama için ayrıca onay istenmez; bant yalnızca bilgilendirme amaçlıdır.</p>

      <h2>Kontrol sizde</h2>
      <p>Tarayıcı ayarlarınızdan site verilerini silebilirsiniz; bu durumda oturumunuz kapanır. Ödeme sayfası ödeme kuruluşuna aittir ve kendi çerez bildirimi vardır.</p>
      <p>Daha fazla bilgi için <Link href="/gizlilik">gizlilik politikasına</Link> bakın. İletişim: [e-posta].</p>
    </LegalPage>
  );
}
