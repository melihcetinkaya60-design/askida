# Güncellemeler

Projede yapılan her değişiklik en yeni üstte olacak şekilde buraya yazılır. Saatler İstanbul saatidir.

## 3 Aralık 2026

### 15:30 · E-posta doğrulama ve e-postayla kod
- Kayıt iki adımlı: 1/2 telefon (SMS kodu), 2/2 e-posta (e-posta kodu); ikisi doğrulanmadan hesap açılmaz, yarım kalan kayıt girişte eksik adımdan devam eder.
- İki adımlı girişte kod kanalı seçilebiliyor (Ayarlar → Güvenlik: SMS / E-posta); kod ekranında "Kodu e-postayla / SMS ile gönder" (yalnızca doğrulanmış kanala).
- E-posta değiştirme: yeni adrese kod gider, doğrulanınca değişir; başka hesabın adresi reddedilir. Eski hesaplar "E-postanı doğrula" ile doğrulayabilir; Apple/Google e-postaları doğrulanmış sayılır.
- Sahte e-posta sağlayıcı (geliştirme); production'da gerçek sağlayıcı zorunlu. API'de 85 otomatik test; tünel üzerinden 2 adımlı kayıt uçtan uca test edildi.

### 14:55 · SMS ile hesap doğrulama ve iki adımlı giriş (2FA)
Tasarım: [docs/ozellikler/iki-adimli-dogrulama-spec.md](ozellikler/iki-adimli-dogrulama-spec.md).
- **Kayıt:** e-posta/şifre ile bağışçı ve işletme kaydında telefon zorunlu; hesap SMS koduyla doğrulanmadan açılmaz.
- **Giriş:** şifre doğruysa SMS kodu istenir (yeni hesaplarda varsayılan açık); telefonla, Apple/Google ile ve demo panelinden girişte ek adım yok.
- **Mobil ve web:** 6 kutulu kod ekranı (iPhone'da SMS'ten otomatik doldurma), 60 sn geri sayımlı tekrar gönder, geliştirme modunda kod ekranda; Ayarlar → Güvenlik / Hesabım → Güvenlik: telefon durumu ve 2FA aç/kapat (kapatmak için de kod).
- **Güvenlik:** kod 5 dk geçerli, tek kullanımlık, 5 hatalı denemede kilit, 60 sn yeniden gönderme beklemesi, telefon başına saatte 5 SMS; yanlış şifrede SMS gönderilmez; telefon her yerde maskeli. API'de 72 otomatik test.
- Gerçek SMS için sağlayıcı hesabı (Netgsm, İleti Merkezi vb.) gerekiyor; şimdilik geliştirme modu.
- Tünel adresi Expo yeniden başlayınca değişebiliyor; güncel QR: `docs/ios/expo-go-tunel-qr.png`.

### 10:20 · Expo tüneli: uygulama her ağda çalışıyor
- Expo artık tünel modunda (`@expo/ngrok`); telefon bilgisayara internet üzerinden ulaşıyor, aynı Wi-Fi gerekmiyor. Adres: `exp://c-melihcetinkaya-fyoj0d-mx77re0xkmfuzn62.on.expo.app` (QR: `docs/ios/expo-go-tunel-qr.png`).
- API de aynı tünelden geçiyor: Metro'ya yalnızca geliştirmede çalışan `/api/*` yönlendirmesi eklendi; uygulama API adresini yüklendiği sunucudan kendisi buluyor (`EXPO_PUBLIC_API_URL=auto`).
- Not: tünel açıkken geliştirme API'si (demo girişleri dahil) bu adresi bilen herkese açık; yalnızca yerel demo verisi var. README'de "Tünel ile çalıştırma".

### 10:10 · Ana sayfa başlangıç paneline dönüştü
- İşletme kartları ana sayfadan kaldırıldı; yeni **"Yakınımdaki askılar"** ekranına taşındı (filtreler, liste/harita, pin seçimi, ihtiyaç sahibi davranışları aynen).
- Ana sayfa: selamlama ve etki satırı, "Yakınımdaki askılar" özet kartı (nokta, şu an açık, son saat, askı sayıları) ve "Askıları gör →", kategori kutucukları (Yemek, Fırın, Giyim, Son saat indirimli, Şu an açık, Harita — her biri listeyi o filtreyle açar), role göre kısayollar (QR okut, Bağışlarım, İşletme modu, Yönetim).

