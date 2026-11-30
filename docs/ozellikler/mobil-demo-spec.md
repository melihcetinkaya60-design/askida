# Mobil demo zenginleştirme — tasarım ve sözleşme

30 Kasım 2026. Kaynak: "Askıda mobil demo planı" araştırması (Too Good To Go, Olio, ShareTheMeal şikâyetleri). Kapsam: **1. adım (tohum verisi + demo rol değiştirici) ve P1 maddeleri**. P2/P3 ve hedefli kampanyalar sonra.

## 1. Veri modeli eklemeleri (apps/api)

| Alan | Açıklama |
|---|---|
| `Business.kind` | `LOKANTA, CORBACI, FIRIN, KAFE, PIDECI, BUFE, GIYIM, COCUK_GIYIM, AYAKKABI` (enum). Kart ikonu ve "Fırın" gibi çipler için. |
| `Business.joinedAt` | "Yeni katıldı" rozeti (son 14 gün). |
| `Listing.dietTags String[]` | `GLUTENSIZ, VEJETARYEN, HELAL, SUTSUZ` |
| `Listing.sizeInfo String?` | Giyim için "5-8 yaş", "M beden". |
| `Listing.cancelledAt DateTime?` + `cancelReason` | İşletme iptal etti; kartta "İptal edildi" ve alternatif. `POST /panel/listings/:id/cancel`. |
| `Role.BENEFICIARY`, `Role.CORPORATE` | Uygulamalı ihtiyaç sahibi (User.beneficiaryId → Beneficiary) ve kurumsal hesap. |
| `Hold` | `{ id, code (6 hane), beneficiaryId, businessId, listingId?, expiresAt (+30 dk), status ACTIVE/USED/EXPIRED/CANCELLED }` — "Senin için 30 dk ayrıldı". Aktif ayırmalar "şu an askıda" sayısından düşülür; kasiyer `POST /panel/redeem {holdCode}` ile tüketir. Kişi başı aynı anda 1 aktif ayırma; günlük kota ayırma anında kontrol edilir. |

`BusinessSummary` ek alanları: `kind`, `isNew`, `status` (`FULL` ≥3 · `LOW` 1–2 · `SOLD_OUT` 0 · `CLOSED` saat dışında · `DISCOUNT` son saat ilanı var), `closesAt` (bugünkü kapanış ISO, null), `availableNow` (aktif ayırmalar düşülmüş), `everUsedUnits` (bugüne kadar ulaşan; şeffaflık satırı). `ListingSummary` ek: `dietTags`, `sizeInfo`, `cancelled: boolean`.

## 2. Yeni uçlar

| Uç | Not |
|---|---|
| `GET /businesses?kind=&diet=&status=` | Mevcut filtrelere ek. |
| `GET /businesses/:id/alternatives` | Aynı kategoride, açık, stoku olan en yakın 3 işletme. |
| `GET /me/quota` (BENEFICIARY) | `{ dailyLimit, usedToday, remaining, activeHold: Hold \| null }` |
| `POST /holds` (BENEFICIARY) `{ businessId, listingId? }` | 201 Hold; stok yoksa 409 + alternatifler. `DELETE /holds/:id` vazgeç. |
| `GET /me/impact-summary` | `{ thisMonthUsed, lastUsedAt, lastDistrict }` — ana sayfadaki etki satırı ("Bıraktığın 2 porsiyon bugün Fatih'te ulaştı · bu ay 14 kişi"). |
| `GET /demo/roles` · `POST /demo/login {role}` | **Yalnızca `DEMO_MODE=true` ve `NODE_ENV !== "production"`** (aksi hâlde 404). 6 demo hesabından birinin token'ı. |
| `GET /demo/clock` · `POST /demo/clock {offsetMinutes}` | Sunucunun "şimdi"sini ileri alır (son saat, kapanış, ayırma süresi anında gösterilsin). Tüm zaman hesapları tek `now()` yardımcısından geçer. |

