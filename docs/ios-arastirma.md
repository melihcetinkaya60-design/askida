# Askıda — iOS / App Store Araştırması

Tarih: 26 Kasım 2026
Kapsam: App Store inceleme kuralları, bağış toplama mevzuatı, iOS'a özgü ürün geliştirmeleri, Expo Go sınırları.
Not: Bu belge hukuki görüş değildir. "Doğrulanamadı" işaretli maddeler birincil kaynaktan teyit edilemedi.

## Özet

1. En büyük risk: Apple, onaylı bir kâr amacı gütmeyen kuruluş olmayan uygulamaların uygulama içinde "bağış" toplamasına izin vermiyor (kural 3.2.2(iv)). Komisyon alan ticari bir platform olarak "bağış" diliyle ödeme almak red sebebi olabilir.
2. Çözüm yönü: akışı "bağış" değil, işletmeden uygulama dışında tüketilecek ön ödemeli ürün/hizmet satın alma (3.1.3(e): Apple Pay veya kart; IAP gerekmez) olarak kurmak ve metinleri buna göre yazmak. Bunu hukuki olarak da bir avukatla doğrulatmak şart.
3. Sign in with Apple zaten var (4.8 uyumlu); uygulama içi hesap silme (5.1.1(v)) henüz yol haritasında yok ve zorunlu.
4. Expo Go ile TestFlight arasında en az bir "development build" adımı gerekir: push, Apple Pay, Wallet, widget, Live Activity ve App Clip Expo Go'da çalışmaz. Apple Developer hesabı (99 USD/yıl) ilk gerçek engel.
5. En yüksek etki/emek oranı: Expo push bildirimleri, Universal Links (`askida.app/q/<slug>`), haptics/erişilebilirlik/koyu mod; App Clip ve Wallet güçlü ama daha pahalı.

## 1. App Store Review Guidelines