## 1 Aralık 2026

### 15:35 · Haritada dükkan seçimi ve konum seçici
- Haritada pine dokununca dükkan seçiliyor: pin büyüyüp vurgulanıyor, harita ortalıyor, alttan kart açılıyor (durum, adet, mesafe, kapanış; "Detay" ve "Yol tarifi"). Boş haritaya dokununca seçim kalkıyor; liste ↔ harita geçişinde seçim korunuyor.
- İşletme kaydında ve "İşletme bilgileri"nde haritadan konum seçme (ortadaki iğneye göre haritayı kaydır, "Konumumu kullan").
- API: işletme sahibi konumunu güncelleyebiliyor (kasiyer 403 — kontrol edildi).

### 14:55 · Mobil ana sayfa sadeleştirildi
- QR okut ve hesap düğmeleri üst çubuğa taşındı.
- Üstte yalnızca "Merhaba {ad}" ve tek satırlık etki ("Bu ay N kişiye ulaştı →"; ihtiyaç sahibinde kalan hak).
- Tek satır yapışkan filtre: Tümü · Yemek · Fırın · Giyim · Filtre (diyet etiketleri, şu an açık, son saat indirimli, liste/harita alt pencerede).
- "Yakınındaki askılar · N" başlığı ve kartlar hemen başlıyor; kartlar biraz sıkılaştırıldı; alt ortada yüzen "Harita" / "Liste" düğmesi.
- Mahalle hedef çubukları ve uzun açıklama ana sayfadan çıktı (Bağışlarım'da duruyor); "Nasıl çalışır?" Ayarlar → Hakkında'da.
- Ağ notu: iş yeri Wi-Fi'ı (VOLLY.TECH) cihazları birbirinden ayırdığı için Expo Go bağlanamıyordu; bilgisayar telefonun hotspot'una bağlanarak çözüldü (yeni adres 172.20.10.11).

### 11:40 · Üst çubuk dokunuşları engelliyordu
- iPhone'da üstteki "Askıda" çubuğu sayfanın ilk satırının (Ayarlar ⚙︎ dahil) üstüne biniyordu. Üst çubuk opak yapıldı, içerik altına itildi, geri düğmesi "Askıda" yerine "Geri"/ok.
- Ayarlar ⚙︎ artık Hesabım'ın üst çubuğunda (44 pt dokunma alanı) ve sayfanın içinde de "Ayarlar" satırı var; ana sayfadaki üst düğmelerin dokunma alanı büyütüldü; animasyon katmanı dokunuşları engellemiyor.

### 11:25 · Ayarlar ve rol bazlı Hesabım (admin paneli dahil)
Tasarım: [docs/ozellikler/ayarlar-hesabim-spec.md](ozellikler/ayarlar-hesabim-spec.md).
- **Ayarlar (Hesabım → ⚙︎):** Hesap (ad, şifre değiştir, bağlı giriş yöntemleri), Bildirimler, Görünüm, Gizlilik ve izinler (konum/kamera izni durumu, hikâye paylaşımı varsayılanı, Verilerimi indir — KVKK), Uygulama (karşılamayı tekrar göster, önbelleği temizle, demo paneli), Hakkında (sürüm, yasal sayfalar, destek, GitHub), Oturum (çıkış, hesabı sil).
- **Hesabım role göre:** bağışçı, ihtiyaç sahibi, kurumsal, işletme sahibi (işletme bilgileri ve saatleri, kasiyer ekle/kaldır), kasiyer, **admin**.
- **Admin paneli (mobil):** platform özeti, onay bekleyen işletmeleri onayla/sebeple reddet, işletmeyi pasife al, kurumsal başvurular; işletme sahibine bildirim; her admin işlemi denetim kaydına yazılır. Yol haritasındaki "admin onay ekranı" maddesi kapandı.
- **Güvenlik:** admin ve işletme sahibi yetkileri her istekte veritabanından kontrol ediliyor (yetki testleri: bağışçı ve kasiyer admin uçlarına 403); "Verilerimi indir" yalnızca kişinin kendi verisini içerir; şifre değiştirme 15 dakikada 5 denemeyle sınırlı.
- Demo paneline 7. rol: Yönetici; demo verisine 1 onay bekleyen işletme ve 2 kurumsal başvuru. API'de 54 otomatik test.

### 10:55 · Her açılışta, girişte ve çıkışta animasyon
- Her açılışta ~1,6 sn marka animasyonu (turuncu zemin, askı ve kalp yerine oturur, "Askıda" ve "Birini de doyur, birini de giydir."); dokununca geçilir.
- Her girişte (e-posta, SMS, Apple/Google, işletme kaydı, demo rol değişimi) "Hoş geldin, {ad}" ekranı; çıkışta "Görüşmek üzere".
- Tek merkezden (oturum sağlayıcısı) çalışır; "Hareketi azalt" açıksa kısa geçiş. 3 sayfalık karşılama yine yalnızca bir kez.

## 30 Kasım 2026

### 13:40 · Animasyonlu karşılama düzeltmesi
- Eski karşılamayı görmüş telefonlarda yeni animasyonlu karşılama çıkmıyordu (görüldü bilgisi kayıtlıydı). Anahtar yenilendi; herkes yeni karşılamayı bir kez görür.
- Hesabım ve Demo panelinde "Karşılamayı tekrar göster".
- Telefonda "Hareketi azalt" açıksa ilk sayfada bunu söyleyen not.

### 13:30 · Mobil P2/P3 + animasyonlu giriş
Tasarım: [docs/ozellikler/mobil-p2-p3-spec.md](ozellikler/mobil-p2-p3-spec.md).
- **Animasyonlu karşılama ve giriş:** kaydırmalı sayfalar, animasyonlu sayfa noktaları, sırayla beliren başlıklar, arka planda yavaş hareket eden şekiller, basma efekti ve hafif titreşim; "Hareketi azalt" açıksa animasyon yok; büyük yazıda metin kaydırılabilir.
- **Erişilebilirlik (Hesabım → Görünüm):** büyük yazı (×1.25), yüksek kontrast, sade mod (büyük butonlu basit liste).
- **Bildirim ayarları:** türlere göre aç/kapat, sessiz saatler (kaydediliyor), günlük özet ("Bugün N askın ulaştı").
- **Oyunlaştırma:** 7 rozet (Rozetlerim), ilçe aylık hedefleri ilerleme çubuğu; sıralama tablosu yok.
- **Bağışlarım:** paylaşılabilir aylık özet kartı ve mahalle haritası.
- **İşletme modu:** QR ya da 6 haneli kodla düşme, kodsuz düşme, günün özeti, yanıt puanı (ayırmaların teslim oranı), fotoğraflı 4 adımlı fazla ürün sihirbazı, ilan iptali, gün sonu özeti.
- **Güvenlik:** fotoğraf yükleme yalnızca işletme hesaplarına, en fazla 2 MB, yalnızca gerçek JPEG/PNG (dosya imzası kontrolü), rastgele dosya adı, dizin listeleme ve yol atlama engelli.
- **API:** 45 otomatik test; demo verisine hedefler, ayırmalar ve rozetler eklendi (`seed:demo`).

### 12:45 · Mobil demo: çeşitlilik ve P1 iyileştirmeleri
Tasarım: [docs/ozellikler/mobil-demo-spec.md](ozellikler/mobil-demo-spec.md) (kaynak: "Askıda mobil demo planı" araştırması).
- **Demo verisi** (`pnpm --filter @askida/api seed:demo`, yalnızca geliştirme): Beyoğlu ve Fatih'te 12 işletme (lokanta, çorbacı, fırın, kafe, pideci, büfe, giyim, çocuk giyim, ayakkabıcı); dolu, az kaldı, tükendi, kapalı, son saat indirimli, iptal edilmiş ve yeni durumları; diyet etiketleri ve beden bilgisi; 6 rol (Elif, Can, Ayşe teyze, Mert, Hacı Lokantası, kurumsal); 60 günlük ~300 bağış ve ~390 kullanım; tutarlılık kontrolü 0 hata.
- **Demo paneli:** Hesabım ve giriş ekranında, roller arasında tek dokunuşla geçiş ve demo saatini ileri alma (+30 dk / +1 sa / +3 sa). Demo uçları yalnızca `DEMO_MODE=true` ve production dışında açık.
- **İhtiyaç sahibi akışı:** "Senin için 30 dk ayrıldı" (6 haneli kod, geri sayım, kasada kodla teslim), kalan günlük hak, kota doldu ekranı, stok yoksa en yakın alternatifler; Ayşe teyze için kayıtsız QR kart ekranı.
- **Mobil ekranlar:** ilk açılış karşılama (3 ekran), yeni ana sayfa (selamlama, kişisel etki satırı, tür ve diyet filtreleri, durum rozetli kartlar), renkli harita pinleri ve alttan açılan kart, işletme detayı (canlı stok, geri sayım, yol tarifi, şeffaflık satırı, iptal edilen ilan + alternatifler), hızlı bağış tutarları ve paylaşılabilir onay ekranı, boş/hata durumları.
- **Ürün kararı:** tükenmiş ya da kapalı işletmeye bağış yapılabilir ("ilk bırakan sen ol"); ihtiyaç sahibi orada ayırma yapamaz, alternatiflere yönlendirilir.
- **API:** işletme türü, durum, kapanış saati, ayırmalar düşülmüş stok; `/holds`, `/me/quota`, `/me/impact-summary`, `/businesses/:id/alternatives`, ilan iptali; 26 otomatik test.

### 11:58 · Node 24 ve context-mode eklentisi
- Kullanıcı Node 24'ü (varsayılan) ve Claude Code için context-mode eklentisini kurdu (araç çıktısını sohbet bağlamının dışında tutar; veriler `~/.context-mode`'da yerel).
- Proje Node 24 ile kontrol edildi: API testleri 14/14, web ve mobil tip kontrolü temiz, API, Expo ve web sunucuları çalışıyor. `.nvmrc` 24'e güncellendi.