## 3. Demo tohum verisi (`pnpm --filter @askida/api seed:demo`)

Yalnızca geliştirme ortamında, demo kayıtlarını silip yeniden kurar (gerçek veri yok). Mevcut 5 demo işletmesi bunların içine alınır.
- **12 işletme:** Beyoğlu 6, Fatih 6; esnaf lokantası, çorbacı, fırın, kafe, pideci, büfe, yetişkin ve çocuk giyim, ayakkabıcı. Durumlar en az birer kez: dolu, az kaldı, tükendi, şu an kapalı, son saat indirimli, iptal edilmiş ilan, yeni katıldı. Diyet etiketleri ve giyimde beden/yaş.
- **6 rol:** Bağışçı **Elif** (≈23 bağış, sertifika, 2 aktarılmış bakiye, bildirim geçmişi) · yeni bağışçı **Can** (hiç bağışı yok, boş durumlar) · ihtiyaç sahibi **Ayşe teyze** (telefonsuz; kayıt yok, QR kart kodu) · öğrenci **Mert** (BENEFICIARY, bugünkü kotası dolmuş) · **Hacı Lokantası** sahibi ve kasiyeri · **kurumsal** hesap (50 çalışanlı şirket, aylık rapor).
- **60 günlük geçmiş:** ≈300 bağış ve kullanım, öğle ve akşam yoğunluklu; hikâye izinli olanlar; bakiye tutarlılığı `check:consistency` ile 0 hata.
- Demo hesaplarının şifresi yok; yalnızca `/demo/login` ile girilir.

## 4. Mobil (apps/mobile) — P1

- **Karşılama (ilk açılış):** 3 kısa ekran — Bağış yap / Askıdan al / İşletmeyim. İhtiyaç sahibine "kayıt olmadan da kullanabilirsin" ve QR kart tanıtımı. Konum ve bildirim izni gerekçesiyle, atlanabilir. Bir kez gösterilir.
- **Ana sayfa:** üstte "Merhaba {ad}" ve kişisel etki satırı; kategori çipleri (Tümü, Yemek, Fırın, Giyim) ve diyet çipleri (Glutensiz, Vejetaryen…); yeni kart: ikon (tür), ad, "12 porsiyon · 250 m · 21:00'e kadar", durum rozeti (Ücretsiz / %X son saat / Giyim / Tükendi / Kapalı / Yeni). Tükenen kart soluk ve "Yarın 07:00'de tekrar".
- **Harita:** pin rengi duruma göre, pinin üstünde adet, dokununca alttan açılan kart, "Şu an açık" filtresi, liste/harita geçişi.
- **İşletme detayı:** canlı stok sayacı, diyet etiketleri, son saat geri sayımı, "Yol tarifi" (Apple/Google Haritalar), "Bu işletmede bugüne kadar N porsiyon ulaştı", iptal edilmiş ilan + alternatifler.
- **Bağış akışı:** hızlı tutarlar (1 çorba / 1 menü / 1 mont — işletme türüne göre), komisyon dökümü, bakiye aktarım izni, onay ekranında paylaşılabilir kart. iOS dili (`copy.ts`) korunur.
- **Askıdan alma (BENEFICIARY):** "Senin için 30 dk ayrıldı" (geri sayım + kasada söylenecek 6 haneli kod), kalan günlük hak göstergesi, kota dolunca açıklayıcı ekran, işletme iptal ederse en yakın alternatif.
- **Boş ve hata durumları:** yakında askı yok, kota doldu, konum izni yok, internet yok, işletme iptal etti — her biri bir sonraki adımı göstersin.
- **Demo paneli:** Hesabım'da (ve girişsizken giriş ekranında) "Demo" bölümü — yalnızca API `GET /demo/roles` 200 dönerse görünür: 6 rol arasında tek dokunuş geçiş, demo saatini +30 dk / +1 sa / +3 sa / sıfırla.