Birincil kaynak: [App Store Review Guidelines](https://developer.apple.com/app-store/review/guidelines/) (26 Kasım 2026'da okundu; sayfanın son ~14 bin karakteri okunamadı, bu kısımda ilgili madde olmayabilir ama teyit edilmedi).

### 1.1 Maddeler ve Askıda'ya etkisi

| Madde | Ne diyor (özet) | Askıda'ya etkisi | Risk |
|---|---|---|---|
| 3.1.1 | Dijital içerik/özellik kilidi için IAP zorunlu. Dijital hediye kartı/kupon IAP ile satılır. | Askıda dijital içerik satmıyor; ama "kupon/kod" gibi görünen şey (6 haneli teslim kodu) dijital ürünün kilidi değil, fiziksel ürünün teslim kodu. Metinde "kupon/hediye kartı" demekten kaçının. | Düşük-orta |
| 3.1.3(e) | Uygulama dışında tüketilen mal ve hizmetlerde IAP kullanılmaz; Apple Pay veya kart girişi gibi diğer yöntemler kullanılır. | Yemek, giyim, indirimli fazla ürün satışı (rezervasyon + teslim kodu) bu kapsama girer. %6 komisyon bu kuralı bozmaz. | Düşük |
| 3.2.1(vi) | Onaylı kâr amacı gütmeyen kuruluşlar uygulama içinde bağış toplayabilir; Apple Pay desteği şart; fonların kullanımı açıklanmalı, vergi makbuzu verilmeli. Başka kuruluşları listeleyen platformlarda listelenen her kuruluş onaylı olmalı. | Askıda onaylı kâr amacı gütmeyen kuruluş değil. Bu yol ancak bir dernek/vakıf ile ortaklıkla mümkün. | Yüksek (mevcut yapıyla) |
| 3.2.2(iv) | Onaylı nonprofit olmayan uygulamalar, uygulama içinde hayır kurumu/bağış fonu toplayamaz; ücretsiz olmalı, para yalnızca uygulama dışında (Safari, SMS) toplanabilir. | "Bağış yap" ekranında kart ile ödeme almak doğrudan çatışabilir. | Yüksek |
| 3.2.1(vii) | Bireyden bireye isteğe bağlı para hediyesinde, tutarın %100'ü alıcıya gidiyorsa IAP gerekmez. | Komisyon alındığı için buraya dayanılamaz. | Uygulanamaz |
| 4.8 | Üçüncü taraf/sosyal giriş sunan uygulama, veriyi ad+e-posta ile sınırlayan, e-postayı gizlemeye izin veren eşdeğer bir seçenek de sunmalı. | Sign in with Apple var; e-posta+SMS OTP de sunuluyor. Uyumlu. (Alınan metin Sign in with Apple'ı adıyla anmıyor, ölçütleri veriyor.) | Düşük |
| 5.1.1(v) | Hesap oluşturma varsa uygulama içinde hesap silme sunulmalı. | Yol haritasında "silme talebi akışı" KVKK altında var ama uygulama içi buton olarak yazılmamış. Apple ile girişte token iptali (revoke) de gerekir (Apple'ın ayrı rehberi; bu araştırmada okunmadı, doğrulanamadı). | Orta (yapılmazsa kesin red) |
| 5.1.1 / 5.1.5 | Gizlilik politikası hem App Store Connect'te hem uygulama içinde; konum yalnızca ilgili özellikte, açık rıza ile; yalnızca gerekli veri. | Konum "Yakınımda" için ilgili; amaç metni açık yazılmalı. T.C. kimlik verisi (ihtiyaç sahibi akışı) özellikle gerekçelendirilmeli. | Orta |
| 1.2 | Kullanıcı içeriği varsa filtre, raporlama, engelleme, iletişim bilgisi. | Şu an kullanıcı içeriği (yorum, fotoğraf, mesaj) görünmüyor. Bağışçı notu veya işletme yorumu eklenirse bu dörtlü gerekir. | Düşük (şimdilik) |
| 5.1.2 | İzleme için ATT izni gerekir. | Reklam/izleme SDK'sı kullanılmazsa ATT gerekmez; ancak gizlilik etiketleri yine doldurulur. | Düşük |

### 1.2 Ana risk değerlendirmesi

**Soru: Komisyon alan ticari bir platform uygulama içinde bağış toplayabilir mi?** Hayır, 3.2.1(vi) ve 3.2.2(iv) bunu yalnızca onaylı nonprofit'lere tanıyor. Kâr amaçlı bir platform "bağış"ı uygulama içinde kartla toplarsa reddedilme riski yüksek. Üç yol var:

| Yol | Açıklama | Artı | Eksi |
|---|---|---|---|
| A. Ön ödemeli ürün/hizmet satın alma çerçevesi | İşletmeden "askıda porsiyon/ürün" satın alınır; tüketim uygulama dışında, başka biri tarafından (3.1.3(e)). Dil: "askıya yemek bırak/satın al"; "bağış" kelimesi ekran, mağaza metni ve ekran görüntülerinde azaltılır. | Uygulama içi Apple Pay/kart mümkün, IAP yok, komisyon korunur. | App Review "bu gizli bir bağış" diyebilir; ret + itiraz gerekebilir. Hukuki yapı da (bölüm 2) bununla uyumlu olmalı. |
| B. Onaylı nonprofit ortaklık | Bir dernek/vakıf (Apple onaylı nonprofit) toplayıcı olur; Askıda teknoloji sağlayıcı. | Apple açısından en temiz; Apple Pay zorunlu. | %6 komisyon modeli ve işletme akışı yeniden kurgulanır; Apple'ın nonprofit onay süreci ve şartları bu araştırmada doğrulanamadı. |
| C. Ödemeyi Safari'ye taşımak | Uygulama ücretsiz, ödeme web sayfasında (3.2.2(iv) açıkça izin veriyor). | Kural net; uygulama içi risk düşük. | Dönüşüm düşer; "ödemeyi dışarıda yaptır" Apple açısından 3.1.3 kapsamında yönlendirme kısıtlarına takılabilir (ABD dışı; ayrıntı doğrulanamadı). |

Öneri: A ile başlayıp (metin ve veri modeli "ön ödemeli ürün" olarak), App Review notlarında akışı açıkça anlatmak; B'yi yedek plan olarak hazır tutmak. İlk gönderimde "Review Notes" içine demo hesap, kasiyer akışı ve "ödeme fiziksel ürün/hizmet içindir" açıklaması konmalı.

### 1.3 Rakipler nasıl yapıyor

- **Too Good To Go:** Satılan şey fiziksel gıda paketi. Arama sonuçlarında ödeme yöntemini (IAP mi, kendi ödeme altyapısı mı) doğrulayan bir kaynak bulunamadı; fiziksel mal olduğu için IAP kullanması beklenmez (çıkarım, doğrulanamadı). Kaynak: [App Store sayfası](https://apps.apple.com/app/1060683933).
- **Ekmekcell (Türkiye):** Askıda ekmeğin dijitale taşındığı, bağışçıların uygulama üzerinden ödeme yaptığı ve dağıtımı izlediği haberi var ([Türkiye Gazetesi, 2024](https://www.turkiyegazetesi.com.tr/yasam/askida-ekmek-dijitallesti-ekmekcell-sayesinde-81-ilde-tek-dokunusla-yardim-1060907)). Yasal yapısı (dernek/belediye/şirket) ve iOS ödeme akışı doğrulanamadı.
- **Olio:** Ödeme değil, ücretsiz paylaşım; kullanıcı içeriği içerdiği için 1.2 kapsamında. Bu araştırmada incelenmedi.
- Türkiye'de İHH, Kızılay, İyilik Denizi gibi dernek/vakıf uygulamaları App Store'da bağış topluyor; bunlar nonprofit olduğundan Askıda ile doğrudan karşılaştırılamaz.

## 2. Türkiye hukuku: bağış/yardım toplama (avukat gerekli)

- **2860 sayılı Yardım Toplama Kanunu:** Kişi ve kuruluşlar, yürüttükleri yardım toplama faaliyeti için kural olarak valilik/kaymakamlık veya İçişleri Bakanlığı'ndan izin almak zorunda. Kaynaklar: [Kanun metni (Lexpera)](https://www.lexpera.com.tr/mevzuat/kanunlar/ka801y1983n18088k2860/10), [TÜSEV bilgi notu](https://tusev.org.tr/wp-content/uploads/2024/02/YardimToplamaBilgiNotu_Ulusal.pdf).
- **İnternet:** Yönetmeliğe göre internet dahil kullanılan her materyalde DERBİS üzerinden verilen izin numarası yazılmalı; izinsiz internet faaliyetinde içeriğin kaldırılması istenebilir ([Yardım Toplama Esas ve Usulleri](https://www.alomaliye.com/2021/11/10/yardim-toplama-esas-ve-usulleri-10-11-2021/)). Bu nokta arama özetinden alındı; maddeyi birincil metinden teyit edin.
- **Ticari platform ne yapar?** Doğrudan bir kural bulunamadı. Mantıksal çerçeve: işletme kendi ürününü satıyor (ön ödemeli yemek/ürün), platform da işletmeye ödeme aracılığı yapıyor; "yardım toplama" yerine "ticari satış + üçüncü kişiye ikram" kurgusu. Bu kurgunun 2860 kapsamı dışında kalıp kalmadığı yoruma açık; "bağış", "yardım topluyoruz" dili izin gerektiren faaliyet izlenimi yaratır. Ayrıca kasiyere ödeme/bakiye tutan yapının ödeme hizmetleri mevzuatı (6493 sayılı Kanun, lisanslı ödeme kuruluşu/alt üye işyeri) açısından iyzico/PayTR marketplace modeli ile uyumu da avukatla netleştirilmeli (bu araştırmada okunmadı).
- Kanun değişikliği taslakları (izin yerine bildirim vb.) gündemde; güncel durum teyit edilmeli ([TÜSEV değerlendirmesi](https://tusev.org.tr/wp-content/uploads/2024/09/TUSEV_EK3_-2860-sayili-Kanun-Taslagi-Hakkinda-Gorus-ve-Degerlendirme-2.pdf)).
- Benzer Türk platformlarının yapısı (Ekmekcell vb.) doğrulanamadı.

**Sonuç:** Hukuki yapı (şirket + işletme ile sözleşme, "ön ödemeli ürün" tanımı, gerekirse dernek/vakıf ortaklığı) Apple stratejisiyle (bölüm 1.2) birlikte tek paket olarak bir avukatla kararlaştırılmalı.

## 3. iOS'a özgü ürün geliştirmeleri (etki / emek sıralı)

Emek tahminleri kaba ve tek geliştirici içindir. "Dev build": Expo Go'da çalışmaz, development build (EAS Build) ister.

| # | Özellik | Ne | Askıda'ya faydası | Gereken | Expo Go | Emek |
|---|---|---|---|---|---|---|
| 1 | Push bildirimleri (expo-notifications) | Bağış kullanıldı, rezervasyon hatırlatma | Şeffaflık ve geri dönüş; temel özellik | Ücretli Apple hesabı, APNs anahtarı (EAS kurar), dev build, fiziksel cihaz | Hayır (iOS için dev build önerilir; Expo Go'da iOS push desteği bu araştırmada doğrulanamadı) | Orta (1-3 gün + backend) |
| 2 | Universal Links `askida.app/q/<slug>` | Kapıdaki QR, uygulama kuruluysa uygulamayı, değilse web sayfasını açar | QR akışının temeli; App Clip için de gerekli | Alan adı, `apple-app-site-association` dosyası, Associated Domains yetkisi, dev build | Hayır | Düşük-orta (1 gün) |
| 3 | Dokunsal geri bildirim (expo-haptics) | Kasiyer onayı, kod kopyalama | Küçük kalite artışı | Yok | Evet | Çok düşük |
| 4 | Dinamik Yazı Boyutu + VoiceOver | accessibilityLabel/role, `allowFontScaling`, kontrast | Erişilebilirlik; yaşlı kullanıcı kitlesi için önemli | Yok | Evet | Düşük-orta (sürekli) |
| 5 | Koyu mod | `useColorScheme` ile tema | Beklenen standart | Yok (`userInterfaceStyle: automatic`) | Evet | Düşük |
| 6 | Apple Pay | Tek dokunuşla ödeme | Dönüşüm; ayrıca 3.2.1(vi) yolunda zorunlu | Apple Developer hesabı, Merchant ID, ödeme sağlayıcının Apple Pay desteği | Hayır | Orta-yüksek |
| 7 | Live Activity / Dynamic Island | İndirimli ürün teslim kodu + geri sayım | Son saat satışında dikkat çekici; kod hep kilit ekranında | `expo-widgets` (SDK 56'da kararlı; SDK 58 dokümanı var), dev build, Live Activity push için ek backend | Hayır | Orta-yüksek |
| 8 | Ana ekran widget'ı | "Yakınımda X askıda" | Tekrar kullanım; konum/arka plan kısıtları | `expo-widgets`, App Group, dev build | Hayır | Orta |
| 9 | App Clip (kapıdaki QR) | Uygulamayı kurmadan bağış/QR sayfası | Kapıdaki bağışçı için en alakalı: kurulum sürtünmesi sıfır | Universal Links + `appclips` AASA girişi, `@bacons/apple-targets` (deneysel, resmi Expo akışı değil), App Store Connect App Clip Experience, boyut sınırı | Hayır | Yüksek, riskli |
| 10 | Apple Wallet pass (teslim kodu, sertifika) | Kodu/sertifikayı Wallet'a ekle | Çevrimdışı kod, bildirim; bağış sertifikası için şık | Pass Type ID + imzalama sertifikası, sunucuda `.pkpass` üretimi; güncelleme için web servisi | Hayır (uygulama tarafı dev build; `.pkpass` Safari'den de eklenebilir) | Orta |
| 11 | Siri/Shortcuts | "Yakındaki askıda" kısayolu | Düşük | App Intents, native modül | Hayır | Yüksek |
| 12 | ATT | Gerekli değil; izleme yoksa istenmez | Gizlilik etiketini sade tutar | Reklam/izleme SDK'sı eklememek | n/a | 0 |

Kaynaklar: [Expo Widgets](https://docs.expo.dev/versions/v58.0.0/sdk/widgets/), [Expo blog: widgets & Live Activities](https://expo.dev/blog/ios-widgets-and-live-activities-in-expo), [expo-apple-targets](https://github.com/EvanBacon/expo-apple-targets), [Apple: Building a pass](https://developer.apple.com/documentation/walletpasses/building-a-pass), [Expo push kurulumu](https://docs.expo.dev/push-notifications/push-notifications-setup/).

Notlar ve belirsizlikler:
- iyzico ve PayTR'ın mobil uygulamada yerel Apple Pay (PassKit) desteği arama sonuçlarında doğrulanamadı. Pratik sonuç: sağlayıcı desteklemiyorsa Apple Pay'i web ödeme sayfası (3D Secure) üzerinden değil, ya sağlayıcı SDK'sı ya da başka bir ödeme altyapısıyla sunmak gerekir. İki sağlayıcının destek ekibine yazılı soru gönderilmeli.
- App Clip için Expo'nun resmi bir akışı bulunamadı; üçüncü taraf eklentisi "deneysel" olarak işaretli ([README](https://github.com/EvanBacon/expo-apple-targets)).
- Live Activity güncellemeleri uzaktan push ister; geri sayım yalnızca yerel zamanlayıcıyla da yürüyebilir (çıkarım).

## 4. Expo Go sınırları ve önerilen yol

### 4.1 Expo Go'da ne olmaz

| Konu | Expo Go | Not |
|---|---|---|
| Sign in with Apple | Çalışır (test için) | Kimlikler (user id vb.) bağımsız uygulamadakinden farklı gelir; gerçek doğrulama için dev build gerekir ([Expo](https://docs.expo.dev/versions/latest/sdk/apple-authentication/)). Production için `ios.usesAppleSignIn: true`. |
| Push bildirimleri | Dev build önerilir | Kurulum rehberi EAS development build ve ücretli Apple hesabı istiyor; Expo Go'da iOS push durumu doğrulanamadı ([Expo](https://docs.expo.dev/push-notifications/push-notifications-setup/)). |
| Apple Pay, Wallet, App Clip, Widget/Live Activity, özel native modül | Çalışmaz | Expo Go "oyun alanı" ve özel native modülleri desteklemez; `expo-widgets` Expo Go'da yok ([Expo Go](https://docs.expo.dev/get-started/expo-go/)). |
| Universal Links / Associated Domains | Çalışmaz | Kendi bundle id'n ve yetkin gerekir. |
| react-native-maps, expo-camera, konum | Genelde çalışır | Expo Go'ya dahil modüller; Google Maps anahtarı vb. özellikler dev build'de farklı olabilir (doğrulanmadı). |

### 4.2 Önerilen yol

1. **Apple Developer Program** (99 USD/yıl; Türkiye'deki TL fiyatı ve kurum hesabı için D-U-N-S gereksinimi doğrulanamadı). Bireysel hesapla başlanabilir, ama App Store'da satıcı adı kişi adın olur; şirket kurulacaksa kurum hesabı daha doğru.
2. **EAS Build ile development build** (`eas build --profile development --platform ios`, kayıtlı cihaz). Expo Go'dan çıkış; push, Universal Links, Sign in with Apple gerçek doğrulaması burada test edilir.
3. **TestFlight iç test**, ardından dış test (Apple'ın beta incelemesi gerekir). `eas build --profile production` + `eas submit`.
4. **App Store incelemesi:** Gizlilik etiketleri, hesap silme, demo hesap, review notları, ekran görüntüleri.

**EAS ücretsiz plan** (Expo fiyat sayfası): 15 iOS + 15 Android derleme, düşük öncelikli kuyruk, 45 dk build zaman aşımı, EAS Submit dahil, güncellemelerde 1.000 aylık aktif kullanıcı. Starter 19 USD/ay (yüksek öncelik, 45 USD kredi). Pilot için ücretsiz plan yeterli görünüyor; derleme hakkının aylık mı toplam mı olduğu sayfada belirtilmemiş ([Expo Pricing](https://expo.dev/pricing)).

**Gereksinimler:** Node 22 (Expo SDK 58), EAS hesabı, Apple Developer hesabı. Mac gerekmiyor (EAS bulutta derler); Linux'ta geliştirme sürdürülebilir, ancak iOS simülatörü yok, test fiziksel iPhone ile yapılır.

## Önerilen sıra

1. **Hukuki yapı + Apple stratejisi kararı** (avukat): "ön ödemeli ürün" çerçevesi (yol A) ve 2860 değerlendirmesi; gerekirse dernek/vakıf ortaklığı (yol B). Arayüz metinlerinde "bağış" dilini buna göre düzenle.
2. **Uygulama içi hesap silme** (+ Sign in with Apple token iptali) ve gizlilik politikası/etiketleri; konum ve kamera amaç metinlerini yaz.
3. **Apple Developer hesabını aç ve EAS development build'e geç** (Expo Go'dan çıkış); bundle id'yi sabitle.
4. **Gerçek push bildirimleri** (bağış kullanıldı, rezervasyon hatırlatma) + Universal Links `askida.app/q/<slug>`.
5. **iyzico/PayTR'dan yazılı Apple Pay/mobil SDK yanıtı al**, ödemeyi entegre et; ardından TestFlight (iç, sonra dış) ve App Review notlarıyla ilk gönderim.
6. **Sonraki sürümde:** Wallet pass (kod/sertifika), Live Activity (teslim kodu geri sayımı), widget; App Clip en sona (Universal Links ve gerçek kullanım verisi geldikten sonra). Haptics, erişilebilirlik ve koyu mod her sürümde ilerletilir.

## Kaynaklar

- [App Store Review Guidelines](https://developer.apple.com/app-store/review/guidelines/)
- [Apple: Building a pass (Wallet)](https://developer.apple.com/documentation/walletpasses/building-a-pass)
- [Apple: Wallet kimlik ve sertifika oluşturma](https://developer.apple.com/help/account/capabilities/create-wallet-identifiers-and-certificates/)
- [Expo Go](https://docs.expo.dev/get-started/expo-go/)
- [Expo: Sign in with Apple](https://docs.expo.dev/versions/latest/sdk/apple-authentication/)
- [Expo: Push bildirimleri genel bakış](https://docs.expo.dev/push-notifications/overview/)
- [Expo: Push kurulumu](https://docs.expo.dev/push-notifications/push-notifications-setup/)
- [Expo: Widgets (SDK 58)](https://docs.expo.dev/versions/v58.0.0/sdk/widgets/)
- [Expo blog: iOS widgets ve Live Activities](https://expo.dev/blog/ios-widgets-and-live-activities-in-expo)
- [Expo fiyatlandırma (EAS)](https://expo.dev/pricing)
- [expo-apple-targets (App Clip/Widget hedefleri)](https://github.com/EvanBacon/expo-apple-targets)
- [2860 sayılı Yardım Toplama Kanunu (Lexpera)](https://www.lexpera.com.tr/mevzuat/kanunlar/ka801y1983n18088k2860/10)
- [Yardım Toplama Esas ve Usulleri](https://www.alomaliye.com/2021/11/10/yardim-toplama-esas-ve-usulleri-10-11-2021/)
- [TÜSEV: Yardım toplama bilgi notu](https://tusev.org.tr/wp-content/uploads/2024/02/YardimToplamaBilgiNotu_Ulusal.pdf)
- [TÜSEV: 2860 taslak değerlendirmesi](https://tusev.org.tr/wp-content/uploads/2024/09/TUSEV_EK3_-2860-sayili-Kanun-Taslagi-Hakkinda-Gorus-ve-Degerlendirme-2.pdf)
- [Türkiye Gazetesi: Ekmekcell](https://www.turkiyegazetesi.com.tr/yasam/askida-ekmek-dijitallesti-ekmekcell-sayesinde-81-ilde-tek-dokunusla-yardim-1060907)
- [Too Good To Go, App Store sayfası](https://apps.apple.com/app/1060683933)