### 11:48 · Uygulama iPhone'da (Expo Go) açıldı
- iOS Expo Go artık Expo hesabıyla giriş istiyor: bilgisayarda `npx expo login` (hesap: melihcetinkaya) ve telefonda Expo Go'da aynı hesapla giriş yapıldı; uygulama telefonda açıldı.
- Türkçe karakterli klasör yolu için kısayol: `~/askida` → `~/Masaüstü/askıda`.

### 11:32 · GitHub deposu herkese açık
- Depo kullanıcının isteğiyle herkese açık yapıldı: https://github.com/melihcetinkaya60-design/askida
- Açmadan önce tüm geçmiş tarandı (şifre/anahtar/.env yok); commit'lerdeki kişisel e-posta GitHub'ın gizli adresiyle (`…@users.noreply.github.com`) değiştirildi, bu depoda yeni commit'ler de bu adresle yazılıyor. Eski hâlin yerel yedeği: `yedek-eski-eposta` dalı (yalnızca bilgisayarda, GitHub'a gönderilmedi).

### 11:27 · Proje GitHub'da
- Depo: https://github.com/melihcetinkaya60-design/askida
- Gizli anahtarlar (`.env`), `node_modules`, derleme çıktıları `.gitignore` ile dışarıda; izlenen dosyalarda gizli anahtar yok (kontrol edildi).
- GitHub CLI (`gh`) resmi sürümden kuruldu (`~/.local/bin/gh`), kullanıcı onayıyla giriş yapıldı. Bundan sonraki commit'ler `git push` ile depoya gönderilir.

