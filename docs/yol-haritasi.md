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
- [ ] Hız sınırlama (login, beneficiaries, donations), refresh token.

## Ürün özellikleri

- [ ] Harita görünümü (web: Leaflet + OpenStreetMap, mobil: react-native-maps) ve konuma göre sıralama
- [ ] Mobilde QR okutma (expo-camera) → `/q/<slug>` içeriği
- [ ] Mobilde bağışçı girişi, bağış geçmişi, rozetler / teşekkür bildirimi (gamification)
- [ ] Mobilde ihtiyaç sahibi modu: tek seferlik kayıt ve kasiyere gösterilecek kod
- [ ] Kasada işletmenin müşteri adına bağış girmesi (dijital okuryazarlığı düşük bağışçılar)
- [ ] Bağışçıya şeffaflık: "bağışın kullanıldı" bildirimi
- [ ] Admin paneli: işletme onayı, komisyon raporu, kötüye kullanım takibi
- [ ] Basılacak QR sticker / rozet üretimi (işletme başına `qrSlug`)

## Teknik

- [ ] API testleri (bakiye eşzamanlılığı, kota, idempotency)
- [ ] CI (GitHub Actions): typecheck + test + web build
- [ ] Mobil derleme ve mağaza yayını (EAS Build; Apple/Google geliştirici hesapları gerekir)
