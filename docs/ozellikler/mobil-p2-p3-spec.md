# Mobil P2/P3 + animasyonlu giriş — tasarım ve sözleşme

30 Kasım 2026. Kullanıcı "Askıda mobil demo planı"ndaki P2/P3 maddelerinin hepsini ve giriş ekranının daha geçişli/animasyonlu olmasını onayladı.

## API (apps/api) — yeni/eklenen

| Uç | Yanıt / not |
|---|---|
| `GET /me/notification-prefs` · `PUT /me/notification-prefs` | `NotificationPrefs = { types: { DONATION_USED: bool, POOL: bool, DISCOUNT_NEARBY: bool, BADGE: bool, GOAL: bool }, quietHours: { enabled: bool, start: "22:00", end: "08:00" }, dailyDigest: bool }` (User.notificationPrefs Json, varsayılanlar hepsi açık, sessiz saat kapalı, özet kapalı). Bildirim oluştururken tercihlere uyulur: kapalı türler oluşturulmaz; `dailyDigest` açıksa DONATION_USED tek tek değil günde bir "Bugün N askın ulaştı" olarak birleştirilir (aynı gün varsa güncelle). Sessiz saat yalnızca push için anlamlı; şimdilik kaydedilir. |
| `GET /me/badges` | `Badge[] = { key, title, description, earned: bool, earnedAt?, progress: { current, target } }` — İlk askı (1), 10 kişiye ulaştı (10), 50 kişiye ulaştı (50), Kış montu (≥1 giyim), Mahalle dostu (aynı ilçede ≥5), Sadık bağışçı (3 farklı ayda bağış), Havuz kahramanı (aktarım izni açık ≥10 bağış). Rozet kazanılınca BADGE bildirimi (tercihe uyarak). |
| `GET /public/goals` | `NeighborhoodGoal[] = { id, district, title, target, current, unit, endsAt }` — ilçe/ay hedefleri ("Fatih'te bu ay 300 porsiyon"); `current` = o ilçede bu ay ulaşan. Model `Goal { id, district, title, target, month }`; demo tohumuna 2 hedef. Sıralama tablosu YOK. |
| `GET /me/monthly-summary?month=` | Mevcut `/me/report` yeniden kullanılır; ek `districtsMap: { district, lat, lng, units }[]` (mahalle haritası için). |
| `GET /panel/day-summary` (staff) | `{ date, redeemedCount, holdsUsed, holdsExpired, donationsIn, discountRevenueKurus, balanceNow, listingsActive, responseScore }` |
| `responseScore` | Son 30 günde ayırmaların (Hold) teslim oranı: USED / (USED + EXPIRED), 0–100; ayırma yoksa null. Ayrıca `BusinessSummary.responseScore` (herkese açık, "Ayırmaların %92'sini teslim etti"). |
| `POST /panel/listings` fotoğraf | `photoUrl` opsiyonel. Fotoğraf: `POST /panel/uploads` (staff, multipart, yalnızca image/jpeg ve image/png, en fazla 2 MB, sunucuda yeniden adlandırılır, `apps/api/uploads/` altında, `GET /uploads/:file` ile servis edilir, dosya adı rastgele). `ListingSummary.photoUrl`. |

## Mobil (apps/mobile)

**Paket A — animasyonlu giriş, erişilebilirlik, bildirim ayarları, oyunlaştırma, Bağışlarım (B1):**
- **Karşılama ve giriş ekranı animasyonları** (react-native-reanimated, yüklü; yeni paket yok): kaydırmalı sayfalar, sayfa noktaları büyüyüp küçülür, başlık ve görsel giriş animasyonu (fade + translate, kademeli), arka planda yavaşça hareket eden turuncu şekiller, butonlarda basma ölçeklemesi ve haptik (expo-haptics yüklüyse; değilse `npx expo install expo-haptics`), rol kartları sırayla belirir. "Hareketi azalt" sistem ayarı açıksa animasyonlar kapanır (`useReducedMotion`).
- **Erişilebilirlik ayarları** (Hesabım → Görünüm): Büyük yazı (×1.25), Yüksek kontrast, Sade mod (yaşlılar için: büyük butonlar, harita gizli, yalnızca "Yakınımdaki askılar" listesi). `AccessibilityProvider` + `useA11y()`; metin boyutu ölçeği ortak `Text` bileşeninden. Tüm ikon butonlara `accessibilityLabel`, dokunma alanları ≥ 44pt.
- **Bildirim ayarları** ekranı (türler, sessiz saatler, günlük özet).
- **Rozetler ve mahalle hedefleri:** Hesabım'da "Rozetlerim" (kazanılan renkli, kazanılmayan gri + ilerleme), ana sayfada ve Bağışlarım'da ilçe hedefi ilerleme çubuğu.
- **Bağışlarım:** aylık özet kartı (paylaşılabilir), mahalle haritası (react-native-maps, ilçe daireleri).
- Hesabım'da işletme rolleri için "İşletme modu" satırı → `/isletme`.

**Paket B — kasiyer ve işletme modu (B2), `src/app/isletme/*`:**
- Kasiyer ana ekranı: büyük "Kod / QR ile düş" (kamera ile ayırma QR'ı veya 6 haneli kod; telefonsuz için "Kodsuz 1 düş"), bakiye, bugünkü özet (`/panel/day-summary`), yanıt puanı.
- Fazla ürün ekleme sihirbazı: 1) fotoğraf (expo-image-picker; kamera/galeri) 2) ad, adet, diyet etiketleri, beden 3) son saat ve indirimli fiyat 4) önizleme ve yayınla. İlan iptali (sebep seçerek).
- Gün sonu özeti ekranı (paylaşılabilir).
