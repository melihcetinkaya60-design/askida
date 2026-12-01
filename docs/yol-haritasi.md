# Yol haritası

İş planındaki Aşama 1 (pilot: Beyoğlu + Fatih, 30–50 işletme) için gereken teknik işler.

## Canlıya almadan önce şart olanlar

- [ ] **Gerçek ödeme:** İyzico veya PayTR alt üye işyeri (marketplace) entegrasyonu. Bağış PENDING
      oluşturulur, sağlayıcının ödeme sayfasına yönlendirilir, webhook gelince PAID olur ve bakiye artar.
      Webhook imzası doğrulanmalı, aynı webhook iki kez gelirse bakiye iki kez artmamalı.
      (Sağlayıcı hesabı ve şirket/vergi kaydı gerekir.)
- [ ] **İhtiyaç sahibi kimlik doğrulaması:** e-Devlet / NVİ entegrasyonu. Şu an T.C. no'yu bilen
      herkes o kişinin kodunu alabilir.
- [ ] **İşletme kaydı akışı:** vergi no ile başvuru, admin onayı, kasiyer davet etme (hedef: 5–10 dk).
- [ ] **KVKK:** aydınlatma metni, açık rıza, veri saklama süreleri, silme talebi akışı.
- [ ] **Hosting:** API + PostgreSQL için sunucu (iş planı: ~2.500–3.000 TL/ay). Türkiye'de veri
      tutma gereksinimi göz önüne alınmalı.
- [ ] **Gizli anahtarlar:** `JWT_SECRET`, `TC_HASH_SECRET` sunucu ortamında ayrı ve güçlü olmalı.
      `TC_HASH_SECRET` değişirse mevcut ihtiyaç sahibi kayıtları eşleşmez.
- [ ] Hız sınırlama (login, beneficiaries, donations, **SMS kodu isteği için IP başına sınır** — SMS pompalama saldırısına karşı), refresh token.
- [ ] Gerçek giriş sağlayıcıları: SMS (Netgsm/İleti Merkezi vb.), Apple ile giriş (Apple Developer, yıllık 99 $), Google ile giriş (Google Cloud OAuth istemcisi). Geliştirme modu `SMS_PROVIDER=mock`, `SOCIAL_AUTH_MODE=mock`; production bunları reddeder.
- [x] Yeni işletme başvuruları için admin onay ekranı (mobilde, 1 Aralık 2026). Web'de admin sayfası henüz yok.
- [ ] Web oturumu: jeton şu an localStorage'da; canlıdan önce Next route handler üzerinden httpOnly çereze taşınmalı (XSS riskine karşı).

## Ürün özellikleri

- [ ] Harita görünümü (web: Leaflet + OpenStreetMap, mobil: react-native-maps); konuma göre sıralama mobilde "Yakınımda" ekranında var
- [ ] Mobilde QR okutma (expo-camera) → `/q/<slug>` içeriği
- [ ] Mobilde bağışçı girişi, bağış geçmişi, rozetler / teşekkür bildirimi (gamification)
- [ ] Mobilde ihtiyaç sahibi modu: tek seferlik kayıt ve kasiyere gösterilecek kod
- [ ] Kasada işletmenin müşteri adına bağış girmesi (dijital okuryazarlığı düşük bağışçılar)
- [ ] Bağışçıya şeffaflık: "bağışın kullanıldı" bildirimi
- [ ] Admin paneli: işletme onayı, komisyon raporu, kötüye kullanım takibi
- [ ] Basılacak QR sticker / rozet üretimi (işletme başına `qrSlug`)
- [ ] Ödeme ekranında kredi kartı + havale/EFT seçenekleri
- [ ] Alan adı: askida.app
- [ ] İşletme referans programı (getirilen işletmenin bağışlarından %1 ek komisyon)
- [ ] **Premium işletme üyeliği: 99 TL/ay** (Yıl 2)
- [ ] **Kurumsal CSR bağış paketi + raporlama** (Yıl 3)

## Hedefler (sunumdan)

- Q1 2026: MVP + 5 pilot işletme
- Q2 2026: 20 işletme
- Q3 2026: 500 bağışçı, başabaş
- Q1 2027: 5.000 kullanıcı

**Finansman notu:** 250.000 TL hibe/yatırım hedefi; başvurulacak kaynaklar: TÜBİTAK 2209-A,
İNOTEK/Teknopark, KOSGEB.

## iOS — pilot sonrası

Önkoşul: Apple Developer hesabı, EAS development build (Expo Go'da çalışmaz). Ayrıntı: [ios-arastirma.md](ios-arastirma.md), [ios/testflight-kontrol-listesi.md](ios/testflight-kontrol-listesi.md).

- [ ] **Gerçek push bildirimleri** (expo-notifications + APNs): "Ürünün ulaştı" ve rezervasyon hatırlatması şeffaflığın asıl geri bildirim kanalı; şimdi yalnızca uygulama içi liste var.
- [ ] **Universal Links** (`askida.app/q/<slug>`, apple-app-site-association): kapıdaki QR uygulama kuruluysa uygulamayı açar; App Clip'in de önkoşulu.
- [ ] **Apple Wallet pass** (teslim kodu ve sertifika): kod çevrimdışı ve kilit ekranından erişilir, sertifika paylaşılabilir.
- [ ] **Live Activity / kilit ekranı geri sayımı** (son saat rezervasyonu): teslim kodu ve kalan süre hep görünür, dönüşümü artırır.
- [ ] **Ana ekran widget'ı** ("Yakınımda X askıda"): tekrar kullanım ve görünürlük.
- [ ] **Apple Pay:** tek dokunuşla ödeme, dönüşüm; iyzico/PayTR desteği yazılı teyit istiyor.
- [ ] **App Clip** (kapı QR'ı, en son): kurulumsuz bırakma akışı en güçlüsü ama Expo'da resmi yolu yok, riskli; Universal Links ve gerçek kullanım verisi sonrası.

## Teknik

- [ ] API testleri (bakiye eşzamanlılığı, kota, idempotency)
- [ ] CI (GitHub Actions): typecheck + test + web build
- [ ] Mobil derleme ve mağaza yayını (EAS Build; Apple/Google geliştirici hesapları gerekir). iOS adımları: [ios/testflight-kontrol-listesi.md](ios/testflight-kontrol-listesi.md)