## 27 Kasım 2026

### 18:10 · "Şu an askıda" sayısı ikiye ayrıldı
- Anasayfa sayacı, Şeffaflık sayfası, işletme kartları, QR sayfası, harita ve mobil ekranlar: "X askı bırakıldı · Y ulaştı" ve altında "Şu an askıda: N bağıştan · M esnafın eklediği" (esnaf ürünü yoksa ikinci kısım gösterilmez).
- API: `/public/stats` ve işletme istatistiklerine `nowDonatedUnits` / `nowSurplusUnits`.
- Expo sunucusu yeniden başlatıldı (emülatörü kullanıcı açacak).

### 15:40 · Web iyileştirmeleri (15 madde)
Tasarım: [docs/ozellikler/web-iyilestirmeleri-spec.md](ozellikler/web-iyilestirmeleri-spec.md).
- **Yasal ve temel:** KVKK aydınlatma metni, gizlilik politikası, kullanım şartları, çerez politikası (taslak, hukukçu onayı gerekli; şirket bilgileri yer tutucu), çerez bildirimi bandı, özel 404 ve hata sayfaları, şablon görselleri temizlendi, Askıda ikonu (favicon, apple-icon).
- **Paylaşım ve arama:** site geneli ve işletme sayfalarına özel paylaşım görselleri (WhatsApp/Instagram önizlemesi), sitemap.xml, robots.txt, SSS için yapılandırılmış veri.
- **Yeni sayfalar:** İşletmeler için, Nasıl çalışır (bağışçı / işletme / ihtiyaç sahibi), SSS, Şeffaflık, Etki haritası (ilçe bazında), Esnaf vitrini (Altın/Gümüş/Bronz Askı rozetleri), Kurumsal (başvuru formu), Aylık etki raporu (yazdırılabilir).
- **Anasayfa:** canlı etki sayacı, son anonim hikâyeler, ayın öne çıkan esnafı.
- **Bağış noktaları:** "Şu an açık", "Son saat indirimli", "Bana en yakın" filtreleri; kartlarda açık/kapalı rozeti; panelde çalışma saatleri düzenleyici (işletme sahibi).
- **Paylaşım kartları:** sertifika ve etki için Instagram hikâyesi boyutunda (1080×1920) görsel, telefonda doğrudan paylaşım.
- **Gizlilik:** hikâyeler yalnızca bağışçı izin verirse (varsayılan kapalı), en az 2 saat gecikmeli ve zaman yuvarlanmış ("bu sabah", "dün akşam"); kurumsal başvurularda IP yalnızca özet olarak saklanır.
- **Erişilebilirlik:** "İçeriğe geç" bağlantısı, görünür odak halkası, renk kontrastı AA (küçük yazılarda koyu turuncu), mobil menü.
- **API:** `/public/stats`, `/public/impact-map`, `/public/stories`, `/public/top-businesses`, `PATCH /panel/business`, `/corporate-inquiries`, `/me/report`; 14 otomatik test geçiyor; `pnpm --filter @askida/api check:consistency` veri tutarlılık kontrolü.

