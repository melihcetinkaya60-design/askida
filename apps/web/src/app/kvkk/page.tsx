import type { Metadata } from "next";
import { LegalPage } from "@/components/LegalPage";

export const metadata: Metadata = { title: "KVKK Aydınlatma Metni" };

export default function Page() {
  return (
    <LegalPage
      title="KVKK Aydınlatma Metni"
      draft
      intro="6698 sayılı Kişisel Verilerin Korunması Kanunu'nun 10. maddesi uyarınca, kişisel verilerinizin nasıl işlendiğini bu metinde anlatıyoruz."
    >
      <h2>1. Veri sorumlusu</h2>
      <ul>
        <li>Unvan: [Şirket unvanı]</li>
        <li>Adres: [Adres]</li>
        <li>MERSİS no: [MERSİS]</li>
        <li>İletişim: [e-posta]</li>
      </ul>

      <h2>2. İşlenen kişisel veriler</h2>
      <ul>
        <li>Kimlik ve iletişim: ad, e-posta, telefon numarası (hesap açılırken ya da Apple/Google ile girişte).</li>
        <li>Hesap ve işlem: kullanıcı numarası, bağış (askıya bırakma) ve rezervasyon geçmişi, makbuz ve sertifika kayıtları, bildirim tercihleri.</li>
        <li>Konum: yalnızca siz izin verdiğinizde ve yakındaki noktaları sıralamak için kullanılır; veritabanında saklanmaz.</li>
        <li>İhtiyaç sahibi kaydı (isteğe bağlı): T.C. kimlik numarası yalnızca geri döndürülemez bir özet (HMAC) olarak saklanır; işletmeyle paylaşılmaz. Yalnızca günlük kotayı uygulamak için kullanılır. Uygulamasız yardım almak için hiçbir kayıt istenmez.</li>
        <li>Ödeme: kart bilgileriniz Askıda sunucularına ulaşmaz; ödeme lisanslı ödeme kuruluşu üzerinden alınır.</li>
      </ul>

      <h2>3. İşleme amaçları ve hukuki sebepler</h2>
      <ul>
        <li>Hesap oluşturma ve giriş: sözleşmenin kurulması ve ifası (KVKK m.5/2-c).</li>
        <li>Ödeme, makbuz ve komisyon kayıtları: sözleşmenin ifası ve hukuki yükümlülük (m.5/2-c, m.5/2-ç).</li>
        <li>Bağışın ulaştığına dair bildirim ve şeffaflık sayfaları: sözleşmenin ifası, meşru menfaat (m.5/2-f). Şeffaflık sayfalarında kişi bilgisi yer almaz.</li>
        <li>Güvenlik ve kötüye kullanımın önlenmesi: meşru menfaat (m.5/2-f).</li>
        <li>Bağışının anonim hikâye olarak paylaşılabilmesi: yalnızca bağış sırasında işaretlerseniz, açık rızanıza dayanır (m.5/1).</li>
      </ul>

      <h2>4. Aktarım</h2>
      <p>
        Verileriniz yalnızca hizmetin gerektirdiği ölçüde ödeme kuruluşuna, SMS gönderim sağlayıcısına, barındırma
        sağlayıcısına ve Apple/Google giriş hizmetlerine aktarılır. Reklam ya da analitik ağlarıyla paylaşılmaz.
        Yurt dışına aktarım söz konusu olursa KVKK m.9 şartları yerine getirilir. [Barındırma konumu doğrulanacak]
      </p>

      <h2>5. Saklama süresi</h2>
      <p>
        Hesap verileriniz hesabınız açık olduğu sürece saklanır. Ödeme ve komisyon gibi mali kayıtlar yasal süre boyunca
        tutulur ve hesabınızı sildiğinizde sizinle bağlantısı koparılarak anonim hâle getirilir. Doğrulama kodları kısa
        sürede silinir. [Süreler hukuk danışmanıyla netleştirilecek]
      </p>

      <h2>6. Haklarınız (KVKK m.11)</h2>
      <p>Veri sorumlusuna başvurarak şunları talep edebilirsiniz:</p>
      <ul>
        <li>Verilerinizin işlenip işlenmediğini öğrenme ve bilgi isteme,</li>
        <li>İşleme amacını ve amaca uygun kullanılıp kullanılmadığını öğrenme,</li>
        <li>Verilerin düzeltilmesini veya silinmesini isteme,</li>
        <li>Aktarıldığı üçüncü kişileri öğrenme,</li>
        <li>İşleme sonucu aleyhinize bir sonuç çıkmasına itiraz etme,</li>
        <li>Kanuna aykırı işleme nedeniyle zarar görürseniz giderilmesini talep etme.</li>
      </ul>
      <p>
        Başvurularınızı [e-posta] adresine ya da yukarıdaki adrese iletebilirsiniz; en geç 30 gün içinde yanıtlanır.
        Hesabınızı uygulamadan (Hesabım &gt; Hesabı sil) kendiniz de silebilirsiniz.
      </p>
    </LegalPage>
  );
}
