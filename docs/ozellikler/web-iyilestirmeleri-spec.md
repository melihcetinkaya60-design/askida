# Web iyileştirmeleri — tasarım ve API sözleşmesi

27 Kasım 2026. Kullanıcı 15 önerinin hepsini onayladı. Para kuruş (Int), hata gövdesi `{ error }` Türkçe. İhtiyaç sahibi hakkında hiçbir veri hiçbir yerde gösterilmez.

## Yeni API uçları (apps/api)

| Uç | Yanıt | Not |
|---|---|---|
| `GET /public/stats` | `PublicStats = { donatedUnits, usedUnits, nowUnits, totalAmountKurus, toBusinessKurus, commissionKurus, businessCount, donorCount, districts: { district, donatedUnits, usedUnits }[], updatedAt }` | Yalnızca aktif işletmeler ve PAID bağışlar. Bellek içi 60 sn önbellek. |
| `GET /public/impact-map` | `ImpactMapItem[] = { district, lat, lng, usedUnits, donatedUnits, businessCount }` | İlçe merkezi = o ilçedeki aktif işletmelerin koordinat ortalaması. Mahalle verisi yok, ilçe düzeyinde. |
| `GET /public/stories?limit=10` | `Story[] = { id, at, district, category, text }` | Yalnızca `Donation.storyConsent = true` bağışlardan yapılan kullanımlar; **en az 2 saat önceki** kullanımlar; zaman gün dilimine yuvarlanır ("bu sabah", "öğleden sonra", "dün akşam"). Metin şablondan: "{gün dilimi} {ilçe+locative} biri sıcak bir porsiyon aldı." / "... biri ihtiyacı olan bir giyim ürününe kavuştu." |
| `GET /public/top-businesses?period=month` | `TopBusiness[] = { id, name, district, category, qrSlug, usedUnits, badge }` | Bu ay (İstanbul saati) en çok askı ulaştıran 10 aktif işletme, en az 1. `badge`: 50+ "Altın Askı", 20+ "Gümüş Askı", 5+ "Bronz Askı", altı null. |
| `GET /businesses?openNow=1&discount=1` | mevcut + filtre | `BusinessSummary.openNow: boolean \| null` (saat girilmemişse null). `discount=1`: DISCOUNT aşamasında ilanı olanlar. |
| `PATCH /panel/business` (staff, yalnızca BUSINESS_OWNER) | `{ openingHours }` | `Business.openingHours Json?` biçimi `{ mon: [["09:00","22:00"]], tue: [...], ... }`, gece yarısını geçen aralık desteklenir ("18:00","02:00"). Doğrulama shared'da `openingHoursSchema`. |
| `POST /corporate-inquiries` | 201 `{ id }` | `{ companyName, contactName, email, phone?, estimatedMonthlyUnits?, message }`; tablo `CorporateInquiry`; IP başına saatte 5 (bellek içi); e-posta gönderilmez. |
| `GET /me/report?month=YYYY-MM` (Bearer) | `MonthlyReport = { month, donatedUnits, usedUnits, amountKurus, commissionKurus, districts: string[], businesses: { name, district, units }[] }` | Bağışçının aylık etki raporu (kurumsal CSR için de). |

- `Donation.storyConsent Boolean @default(false)`; `createDonationSchema.storyConsent` opsiyonel.
- Shared'a tipler: `PublicStats`, `ImpactMapItem`, `Story`, `TopBusiness`, `MonthlyReport`, `OpeningHours`, `openingHoursSchema`, `isOpenAt(hours, date)` (İstanbul saati), `corporateInquirySchema`.

## Web sayfaları (apps/web)

**Paket 1 — temel ve içerik (B1):**
- `/kvkk`, `/gizlilik`, `/kullanim-sartlari`, `/cerez` (veri sorumlusu bilgileri yer tutucu, `docs/ios/gizlilik-etiketi.md` ile tutarlı). Çerez bildirimi: yalnızca zorunlu depolama (oturum), analitik yok; "Tamam" ile kapanan bant.
- Site geneli metadata, Open Graph ve Twitter kartı; `app/opengraph-image.tsx` (next/og) ve `/q/[slug]` için dinamik paylaşım görseli; `sitemap.ts` (statik sayfalar + aktif işletmeler), `robots.ts` (`/panel`, `/hesabim`, `/giris` hariç).
- `not-found.tsx`, `error.tsx`, `global-error.tsx`.
- `public/` içindeki şablon SVG'leri silinir; `app/icon.png` ve `app/apple-icon.png` Askıda ikonundan (`apps/mobile/assets/images/icon.png`), `favicon.ico` yenilenir.
- `/isletmeler-icin`, `/nasil-calisir` (bağışçı / işletme / ihtiyaç sahibi), `/sss`.
- Erişilebilirlik: "İçeriğe geç" bağlantısı, görünür odak halkaları, form etiketleri, renk kontrastı (AA), `lang="tr"`, görsellerde alt metin, haritada klavye alternatifi (liste).
- Üst menü ve alt bilgi bağlantıları: Bağış noktaları, Nasıl çalışır, İşletmeler için, Şeffaflık, Etki haritası, Esnaf vitrini, Kurumsal, SSS, yasal sayfalar.

**Paket 2 — veri ve öne çıkaranlar (B2):**
- Anasayfa: canlı etki sayacı (`/public/stats`), son hikâyeler (`/public/stories`), esnaf vitrininden 3 işletme.
- `/seffaflik`: toplamlar, para dağılımı (işletmeye / komisyon), ilçe tablosu, hikâyeler, "nasıl hesaplıyoruz" açıklaması.
- `/etki-haritasi`: Leaflet, ilçe başına daire (büyüklük = ulaşan askı), liste alternatifi.
- `/esnaf-vitrini`: bu ayın rozetli işletmeleri.
- `/kurumsal`: kurumsal bağış anlatımı + başvuru formu (`/corporate-inquiries`).
- `/hesabim/rapor?ay=YYYY-MM`: yazdırılabilir aylık etki raporu.
- `/noktalar`: "Şu an açık", "Son saat indirimli", "Bana en yakın" (tarayıcı konumu) filtreleri; liste ve haritada.
- Paylaşım kartları: `app/api/paylas/sertifika/[code]/route.tsx` ve `app/api/paylas/etki/route.tsx` (next/og, 1080×1920, Instagram hikâyesi); sertifika sayfasında ve Bağışlarım'da "Hikâye görseli indir" ve Web Share API ile "Paylaş".
- Bağış formunda "Bağışım ulaştığında anonim hikâye olarak paylaşılabilir" kutusu (varsayılan kapalı) → `storyConsent`.
- Panelde çalışma saatleri düzenleyici (yalnızca işletme sahibi).