## 26 Kasım 2026

### 17:35 · Alan adı araştırması
- `docs/alan-adi.md`: 15+ alan adının müsaitlik durumu (RDAP ve TRABIS ile kesin doğrulandı), sahip/bitiş bilgileri, TL fiyatlar (Porkbun kesin; Türk firmaları tahmini, kampanyalı ilk yıl) ve önerilen paket.
- Müsait: askidaya.com, askidaya.com.tr, askidabirak.com, askidabirak.com.tr, askidaplatform.com, dijitalaskida.com, askidaapp.com.tr, askida.web.tr, askidaapp.tr.
- Dolu: askida.com, .app, .org, .net, .tr, .com.tr (bir "Askıda Fatura" projesi var), askidavar.com, askidaapp.com, askıda.com.
- Not: kodda ve dokümanlarda geçen `askida.app` başkasına ait; alan adı seçilince sertifika, inceleme notları ve Universal Links adresleri güncellenecek.

### 17:25 · iOS hazırlıkları (yayına gönderilmedi, hazır bekliyor)
- **Expo Go pilotu:** API, Expo ve web arka plan servisi olarak çalışıyor (`systemctl --user status askida-api askida-metro askida-web`; bilgisayar yeniden başlayınca yeniden başlatılmalı). iPhone'dan bağlanmak için `docs/ios/expo-go-baglanti-qr.png`.
- **Araştırma:** `docs/ios-arastirma.md` — App Store kuralları (3.2.2 bağış riski, 3.1.3(e) fiziksel ürün), 2860 sayılı Kanun, iOS iyileştirmeleri, Expo Go sınırları, TestFlight yolu.
- **Uygulama yapılandırması:** paket kimliği `app.askida`, Türkçe konum/kamera izin metinleri (yalnızca kullanım sırasında konum), Apple ile giriş ayarı, yeni Askıda ikonu (turuncu zemin, beyaz askı ve kalp) ve açılış ekranı, `eas.json` derleme profilleri (development/preview/production), `expo-dev-client`.
- **iOS ödeme dili:** iOS'ta "bağış" yerine "Askıya porsiyon/ürün al", "{tutar} öde, askıya bırak", "Askılarım", "Satın alma makbuzu".
- **Hesap silme (Apple zorunluluğu):** web ve mobilde "Hesabımı sil" (SİL yazarak onay). Ödeme kayıtları anonimleştirilir, sertifikalar iptal edilir. İşletme hesapları destek üzerinden silinir. Apple jetonu iptali için yer hazır (gerçek Apple girişi açılınca).
- **Güvenlik:** silinmiş hesabın eski oturumu artık geçersiz; işletme yetkisi her istekte veritabanından kontrol ediliyor.
- **Mağaza dokümanları (`docs/ios/`):** App Store metinleri (TR + EN), gizlilik etiketi ve gizlilik politikası taslağı, Apple inceleme notları, adım adım TestFlight kontrol listesi.
- **Yol haritası:** iOS pilot sonrası (Wallet kartı, kilit ekranı geri sayımı, widget, App Clip, gerçek push, Universal Links, Apple Pay).

