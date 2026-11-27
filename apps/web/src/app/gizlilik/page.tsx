import type { Metadata } from "next";
import Link from "next/link";
import { LegalPage } from "@/components/LegalPage";

export const metadata: Metadata = { title: "Gizlilik Politikası" };

export default function Page() {
  return (
    <LegalPage
      title="Gizlilik Politikası"
      draft
      intro="Askıda'da ihtiyaç sahibi hakkında hiçbir veri gösterilmez; bağışçı ve işletme verileri de yalnızca hizmeti sunmak için işlenir."
    >
      <h2>Veri sorumlusu</h2>
      <p>[Şirket unvanı], [Adres], MERSİS [MERSİS], iletişim: [e-posta]. Ayrıntılar için <Link href="/kvkk">KVKK aydınlatma metni</Link>.</p>

      <h2>Hangi verileri topluyoruz?</h2>
      <table>
        <thead><tr><th>Veri</th><th>Ne için</th></tr></thead>
        <tbody>
          <tr><td>Ad, e-posta, telefon</td><td>Hesap, giriş, makbuz. Sertifikada yalnızca kısaltılmış ad görünür (ör. “Ayşe T.”).</td></tr>
          <tr><td>Bağış, rezervasyon ve sertifika geçmişi</td><td>“Bağışım nerede” takibi, makbuz, komisyon kaydı.</td></tr>
          <tr><td>Kullanıcı numarası, Apple/Google kimliği</td><td>Hesap ve bildirimler.</td></tr>
          <tr><td>Konum</td><td>Yalnızca izin verirseniz, yakındaki noktaları sıralamak için. Cihazdan istek sırasında gönderilir, saklanmaz.</td></tr>
          <tr><td>T.C. kimlik özeti</td><td>Yalnızca isteğe bağlı ihtiyaç sahibi kaydı; geri döndürülemez özet olarak saklanır, işletmeye gösterilmez.</td></tr>
        </tbody>
      </table>

      <h2>Toplamadıklarımız</h2>
      <ul>
        <li>Kart numaranız: ödeme kuruluşunda işlenir, bize ulaşmaz.</li>
        <li>Reklam, izleme ya da analitik verisi: bu sitede reklam ve analitik aracı yok.</li>
        <li>Telefonsuz yardım alan kişinin kimliği: tabelayı görüp kasiyere söylemek yeterlidir, kayıt istenmez.</li>
      </ul>

      <h2>Paylaşım</h2>
      <p>
        Verileriniz yalnızca ödeme kuruluşu, SMS ve barındırma sağlayıcıları ile Apple/Google giriş hizmetleriyle,
        hizmetin gerektirdiği ölçüde paylaşılır. Satılmaz, reklam amacıyla kullanılmaz.
      </p>

      <h2>Saklama ve silme</h2>
      <p>
        Hesabınız açık olduğu sürece saklanır. Hesabı sil seçeneğiyle ad, e-posta, telefon ve giriş kimlikleriniz
        silinir; ödeme ve komisyon kayıtları yasal süre boyunca sizinle bağlantısı koparılarak anonim saklanır.
        İşletme hesaplarının silinmesi için [e-posta] adresine yazabilirsiniz.
      </p>

      <h2>Güvenlik</h2>
      <p>Aktarım HTTPS ile korunur, kimlik numaraları geri döndürülemez özetle saklanır, erişim yetkiye göre sınırlandırılır.</p>

      <h2>Çocuklar</h2>
      <p>Hizmet 18 yaşından küçüklere yönelik değildir. [Yaş sınırı hukuk danışmanıyla doğrulanacak]</p>

      <h2>Haklarınız ve iletişim</h2>
      <p>KVKK m.11 kapsamındaki haklarınız ve başvuru yolu için <Link href="/kvkk">aydınlatma metnine</Link> bakın. Sorularınız için: [e-posta]. Bu politika değiştiğinde sayfanın başındaki tarih güncellenir.</p>
    </LegalPage>
  );
}
