import type { Metadata } from "next";
import Link from "next/link";
import { LegalPage } from "@/components/LegalPage";

export const metadata: Metadata = { title: "Kullanım Şartları" };

export default function Page() {
  return (
    <LegalPage
      title="Kullanım Şartları"
      draft
      intro="Askıda'yı kullanarak aşağıdaki şartları kabul etmiş olursunuz."
    >
      <h2>1. Hizmetin tanımı</h2>
      <p>
        Askıda, bağışçıların lokanta, restoran ve giyim mağazalarında ürün ya da porsiyonu önceden ödeyerek “askıya”
        bırakmasını, ihtiyacı olan kişilerin de bu ürünlere işletmeden ulaşmasını sağlayan bir aracı platformdur.
        Platform [Şirket unvanı] tarafından işletilir.
      </p>

      <h2>2. Bağışçılar</h2>
      <ul>
        <li>Bağış, seçtiğiniz işletmede kullanılmak üzere ön ödemeli ürün bırakmaktır; ürün işletmede teslim edilir.</li>
        <li>Her ödemede işletmeye giden tutar ile platformun komisyonu açıkça gösterilir.</li>
        <li>Ödemeler lisanslı ödeme kuruluşu üzerinden alınır. İade ve cayma koşulları [hukuk danışmanıyla belirlenecek].</li>
        <li>Bağışın hangi kişiye ulaştığı bilgisi paylaşılmaz; yalnızca ulaştığı bildirilir.</li>
      </ul>

      <h2>3. İşletmeler</h2>
      <ul>
        <li>Askıda bakiyesindeki ürünleri ihtiyaç sahibine eksiksiz ve onurlu biçimde teslim etmeyi kabul edersiniz.</li>
        <li>Bakiyeden düşme işlemi yalnızca ürün gerçekten teslim edildiğinde yapılır.</li>
        <li>Sahte ya da hatalı düşüm, hesabın askıya alınmasına yol açabilir.</li>
        <li>İşletmelerden üyelik ücreti alınmaz; platform gelirini bağışlardan alınan komisyondan elde eder.</li>
      </ul>

      <h2>4. İhtiyaç sahipleri</h2>
      <p>
        Askıdaki ürüne ulaşmak için hesap ya da kayıt gerekmez. İsteğe bağlı kayıt yapılırsa günde bir ürün hakkı
        uygulanır. Hiçbir kişi bilgisi işletmeye ya da bağışçıya gösterilmez.
      </p>

      <h2>5. Yasaklı kullanımlar</h2>
      <ul>
        <li>Sahte hesap açmak, başkası adına işlem yapmak, kota ve güvenlik önlemlerini aşmaya çalışmak.</li>
        <li>Platformu kara para aklama ya da hukuka aykırı amaçlarla kullanmak.</li>
        <li>Hizmete teknik olarak zarar vermek veya erişimi engellemek.</li>
      </ul>

      <h2>6. Sorumluluk</h2>
      <p>
        Platform aracıdır; ürün ve hizmetin kalitesinden ilgili işletme sorumludur. Askıda, hizmetin kesintisiz
        olacağını taahhüt etmez; bakım ve olağanüstü durumlarda erişim sınırlanabilir. [Sorumluluk sınırları hukuk danışmanıyla yazılacak]
      </p>

      <h2>7. Değişiklik, uygulanacak hukuk</h2>
      <p>
        Şartlar güncellenebilir; güncel sürüm bu sayfada yayımlanır. Türk hukuku uygulanır; uyuşmazlıklarda [Yetkili mahkeme / tüketici hakem heyeti] yetkilidir.
        Kişisel veriler için <Link href="/gizlilik">gizlilik politikasına</Link> bakın. İletişim: [e-posta].
      </p>
    </LegalPage>
  );
}
