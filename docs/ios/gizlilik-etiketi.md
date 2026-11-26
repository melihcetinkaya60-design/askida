# App Privacy ("beslenme etiketi") ve gizlilik politikası taslağı

Varsayımlar `[V]` ile işaretli; yayından önce hukukçu ve kodla yeniden doğrulayın. Bu belge hukuki görüş değildir.

Kod kontrolleri (26 Kasım 2026):
- Kullanıcı konumu API'ye yalnızca `GET /businesses?lat=&lng=` sorgu parametresi olarak gider ve mesafe hesabı için kullanılır; veritabanına yazılmaz (`apps/api/src/routes/businesses.ts`; şemadaki `lat/lng` işletme konumudur). `[V]` Sunucu erişim loglarında sorgu dizesi görünebilir; loglama/proxy yapılandırmasında sorgu dizesi saklanmamalı ya da kısa tutulmalı. Bu yüzden Apple tanımına göre "toplanmıyor" demek ancak sorgu dizesi loglanmıyorsa güvenli.
- `DELETE /me` var (donör hesapları; onay kelimesi `SİL`). Mobilde buton henüz yok (kararda "şimdi yapılıyor"). Apple ile girişte token iptali (revoke) henüz yok.
- Analitik/reklam SDK'sı yok `[V]` (mobil `package.json` ve `app.json` kontrol edildi, takip bileşeni görünmüyor).

## 1. App Privacy cevapları