### 16:58 · Dokümanlar proje klasöründe
- Rakip analizi raporu `docs/rakip-analizi.md` olarak kaydedildi (hangi maddenin yapıldığı işaretli).
- `docs/KOD-DOKUMU.md`: her commit'te değişen dosyaların dökümü; `scripts/kod-dokumu.sh` ile her commit'ten sonra yenilenir.
- Tüm dokümanlar `~/Masaüstü/askıda/docs/` altında: GUNCELLEMELER.md, KOD-DOKUMU.md, rakip-analizi.md, ozellikler/, proje-ozeti.md, yol-haritasi.md.

### 17:10 · Şeffaflık ve takip özellikleri
Rakip raporunun 1, 2, 4, 5 ve 7. eksikleri ile "Bağışım nerede", şeffaflık sayacı ve gönüllülük sertifikası önerileri. Tasarım: [docs/ozellikler/seffaflik-ve-takip-spec.md](ozellikler/seffaflik-ve-takip-spec.md).
- **Bağışım nerede:** kasiyer bağış bakiyesinden düştüğünde en eski bağış kullanılır (FIFO) ve bağışçıya uygulama içi bildirim gider ("Bıraktığın 1 porsiyon bugün 17:02'de Fatih'te bir kişiye ulaştı."). Bağışlarım sayfası/ekranı: durum (Askıda / Kısmen kullanıldı / Ulaştı / Aktarıldı), zaman çizelgesi. İhtiyaç sahibi hakkında hiçbir bilgi gösterilmez.
- **Komisyon şeffaflığı:** bağış ekranında "₺120,00 bağışın ₺112,80 tutarı doğrudan işletmeye gider; ₺7,20 (%6) platformun işletim gideridir." İşletme ve kapı QR sayfasında herkese açık sayaç: bırakılan, ulaşan, şu an askıda (porsiyon/giyim ayrı).
- **Belgeler:** her bağış için yazdırılabilir makbuz; doğrulama kodlu ve QR'lı Gönüllülük Sertifikası, herkese açık `/sertifika/[kod]` sayfası. (Kurumsal aylık rapor pilot sonrasına.)
- **Son saat iki aşamalı akış:** işletmenin fazla ürünü önce ücretsiz askıda; seçtiği süre kala (30/60/90/120 dk) indirimli satışa geçer. Müşteri rezerve eder, 6 haneli teslim koduyla alır; panelde "Son saat satışları" ve günlük indirimli satış geliri. Harita ve listelerde "Ücretsiz askıda" / "Son saat indirimli" rozetleri.
- **Bakiye havuzu:** 30 gün kullanılmayan bakiye, bağışçının izniyle (varsayılan açık) aynı kategoride 3 km içindeki en yoğun işletmeye aktarılır; bağışçı ve iki işletme bilgilendirilir. `pnpm --filter @askida/api pool:run [--dry-run]`.
- **Testler:** `pnpm --filter @askida/api test` (havuz kuralları, Türkçe ekler) 6/6 geçiyor.
- **Türkçe:** ilçe ekleri ("Fatih'te", "Beyoğlu'da") ve sayı ekleri ("2'si", "3'ü", "40'ı") kurala bağlandı.
- **İnceleme sonucu düzeltmeler:** rezervasyon–işletme veritabanı bağlantısı sıkılaştırıldı; bağış komisyonu cümlesi eksiz yazıldı.

### 16:58 · Dokümanlar proje klasöründe
- Rakip analizi raporu `docs/rakip-analizi.md` olarak kaydedildi (hangi maddenin yapıldığı işaretli).
- `docs/KOD-DOKUMU.md`: her commit'te değişen dosyaların dökümü; `scripts/kod-dokumu.sh` ile her commit'ten sonra yenilenir.
- Tüm dokümanlar `~/Masaüstü/askıda/docs/` altında: GUNCELLEMELER.md, KOD-DOKUMU.md, rakip-analizi.md, ozellikler/, proje-ozeti.md, yol-haritasi.md.

