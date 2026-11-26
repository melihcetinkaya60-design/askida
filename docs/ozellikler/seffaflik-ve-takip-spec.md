# Şeffaflık ve takip özellikleri — tasarım ve API sözleşmesi

Kaynak: rakip raporunun eksikleri 1, 2, 4, 5, 7 ve öneriler "Bağışım nerede", "Şeffaflık sayacı", "Gönüllülük sertifikası". Pilot sırasında yapılacaklar (yönlendirici kodu, hedefli askılar, kurumsal eşleştirme vb.) bu kapsamda değil.

Para her yerde kuruş (Int). Hata gövdesi `{ error: string }`, Türkçe.

## 1. Bağış takibi — "Bağışım nerede"

- `Donation.remainingUnits Int @default(0)`: ödeme alınınca `units` değerine eşitlenir.
- Kasiyer **bağış bakiyesinden** düştüğünde (ilandan değil) aynı işlem içinde o işletmenin en eski `PAID` ve `remainingUnits > 0` bağışından 1 düşülür (FIFO) ve `Redemption.donationId` doldurulur. Uygun bağış yoksa (seed bakiyesi gibi) yalnızca bakiye düşer, `donationId` boş kalır.
- Değişmez: bir işletmede `balanceUnits = Σ remainingUnits` (+ eski seed bakiyesi). Bu kural havuz aktarımında da korunur.
- Bağışçı varsa `Notification` oluşturulur: tür `DONATION_USED`, başlık "Bağışın ulaştı", metin "Bıraktığın {birim} bugün {SS:dd}'de {ilçe}'de bir kişiye ulaştı." (birim: Yemek → "1 porsiyon", Giyim → "1 giyim ürünü"). İhtiyaç sahibi hakkında hiçbir bilgi yok.
- `GET /me/impact` (Bearer) → `{ items: ImpactItem[], usedUnits, totalUnits }`; `ImpactItem = { at, district, businessName, category }`, en yeni üstte, en fazla 100.
- `GET /me/notifications` (Bearer) → `{ items: NotificationItem[], unread }`; `POST /me/notifications/read` `{ ids?: string[] }` (boşsa hepsi).
- Bağış durumu (ortak `donationState(d)`): `ASKIDA` (hiç kullanılmadı), `KISMEN` (bir kısmı ulaştı), `ULASTI` (tamamı ulaştı), `AKTARILDI` (havuzla başka işletmeye aktarıldı). Etiketler: "Askıda", "Kısmen kullanıldı", "Ulaştı", "Aktarıldı". `GET /me/donations` her bağış için `state`, `usedUnits`, `remainingUnits`, `businessName`, `district`, `category`, `pooledTo?` (aktarıldıysa hedef işletme adı) döner.
- Gerçek push bildirimi sonra (Expo push için hesap gerekir); şimdilik uygulama içi bildirim listesi.

## 2. Komisyon şeffaflığı ve şeffaflık sayacı

- Ortak yardımcı `commissionBreakdown(amountKurus) → { amountKurus, commissionKurus, toBusinessKurus }` (%6, kuruşa yuvarlanmış; mevcut `commissionKurus` ile aynı hesap).
- Bağış ekranlarında tutarın altında: "{tutar}'nin {işletmeye}'si doğrudan işletmeye, {komisyon}'si (%6) platformun işletim gideri."
- Komisyon oranı tek yerde (`COMMISSION_RATE`, ileride ayardan); metinler orandan hesaplanır, "%6" sabit yazılmaz.
- `BusinessSummary.stats = { donatedUnits, usedUnits, nowFood, nowClothing }`: bugüne kadar bağışla bırakılan birimler, bunlardan ihtiyaç sahibine ulaşan, ve şu an askıda olan yemek / giyim adedi (bağış bakiyesi işletmenin kategorisine, ilanlar kendi kategorisine sayılır). İşletme sayfası ve kapı QR sayfasında herkese açık sayaç: "42 bırakıldı · 37 ulaştı · şu an 5 porsiyon, 1 giyim askıda" (canlı stok).

## 3. Bağış makbuzu ve gönüllülük sertifikası

- `GET /me/donations/:id/receipt` (Bearer, yalnızca kendi bağışı) → `{ id, createdAt, paidAt, businessName, district, category, units, amountKurus, commissionKurus, toBusinessKurus, usedUnits, remainingUnits, status }`.
- Sertifika: `Certificate { id, code (10 karakter, karışmayan harf/rakam), userId, displayName, totalUnits, usedUnits, districts String[], issuedAt }`.
  - `POST /me/certificates` (Bearer): en az 1 PAID bağışı olan kullanıcı için yeni sertifika üretir (anlık durumla). `displayName` = adın ilk kelimesi + soyadın baş harfi ("Ayşe T."). E-posta/telefon yok.
  - `GET /me/certificates` → kullanıcının sertifikaları.
  - `GET /certificates/:code` (herkese açık doğrulama) → `{ code, displayName, totalUnits, usedUnits, districts, issuedAt }`.