Genel sorular: "Veri topluyor musunuz?" **Evet**. "İzleme (tracking) için kullanıyor musunuz?" **Hayır** (ATT gerekmez, ATT metni eklenmez). Üçüncü taraf ortakların topladığı veri: ödeme sağlayıcının (iyzico/PayTR) kendi sayfasında topladığı kart verisi bizim "toplama" tanımımız dışında kalır `[V]` (kart verisi bizim sunucumuza gelmiyor; sağlayıcı SDK/web görünümü kart alanını kendisi gösteriyorsa, Apple'ın üçüncü taraf SDK kuralı gereği sağlayıcının topladığı veri de beyan edilmesi gerekebilir, bunu sağlayıcıdan yazılı teyit alın).

| Apple veri türü | Topluyor muyuz | Ne için (purpose) | Kullanıcıya bağlı | İzleme |
|---|---|---|---|---|
| İletişim bilgisi: Ad | Evet (kayıtta/Apple ile giriş) | Uygulama işlevselliği (hesap, sertifikada görünen ad "Ayşe T.") | Evet | Hayır |
| İletişim bilgisi: E-posta | Evet | Uygulama işlevselliği (giriş, makbuz) | Evet | Hayır |
| İletişim bilgisi: Telefon numarası | Evet (SMS ile girişte) | Uygulama işlevselliği (doğrulama kodu ile giriş) | Evet | Hayır |
| Konum: Kesin konum / yaklaşık konum | Hayır `[V]` (yalnızca cihazda ve istek sırasında mesafe için kullanılıyor, saklanmıyor) | n/a. Eğer sunucu loglarında kalıyorsa: "Yaklaşık/Kesin konum, Uygulama işlevselliği, bağlı değil, izleme yok" olarak beyan edilir | n/a | Hayır |
| Satın alımlar: Satın alma geçmişi | Evet | Uygulama işlevselliği (bağışlarım/askıya aldıklarım, rezervasyonlar, makbuz, komisyon kaydı) | Evet | Hayır |
| Tanımlayıcılar: Kullanıcı kimliği | Evet (iç kullanıcı ID, Apple/Google `sub`) | Uygulama işlevselliği (hesap, bildirim) | Evet | Hayır |
| Tanımlayıcılar: Cihaz kimliği (push token) | Gelecekte: gerçek push açılınca Evet | Uygulama işlevselliği (bildirim) | Evet | Hayır |
| Finansal bilgi (kart no vb.) | Hayır (ödeme sağlayıcıda) `[V]` | n/a | n/a | n/a |
| Hassas bilgi / T.C. kimlik no | **Dikkat:** ihtiyaç sahibi tek seferlik kaydı (T.C. yalnızca HMAC özeti olarak saklanır). Bağışçı akışında yok. Bu kayıt iOS uygulamasında sunulacaksa "Devlet kimlik numarası" için "Diğer kullanıcı verisi / Hassas bilgi" kategorisinde beyan edilir; sunulmayacaksa (yalnızca kasada) beyan dışı | Uygulama işlevselliği (günlük kota) | Evet | Hayır |
| Kamera | Veri toplama sayılmaz (QR cihazda okunur, görüntü sunucuya gitmez) | n/a | n/a | n/a |
| Kullanım verisi, tanılama, çökme günlükleri | Hayır `[V]` (analitik/crash SDK yok). Sentry vb. eklenirse "Çökme verileri, Uygulama işlevselliği, bağlı değil" | | | |
| Reklam verisi, takip | Hayır | | | |

Karar bekleyen: ihtiyaç sahibi T.C. kayıt akışı iOS'ta açık mı olacak? Açıksa 5.1.1 gereği gerekçe ve açık rıza ekranı, etiket güncellemesi ve KVKK özel nitelikli/kimlik verisi değerlendirmesi gerekir.

## 2. Gizlilik politikası ana hatları (askida.app/gizlilik)

Yayın gereği: App Store Connect'te URL + uygulama içinde (Hesabım ekranında bağlantı). Türkçe birincil, İngilizce özet önerilir. KVKK 10. madde gereği aydınlatma metni aynı sayfada ya da ayrı bağlantıda.

| Bölüm | İçerik |
|---|---|
| 1. Veri sorumlusu | Unvan, adres, MERSİS/vergi no, VERBİS durumu `[V]`, iletişim: destek@askida.app (şirket kurulana kadar yer tutucu) |
| 2. Hangi veriler | Ad, e-posta, telefon, kullanıcı ID, Apple/Google kimliği (`sub`), satın alma/askıya alma geçmişi, rezervasyon ve sertifika kayıtları, bildirim tercihleri; konum (yalnızca kullanım sırasında, cihazdan istek parametresi olarak gönderilir, saklanmaz); T.C. kimlik özeti (yalnızca ihtiyaç sahibi kaydı, geri döndürülemez HMAC); ödeme: kart bilgisi bize ulaşmaz, ödeme kuruluşu işler |
| 3. Amaçlar ve hukuki sebepler | Hesap ve giriş (sözleşmenin ifası, KVKK m.5/2-c); ödeme/makbuz/komisyon (sözleşme, yasal yükümlülük); şeffaflık bildirimleri (sözleşme/meşru menfaat); güvenlik ve kötüye kullanım önleme (meşru menfaat); pazarlama yapılmıyor `[V]` (yapılırsa açık rıza) |
| 4. Aktarım | Ödeme kuruluşu (iyzico/PayTR), SMS sağlayıcı, barındırma sağlayıcı (Türkiye/AB `[V]`), Apple (giriş, push). Reklam/analitik ağı yok. Yurt dışı aktarım varsa KVKK m.9 şartı |
| 5. Saklama süreleri `[V]` | Hesap verisi: hesap açık olduğu sürece. Mali kayıtlar (ödeme, komisyon): yasal süre (VUK/TTK, genelde 10 yıl), kullanıcıdan ayrıştırılmış (anonim). SMS kodları: kısa süre sonra silinir. Sunucu logları: en çok 30 gün `[V]` |
| 6. Hesap silme | Uygulamada: Hesabım > Hesabı sil (onay için `SİL`). Silinenler: ad, e-posta, telefon, Apple/Google kimliği, bildirimler, SMS kodları, sertifikanın kişisel alanları (sertifika iptal edilir). Anonim kalanlar: ödeme ve komisyon kayıtları (bağışçı bağlantısı koparılır). Apple ile giriş yapanlarda Apple tarafındaki yetkilendirme de iptal edilir (token revoke, yapılacak). İşletme hesapları: destek@askida.app. Web'den de talep yolu |
| 7. KVKK hakları (m.11) | Öğrenme, düzeltme, silme, itiraz, zarar tazmini; başvuru yolu ve süre (30 gün) |
| 8. Çocuklar | 13 yaş altına yönelik değil `[V]` (yaş sınırı kararı: 18 önerilir, ödeme nedeniyle) |
| 9. Güvenlik | Aktarımda HTTPS, T.C. HMAC, kart verisi tutmama, erişim kısıtı |
| 10. Değişiklikler ve iletişim | Güncelleme bildirimi, tarih, destek@askida.app |

Apple'ın ek istekleri: politika uygulama içinde erişilebilir; kullanıcı hesap silme yolunu görebilir; konum izin metni (`app.json` içinde mevcut: "Yakınındaki askıda noktalarını göstermek için konumunu kullanıyoruz.") politikayla tutarlı; kamera izin metni mevcut.

## 3. Yapılacaklar (bu belge dışında)

- `app.json` içindeki `locationAlwaysAndWhenInUsePermission` yalnızca "kullanırken" gerekiyorsa kaldırılabilir: konumu arka planda kullanmıyoruz; "Always" izni App Review'da sorgulanır. Öneri: yalnızca WhenInUse. (Kod değişikliği, bu işte yapılmadı.)
- Sunucu erişim logunda `lat/lng` sorgu parametrelerini maskele.
- Apple token revoke ve mobil "Hesabı sil" butonu tamamlanınca bu belgedeki 6. bölümü güncelle.