### Sürüyor: Şeffaflık ve güven özellikleri
Rakip raporunun (Askıda: Benzer uygulamalar ve farklılaşma önerileri) 1, 2, 4, 5 ve 7. eksikleri ile "Bağışım nerede", şeffaflık sayacı ve gönüllülük sertifikası önerileri. Tasarım: [docs/ozellikler/seffaflik-ve-takip-spec.md](ozellikler/seffaflik-ve-takip-spec.md).

### 16:44 · Web giriş ve kayıt
- Web'de `/giris` sayfaları: bağışçı için e-posta + şifre, telefonla SMS kodu, Apple ve Google ile devam et; işletme için giriş ve "İşletmemi kaydet" formu; `/hesabim` sayfası.
- İşletme paneli ortak girişe geçti; giriş yapmamış kişi giriş sayfasına, giriş sonrası panele yönlendiriliyor. Bağışçı hesabı panele giremiyor. Onay bekleyen işletmeye sarı uyarı.
- Bağış formu, giriş yapılmışsa bağışı hesaba bağlıyor.
- Yol haritasına: web oturumunun httpOnly çereze taşınması.

### 16:39 · Mobil giriş ve kayıt + backend
- API: `/auth/otp/request`, `/auth/otp/verify` (SMS kodu, 5 dk geçerli, 60 sn bekleme, saatte 5 istek, 5 hatalı denemede kilit), `/auth/social` (Apple/Google), `/auth/business/register` (vergi no doğrulaması, yeni işletme onay bekler).
- Geliştirme modu: SMS kodu ekranda gösterilir, Apple/Google test e-postasıyla çalışır (`SMS_PROVIDER=mock`, `SOCIAL_AUTH_MODE=mock`; production bunları reddeder).
- Güvenlik düzeltmesi: sosyal giriş işletme/kasiyer hesaplarına bağlanamaz (inceleme sırasında bulunan hesap ele geçirme açığı kapatıldı).
- Mobil: rol seçimi, kullanıcı girişi (E-posta/Telefon sekmeleri, Apple yalnızca iPhone'da), işletme girişi ve kayıt formu, Hesabım ekranı; oturum güvenli depoda (expo-secure-store).

### 16:03 · Harita ve QR
- Web `/noktalar` sayfasında Liste/Harita (Leaflet + OpenStreetMap).
- Mobil "Yakınımda" ekranında Liste/Harita (react-native-maps).
- Mobil "QR okut" ekranı (expo-camera): kapıdaki QR'dan işletme sayfasına.
- İşletme panelinde yazdırılabilir QR sticker.

### 15:55 · Mobil "Yakınımda"
- Konuma göre mesafe (konum gelmezse 5 sn sonra mesafesiz liste), Tümü/Yemek/Giyim filtreleri, askıdaki ürünler ve son saatleri.
- "GİYİM" gibi Türkçe büyük harfler düzeltildi.
- README'ye Linux kurulum adımları; yol haritası ve proje özetine sunumdaki (pitch deck) maddeler.

### 15:45 · "Askıya ekle" ve Linux kurulumu
- İşletme kendi fazla ürününü adet ve son saatle askıya ekleyebiliyor; kasiyer belirli üründen ya da bağış bakiyesinden düşüyor.
- Node 22 kuruldu (Expo SDK 58 için), disk için npm/pnpm önbellekleri temizlendi; mobil `.env` bilgisayarın yerel IP'sine ayarlandı.

### 15:17 · Başlangıç yapısı
- pnpm monorepo: `apps/api` (Fastify + Prisma + PostgreSQL), `apps/web` (Next.js), `apps/mobile` (Expo), `packages/shared` (ortak şemalar).
- Bağış (idempotency anahtarıyla çift kayıt yok), kasiyerin "Askıdan 1 düş" işlemi (bakiye asla eksiye düşmez), ihtiyaç sahibi için günde 1 hak (T.C. no yalnızca HMAC özeti olarak), %6 komisyon.
- Docker'da PostgreSQL (port 5433), 5 demo işletme.