- Makbuz web'de `/hesabim/bagislar/[id]/makbuz` yazdırılabilir sayfa ("PDF olarak kaydet" tarayıcının yazdırmasıyla).
- Kurumsal hesaplar için aylık etki raporu: kurumsal hesap türü henüz yok; pilot sonrası (yol haritasına).
- Web: `/sertifika/[code]` yazdırılabilir sayfa (A4 yatay, "Gönüllülük Sertifikası", QR ile doğrulama bağlantısı). Mobil sertifikayı web adresinde açar.

## 4. Son saat iki aşamalı akış (fazla ürün → önce ücretsiz, sonra indirimli)

- `Listing.discountPriceKurus Int?`, `Listing.discountMinutes Int @default(60)` (işletme seçer: 30/60/90/120). İndirim yalnızca `availableUntil` doluysa verilebilir; indirim penceresi = `availableUntil - discountMinutes` → `availableUntil`.
- Aşamalar: pencereden önce **ücretsiz askıda** (kasiyer ihtiyaç sahibine düşer); pencerede **indirimli satışta** (herkes satın alabilir, kasiyer hâlâ ücretsiz düşebilir — ihtiyaç sahibi önceliklidir).
- `ListingSummary` ek alanları: `discountPriceKurus: number | null`, `phase: "FREE" | "DISCOUNT"`.
- `POST /listings/:id/reserve` (Bearer) `{ quantity (1–5), idempotencyKey }`: yalnızca DISCOUNT aşamasında; ilan adedinden koşullu düşer; sahte ödeme; `Reservation { id, listingId, userId, quantity, amountKurus, commissionKurus, pickupCode (6 haneli), status PAID|PICKED_UP|CANCELLED, idempotencyKey unique, createdAt, pickedUpAt }` → 201 `{ reservation, pickupCode }`.
- `GET /me/reservations` (Bearer); `GET /panel/reservations` (staff, bugünkü); `POST /panel/reservations/pickup` `{ pickupCode }` (staff, yalnızca kendi işletmesi) → PICKED_UP.
- Panel "Askıya ekle" formunda opsiyonel "Son saat indirimli fiyat (TL)" ve süre seçimi. Panelde "Son saat satışları" bölümü: bugünkü rezervasyonlar, teslim kodu girişi ve bugünkü indirimli satış geliri (komisyon düşülmüş).
- Harita ve Yakınımda'da rozetler: yeşil "Ücretsiz askıda", turuncu "Son saat indirimli".

## 5. Bakiye havuzu (boşta kalan bakiye)

- `Donation.poolConsent Boolean @default(true)`: bağış ekranında işaretli kutu "30 gün kullanılmazsa yakındaki ihtiyacın yoğun olduğu bir işletmeye aktarılsın".
- `Donation.pooledFromId String?` (havuzdan gelen yeni bağış kaydı, kaynak bağışı gösterir), `Donation.pooledRemainderKurus Int @default(0)`.
- İş: `pnpm --filter @askida/api pool:run [--dry-run]` (ileride cron). Koşul: PAID, `remainingUnits > 0`, `poolConsent`, `paidAt` 30 günden eski (`POOL_DAYS`, varsayılan 30) ve işletmede son 30 günde hiç kullanım yok.
- Hedef: aynı kategoride, aktif, 3 km içindeki işletmelerden son 30 günde en çok kullanım olan (eşitlikte en yakın). Yoksa aktarılmaz.
- Değer: `remainingUnits × (amountKurus / units)`; hedefte `floor(değer / hedefBirimFiyatı)` birim. 0 ise aktarılmaz. Artan kuruş `pooledRemainderKurus`'ta kaydedilir (şeffaflık için).
- Tek işlemde: kaynak `remainingUnits = 0` ve kaynak `balanceUnits` düşer; hedefte yeni Donation (PAID, aynı bağışçı, `paymentProvider "pool"`, komisyon 0, `idempotencyKey "pool-<kaynakId>"`, `pooledFromId`) ve hedef `balanceUnits` artar. Bağışçıya `POOL_TRANSFER` bildirimi: "{kaynak}'taki kullanılmayan {n} askın, ihtiyacın daha yoğun olduğu {hedef}'e aktarıldı."
- İdempotent: aynı kaynak iki kez aktarılamaz (`idempotencyKey` unique).
- Her iki işletme bilgilendirilir: kaynak ve hedef işletme sahiplerine `POOL_OUT` / `POOL_IN` bildirimi.
- Mantık `src/jobs/pool.ts` içinde saf fonksiyon + test (`node:test`, `pnpm --filter @askida/api test`): uygunluk, hedef seçimi, değer/birim hesabı, idempotency.

## Kapsam dışı (pilot sırasında)

Muhtar/STK yönlendirici kodu, hedefli kampanyalar, gönüllü teslimat, kurumsal eşleştirme ve kurumsal etki raporu.
