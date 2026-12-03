# Kod dökümü

Her commit'te hangi dosyaların değiştiği. En yeni üstte. Bu dosya `scripts/kod-dokumu.sh` ile otomatik üretilir; elle düzenlemeyin.
Özet açıklamalar için [GUNCELLEMELER.md](GUNCELLEMELER.md).

Toplam commit: 54 · Son güncelleme: 03.12.2026 14:44

## 03.12.2026 14:44 · `c6b2e71` · E-posta doğrulama: iki adımlı kayıt, kod kanalı seçimi (SMS/e-posta), e-posta değiştirme

| Dosya | + | − |
|---|---:|---:|
| `apps/api/.env.example` | 1 | 0 |
| `apps/api/prisma/migrations/20261203120000_email_verification/migration.sql` | 19 | 0 |
| `apps/api/prisma/schema.prisma` | 17 | 2 |
| `apps/api/src/email/provider.ts` | 12 | 0 |
| `apps/api/src/env.ts` | 5 | 2 |
| `apps/api/src/lib/challenge-store.ts` | 6 | 3 |
| `apps/api/src/lib/challenge.test.ts` | 155 | 6 |
| `apps/api/src/lib/challenge.ts` | 72 | 26 |
| `apps/api/src/lib/channel.ts` | 30 | 0 |
| `apps/api/src/lib/login-flow.ts` | 40 | 13 |
| `apps/api/src/lib/verify-effects.ts` | 33 | 0 |
| `apps/api/src/routes/account.ts` | 74 | 27 |
| `apps/api/src/routes/auth.ts` | 65 | 30 |
| `apps/mobile/src/app/ayarlar/guvenlik.tsx` | 66 | 6 |
| `apps/mobile/src/app/ayarlar/profil.tsx` | 26 | 0 |
| `apps/mobile/src/app/giris/dogrula.tsx` | 87 | 15 |
| `apps/mobile/src/components/form.tsx` | 4 | 3 |
| `apps/mobile/src/lib/mfa.ts` | 32 | 6 |
| `apps/web/src/app/giris/dogrula/page.tsx` | 66 | 17 |
| `apps/web/src/app/hesabim/page.tsx` | 101 | 5 |
| `apps/web/src/lib/mfa.ts` | 11 | 14 |
| `apps/web/src/lib/useAuthFlow.ts` | 5 | 3 |
| `docs/GUNCELLEMELER.md` | 6 | 0 |
| `docs/ozellikler/iki-adimli-dogrulama-spec.md` | 10 | 0 |
| `packages/shared/src/index.ts` | 38 | 7 |

## 03.12.2026 14:34 · `9629053` · Kod dökümü güncellendi

| Dosya | + | − |
|---|---:|---:|
| `docs/KOD-DOKUMU.md` | 41 | 1 |

## 03.12.2026 14:34 · `23bc102` · SMS ile hesap doğrulama ve iki adımlı giriş (API, mobil, web)

| Dosya | + | − |
|---|---:|---:|
| `apps/api/prisma/migrations/20261203100000_two_factor/migration.sql` | 35 | 0 |
| `apps/api/prisma/schema.prisma` | 30 | 0 |
| `apps/api/src/lib/challenge-store.ts` | 40 | 0 |
| `apps/api/src/lib/challenge.test.ts` | 251 | 0 |
| `apps/api/src/lib/challenge.ts` | 164 | 0 |
| `apps/api/src/lib/login-flow.ts` | 65 | 0 |
| `apps/api/src/lib/sms-code.ts` | 35 | 0 |
| `apps/api/src/routes/account.ts` | 51 | 2 |
| `apps/api/src/routes/auth.ts` | 152 | 31 |
| `apps/mobile/src/app/_layout.tsx` | 2 | 0 |
| `apps/mobile/src/app/ayarlar.tsx` | 1 | 0 |
| `apps/mobile/src/app/ayarlar/guvenlik.tsx` | 101 | 0 |
| `apps/mobile/src/app/giris/dogrula.tsx` | 168 | 0 |
| `apps/mobile/src/app/giris/isletme-kayit.tsx` | 10 | 28 |
| `apps/mobile/src/app/giris/isletme.tsx` | 6 | 1 |
| `apps/mobile/src/app/giris/kullanici.tsx` | 11 | 2 |
| `apps/mobile/src/components/code-input.tsx` | 100 | 0 |
| `apps/mobile/src/lib/mfa.ts` | 20 | 0 |
| `apps/web/src/app/giris/dogrula/page.tsx` | 156 | 0 |
| `apps/web/src/app/giris/isletme-kayit/page.tsx` | 9 | 21 |
| `apps/web/src/app/giris/kullanici/page.tsx` | 24 | 2 |
| `apps/web/src/app/hesabim/page.tsx` | 72 | 0 |
| `apps/web/src/components/CodeInput.tsx` | 66 | 0 |
| `apps/web/src/lib/mfa.ts` | 51 | 0 |
| `apps/web/src/lib/useAuthFlow.ts` | 14 | 0 |
| `docs/GUNCELLEMELER.md` | 9 | 0 |
| `docs/ios/expo-go-tunel-qr.png` | bin | bin |
| `docs/ozellikler/iki-adimli-dogrulama-spec.md` | 39 | 0 |
| `packages/shared/src/index.ts` | 59 | 11 |

## 03.12.2026 10:10 · `e7dde61` · Kod dökümü güncellendi

| Dosya | + | − |
|---|---:|---:|
| `docs/KOD-DOKUMU.md` | 20 | 1 |

## 03.12.2026 10:10 · `3449649` · Expo tüneli ve API yönlendirmesi: uygulama her ağda çalışır

| Dosya | + | − |
|---|---:|---:|
| `README.md` | 12 | 0 |
| `apps/mobile/.env.example` | 3 | 1 |
| `apps/mobile/metro.config.js` | 47 | 0 |
| `apps/mobile/package.json` | 1 | 0 |
| `apps/mobile/src/lib/api.ts` | 19 | 5 |
| `docs/GUNCELLEMELER.md` | 5 | 0 |
| `docs/ios/expo-go-tunel-qr.png` | bin | bin |
| `pnpm-lock.yaml` | (bağımlılık kilidi) | |

## 03.12.2026 10:02 · `3c9ce5e` · Kod dökümü güncellendi

| Dosya | + | − |
|---|---:|---:|
| `docs/KOD-DOKUMU.md` | 18 | 1 |

## 03.12.2026 10:02 · `6586a87` · Ana sayfa başlangıç paneli; işletme listesi ayrı Yakınımdaki askılar ekranında

| Dosya | + | − |
|---|---:|---:|
| `apps/mobile/src/app/_layout.tsx` | 1 | 0 |
| `apps/mobile/src/app/index.tsx` | 125 | 343 |
| `apps/mobile/src/app/noktalar.tsx` | 456 | 0 |
| `apps/mobile/src/components/hesap/BeneficiaryAccount.tsx` | 1 | 1 |
| `docs/GUNCELLEMELER.md` | 6 | 0 |
| `docs/ios/expo-go-baglanti-qr-guncel.png` | bin | bin |

## 01.12.2026 15:28 · `2ca5746` · Kod dökümü güncellendi

| Dosya | + | − |
|---|---:|---:|
| `docs/KOD-DOKUMU.md` | 21 | 1 |

## 01.12.2026 15:28 · `4fef8fa` · Haritada dükkan seçimi (alttan kart), işletme için haritadan konum seçici

| Dosya | + | − |
|---|---:|---:|
| `apps/api/src/routes/business-panel.ts` | 2 | 2 |
| `apps/mobile/src/app/giris/isletme-kayit.tsx` | 4 | 42 |
| `apps/mobile/src/app/index.tsx` | 2 | 1 |
| `apps/mobile/src/app/isletme/bilgiler.tsx` | 9 | 0 |
| `apps/mobile/src/components/business-map.tsx` | 121 | 37 |
| `apps/mobile/src/components/location-picker.tsx` | 148 | 0 |
| `apps/mobile/src/lib/business-ui.ts` | 1 | 1 |
| `docs/GUNCELLEMELER.md` | 5 | 0 |
| `packages/shared/src/index.ts` | 4 | 0 |

## 01.12.2026 14:52 · `ae3c86d` · Kod dökümü güncellendi

| Dosya | + | − |
|---|---:|---:|
| `docs/KOD-DOKUMU.md` | 17 | 1 |

## 01.12.2026 14:52 · `f633a2f` · Mobil ana sayfa sadeleştirildi: üst çubuk düğmeleri, tek satır filtre, işletmeler hemen başlıyor, yüzen harita düğmesi

| Dosya | + | − |
|---|---:|---:|
| `apps/mobile/src/app/ayarlar/hakkinda.tsx` | 1 | 0 |
| `apps/mobile/src/app/index.tsx` | 282 | 159 |
| `apps/mobile/src/components/business-card.tsx` | 3 | 3 |
| `docs/GUNCELLEMELER.md` | 8 | 0 |
| `docs/ios/expo-go-baglanti-qr-hotspot.png` | bin | bin |

## 01.12.2026 11:10 · `691f6ac` · Kod dökümü güncellendi

| Dosya | + | − |
|---|---:|---:|
| `docs/KOD-DOKUMU.md` | 19 | 1 |

## 01.12.2026 11:10 · `20d1282` · Üst çubuk dokunuşları engellemesin: opak başlık, Geri etiketi, Ayarlar üst çubukta

| Dosya | + | − |
|---|---:|---:|
| `apps/mobile/src/app/_layout.tsx` | 12 | 1 |
| `apps/mobile/src/app/hesabim.tsx` | 31 | 3 |
| `apps/mobile/src/app/index.tsx` | 3 | 1 |
| `apps/mobile/src/components/form.tsx` | 1 | 1 |
| `apps/mobile/src/components/hesap/ui.tsx` | 1 | 10 |
| `apps/mobile/src/components/transition-overlay.tsx` | 2 | 2 |
| `docs/GUNCELLEMELER.md` | 4 | 0 |

## 01.12.2026 11:02 · `02ba8f2` · Kod dökümü güncellendi

| Dosya | + | − |
|---|---:|---:|
| `docs/KOD-DOKUMU.md` | 58 | 1 |

## 01.12.2026 11:02 · `d618616` · Ayarlar ekranı, rol bazlı Hesabım, admin paneli, kasiyer yönetimi, verilerimi indir

| Dosya | + | − |
|---|---:|---:|
| `apps/api/prisma/migrations/20261201120000_settings_admin/migration.sql` | 10 | 0 |
| `apps/api/prisma/migrations/20261201120100_notification_business_review/migration.sql` | 2 | 0 |
| `apps/api/prisma/schema.prisma` | 8 | 0 |
| `apps/api/src/auth.ts` | 29 | 0 |
| `apps/api/src/jobs/seed-demo.ts` | 34 | 1 |
| `apps/api/src/lib/access.test.ts` | 54 | 0 |
| `apps/api/src/lib/access.ts` | 47 | 0 |
| `apps/api/src/lib/demo-accounts.ts` | 1 | 0 |
| `apps/api/src/lib/notify.ts` | 3 | 2 |
| `apps/api/src/lib/user-export.test.ts` | 32 | 0 |
| `apps/api/src/lib/user-export.ts` | 78 | 0 |
| `apps/api/src/routes/account.ts` | 107 | 0 |
| `apps/api/src/routes/admin.ts` | 138 | 0 |
| `apps/api/src/routes/auth.ts` | 2 | 1 |
| `apps/api/src/routes/business-panel.ts` | 66 | 12 |
| `apps/api/src/server.ts` | 4 | 0 |
| `apps/mobile/src/app/_layout.tsx` | 11 | 0 |
| `apps/mobile/src/app/admin/basvurular.tsx` | 78 | 0 |
| `apps/mobile/src/app/admin/index.tsx` | 39 | 0 |
| `apps/mobile/src/app/admin/isletmeler.tsx` | 65 | 0 |
| `apps/mobile/src/app/admin/kurumsal.tsx` | 47 | 0 |
| `apps/mobile/src/app/ayarlar.tsx` | 92 | 0 |
| `apps/mobile/src/app/ayarlar/gizlilik.tsx` | 103 | 0 |
| `apps/mobile/src/app/ayarlar/hakkinda.tsx` | 30 | 0 |
| `apps/mobile/src/app/ayarlar/profil.tsx` | 42 | 0 |
| `apps/mobile/src/app/ayarlar/sifre.tsx` | 72 | 0 |
| `apps/mobile/src/app/hesabim.tsx` | 27 | 217 |
| `apps/mobile/src/app/isletme/bilgiler.tsx` | 113 | 0 |
| `apps/mobile/src/app/isletme/kasiyerler.tsx` | 106 | 0 |
| `apps/mobile/src/components/hesap/AdminAccount.tsx` | 29 | 0 |
| `apps/mobile/src/components/hesap/AdminGate.tsx` | 26 | 0 |
| `apps/mobile/src/components/hesap/BeneficiaryAccount.tsx` | 48 | 0 |
| `apps/mobile/src/components/hesap/CashierAccount.tsx` | 31 | 0 |
| `apps/mobile/src/components/hesap/CorporateAccount.tsx` | 62 | 0 |
| `apps/mobile/src/components/hesap/DeleteAccount.tsx` | 79 | 0 |
| `apps/mobile/src/components/hesap/DonorAccount.tsx` | 34 | 0 |
| `apps/mobile/src/components/hesap/GuestAccount.tsx` | 27 | 0 |
| `apps/mobile/src/components/hesap/OwnerAccount.tsx` | 42 | 0 |
| `apps/mobile/src/components/hesap/ui.tsx` | 189 | 0 |
| `apps/mobile/src/components/isletme/hours-editor.tsx` | 95 | 0 |
| `apps/mobile/src/lib/hesap-types.ts` | 15 | 0 |
| `apps/mobile/src/lib/use-api.ts` | 36 | 0 |
| `docs/GUNCELLEMELER.md` | 8 | 0 |
| `docs/ozellikler/ayarlar-hesabim-spec.md` | 36 | 0 |
| `docs/yol-haritasi.md` | 1 | 1 |
| `packages/shared/src/index.ts` | 150 | 2 |

## 01.12.2026 10:48 · `1e46dde` · Kod dökümü güncellendi

| Dosya | + | − |
|---|---:|---:|
| `docs/KOD-DOKUMU.md` | 16 | 1 |

## 01.12.2026 10:48 · `ee5511b` · Her açılışta marka animasyonu, girişte hoş geldin, çıkışta görüşmek üzere

| Dosya | + | − |
|---|---:|---:|
| `apps/mobile/src/app/_layout.tsx` | 5 | 0 |
| `apps/mobile/src/components/transition-overlay.tsx` | 163 | 0 |
| `apps/mobile/src/lib/auth.tsx` | 15 | 5 |
| `docs/GUNCELLEMELER.md` | 7 | 0 |

## 30.11.2026 12:29 · `807e63c` · Kod dökümü güncellendi

| Dosya | + | − |
|---|---:|---:|
| `docs/KOD-DOKUMU.md` | 17 | 1 |

## 30.11.2026 12:29 · `67b04fa` · Karşılama: yeni sürümü herkese göster, tekrar göster düğmesi, hareketi azalt notu

| Dosya | + | − |
|---|---:|---:|
| `apps/mobile/src/app/hesabim.tsx` | 20 | 0 |
| `apps/mobile/src/app/karsilama.tsx` | 4 | 0 |
| `apps/mobile/src/components/demo-panel.tsx` | 12 | 0 |
| `apps/mobile/src/lib/onboarding.ts` | 10 | 1 |
| `docs/GUNCELLEMELER.md` | 5 | 0 |

## 30.11.2026 12:27 · `ae24b67` · Kod dökümü güncellendi

| Dosya | + | − |
|---|---:|---:|
| `docs/KOD-DOKUMU.md` | 64 | 1 |

## 30.11.2026 12:27 · `69d24ce` · Mobil P2/P3: animasyonlu giriş, erişilebilirlik, bildirim ayarları, rozetler ve hedefler, aylık özet, işletme modu ve fotoğraflı ürün sihirbazı

| Dosya | + | − |
|---|---:|---:|
| `.gitignore` | 3 | 0 |
| `apps/api/package.json` | 4 | 2 |
| `apps/api/prisma/migrations/20261201100000_mobile_p2/migration.sql` | 48 | 0 |
| `apps/api/prisma/schema.prisma` | 31 | 0 |
| `apps/api/src/jobs/pool.ts` | 3 | 2 |
| `apps/api/src/jobs/seed-demo.ts` | 49 | 1 |
| `apps/api/src/lib/badges.test.ts` | 45 | 0 |
| `apps/api/src/lib/badges.ts` | 122 | 0 |
| `apps/api/src/lib/notify.test.ts` | 88 | 0 |
| `apps/api/src/lib/notify.ts` | 119 | 0 |
| `apps/api/src/lib/response-score.test.ts` | 11 | 0 |
| `apps/api/src/lib/response-score.ts` | 37 | 0 |
| `apps/api/src/lib/upload-store.ts` | 19 | 0 |
| `apps/api/src/lib/upload.test.ts` | 30 | 0 |
| `apps/api/src/lib/upload.ts` | 17 | 0 |
| `apps/api/src/routes/business-panel.ts` | 55 | 11 |
| `apps/api/src/routes/businesses.ts` | 6 | 1 |
| `apps/api/src/routes/donations.ts` | 2 | 0 |
| `apps/api/src/routes/engagement.ts` | 60 | 0 |
| `apps/api/src/routes/tracking.ts` | 56 | 29 |
| `apps/api/src/routes/uploads.ts` | 66 | 0 |
| `apps/api/src/server.ts` | 4 | 0 |
| `apps/mobile/app.json` | 8 | 1 |
| `apps/mobile/package.json` | 3 | 0 |
| `apps/mobile/src/app/_layout.tsx` | 6 | 0 |
| `apps/mobile/src/app/bagislarim.tsx` | 7 | 1 |
| `apps/mobile/src/app/bildirim-ayarlari.tsx` | 183 | 0 |
| `apps/mobile/src/app/giris/index.tsx` | 48 | 29 |
| `apps/mobile/src/app/gorunum.tsx` | 48 | 0 |
| `apps/mobile/src/app/hesabim.tsx` | 21 | 4 |
| `apps/mobile/src/app/index.tsx` | 33 | 6 |
| `apps/mobile/src/app/isletme/dus.tsx` | 131 | 0 |
| `apps/mobile/src/app/isletme/gun-sonu.tsx` | 82 | 0 |
| `apps/mobile/src/app/isletme/index.tsx` | 199 | 0 |
| `apps/mobile/src/app/isletme/urun-ekle.tsx` | 275 | 0 |
| `apps/mobile/src/app/karsilama.tsx` | 120 | 30 |
| `apps/mobile/src/app/rozetlerim.tsx` | 112 | 0 |
| `apps/mobile/src/components/business-card.tsx` | 2 | 1 |
| `apps/mobile/src/components/form.tsx` | 1 | 1 |
| `apps/mobile/src/components/goal-progress.tsx` | 75 | 0 |
| `apps/mobile/src/components/isletme/parts.tsx` | 132 | 0 |
| `apps/mobile/src/components/monthly-summary.tsx` | 110 | 0 |
| `apps/mobile/src/components/motion.tsx` | 109 | 0 |
| `apps/mobile/src/components/onboarding-art.tsx` | 88 | 0 |
| `apps/mobile/src/components/themed-text.tsx` | 25 | 0 |
| `apps/mobile/src/components/ui.tsx` | 14 | 4 |
| `apps/mobile/src/lib/a11y.tsx` | 75 | 0 |
| `apps/mobile/src/lib/haptics.ts` | 10 | 0 |
| `docs/GUNCELLEMELER.md` | 11 | 0 |
| `docs/ozellikler/mobil-p2-p3-spec.md` | 30 | 0 |
| `packages/shared/src/index.ts` | 84 | 1 |
| `pnpm-lock.yaml` | (bağımlılık kilidi) | |

## 30.11.2026 12:15 · `80acd2f` · Kod dökümü güncellendi

| Dosya | + | − |
|---|---:|---:|
| `docs/KOD-DOKUMU.md` | 67 | 1 |

## 30.11.2026 12:15 · `71c8519` · Mobil demo: zengin demo verisi, rol değiştirici ve demo saati, ihtiyaç sahibi ayırma akışı, yeni ana sayfa, harita ve işletme detayı

| Dosya | + | − |
|---|---:|---:|
| `apps/api/.env.example` | 1 | 0 |
| `apps/api/package.json` | 1 | 0 |
| `apps/api/prisma/migrations/20261130100000_mobile_demo/migration.sql` | 71 | 0 |
| `apps/api/prisma/schema.prisma` | 62 | 0 |
| `apps/api/src/auth.ts` | 21 | 1 |
| `apps/api/src/env.ts` | 5 | 0 |
| `apps/api/src/jobs/pool.ts` | 2 | 1 |
| `apps/api/src/jobs/seed-demo.ts` | 500 | 0 |
| `apps/api/src/lib/business-status.test.ts` | 31 | 0 |
| `apps/api/src/lib/business-status.ts` | 20 | 0 |
| `apps/api/src/lib/clock.ts` | 32 | 0 |
| `apps/api/src/lib/demo-accounts.ts` | 16 | 0 |
| `apps/api/src/lib/demo-guard.test.ts` | 28 | 0 |
| `apps/api/src/lib/demo-guard.ts` | 4 | 0 |
| `apps/api/src/lib/geo.ts` | 6 | 4 |
| `apps/api/src/lib/holds.test.ts` | 34 | 0 |
| `apps/api/src/lib/holds.ts` | 24 | 0 |
| `apps/api/src/lib/open-row.ts` | 8 | 0 |
| `apps/api/src/lib/opening.test.ts` | 19 | 0 |
| `apps/api/src/lib/opening.ts` | 35 | 0 |
| `apps/api/src/lib/story.ts` | 2 | 1 |
| `apps/api/src/routes/auth.ts` | 1 | 0 |
| `apps/api/src/routes/business-panel.ts` | 52 | 7 |
| `apps/api/src/routes/businesses.ts` | 174 | 75 |
| `apps/api/src/routes/demo.ts` | 53 | 0 |
| `apps/api/src/routes/holds.ts` | 155 | 0 |
| `apps/api/src/routes/public.ts` | 2 | 1 |
| `apps/api/src/routes/reservations.ts` | 3 | 2 |
| `apps/api/src/routes/tracking.ts` | 36 | 2 |
| `apps/api/src/server.ts` | 8 | 1 |
| `apps/mobile/src/app/_layout.tsx` | 5 | 0 |
| `apps/mobile/src/app/ayirma.tsx` | 185 | 0 |
| `apps/mobile/src/app/bagis-tamam.tsx` | 60 | 0 |
| `apps/mobile/src/app/giris/index.tsx` | 2 | 0 |
| `apps/mobile/src/app/hesabim.tsx` | 8 | 2 |
| `apps/mobile/src/app/index.tsx` | 260 | 174 |
| `apps/mobile/src/app/karsilama.tsx` | 111 | 0 |
| `apps/mobile/src/app/kota-doldu.tsx` | 47 | 0 |
| `apps/mobile/src/app/nokta/[id].tsx` | 320 | 171 |
| `apps/mobile/src/app/qr-kart.tsx` | 35 | 0 |
| `apps/mobile/src/components/business-card.tsx` | 59 | 0 |
| `apps/mobile/src/components/business-map.tsx` | 78 | 0 |
| `apps/mobile/src/components/demo-panel.tsx` | 159 | 0 |
| `apps/mobile/src/components/donation-section.tsx` | 102 | 0 |
| `apps/mobile/src/components/ui.tsx` | 114 | 0 |
| `apps/mobile/src/constants/copy.ts` | 15 | 0 |
| `apps/mobile/src/lib/api.ts` | 63 | 7 |
| `apps/mobile/src/lib/business-ui.ts` | 154 | 0 |
| `apps/mobile/src/lib/onboarding.ts` | 38 | 0 |
| `apps/mobile/src/lib/server-time.ts` | 43 | 0 |
| `apps/mobile/src/lib/types-demo.ts` | 27 | 0 |
| `apps/web/src/lib/authUi.ts` | 2 | 0 |
| `docs/GUNCELLEMELER.md` | 9 | 0 |
| `docs/ozellikler/mobil-demo-spec.md` | 48 | 0 |
| `packages/shared/src/index.ts` | 152 | 3 |

## 30.11.2026 11:57 · `429390d` · Kod dökümü güncellendi

| Dosya | + | − |
|---|---:|---:|
| `docs/KOD-DOKUMU.md` | 15 | 1 |

## 30.11.2026 11:57 · `0997cf4` · Node 24'e geçiş, güncelleme günlüğü

| Dosya | + | − |
|---|---:|---:|
| `.nvmrc` | 1 | 1 |
| `README.md` | 1 | 1 |
| `docs/GUNCELLEMELER.md` | 4 | 0 |

## 30.11.2026 11:47 · `eb6179d` · Kod dökümü güncellendi

| Dosya | + | − |
|---|---:|---:|
| `docs/KOD-DOKUMU.md` | 13 | 1 |

## 30.11.2026 11:47 · `6096ef1` · Güncelleme günlüğü: Expo Go iPhone pilotu

| Dosya | + | − |
|---|---:|---:|
| `docs/GUNCELLEMELER.md` | 4 | 0 |

## 30.11.2026 11:30 · `1fdb3a1` · Kod dökümü güncellendi

| Dosya | + | − |
|---|---:|---:|
| `docs/KOD-DOKUMU.md` | 37 | 25 |

## 30.11.2026 11:30 · `b815133` · Güncelleme günlüğü: depo herkese açık

| Dosya | + | − |
|---|---:|---:|
| `docs/GUNCELLEMELER.md` | 6 | 2 |

## 30.11.2026 11:26 · `2af8413` · Kod dökümü güncellendi

| Dosya | + | − |
|---|---:|---:|
| `docs/KOD-DOKUMU.md` | 13 | 1 |

## 30.11.2026 11:26 · `a073ccb` · Güncelleme günlüğü: proje GitHub'da

| Dosya | + | − |
|---|---:|---:|
| `docs/GUNCELLEMELER.md` | 4 | 3 |

## 30.11.2026 11:12 · `2a661eb` · Kod dökümü güncellendi

| Dosya | + | − |
|---|---:|---:|
| `docs/KOD-DOKUMU.md` | 13 | 1 |

## 30.11.2026 11:12 · `b17a158` · Güncelleme günlüğü: GitHub hazırlığı

| Dosya | + | − |
|---|---:|---:|
| `docs/GUNCELLEMELER.md` | 6 | 0 |

## 27.11.2026 18:05 · `7589037` · Kod dökümü güncellendi

| Dosya | + | − |
|---|---:|---:|
| `docs/KOD-DOKUMU.md` | 24 | 1 |

## 27.11.2026 18:05 · `9c8cfb4` · Sayaç: şu an askıda sayısı bağıştan / esnafın eklediği olarak ayrıldı (API, web, mobil)

| Dosya | + | − |
|---|---:|---:|
| `apps/api/src/routes/businesses.ts` | 3 | 1 |
| `apps/api/src/routes/public.ts` | 6 | 2 |
| `apps/mobile/src/app/index.tsx` | 5 | 8 |
| `apps/mobile/src/app/nokta/[id].tsx` | 2 | 0 |
| `apps/web/src/app/q/[slug]/page.tsx` | 3 | 2 |
| `apps/web/src/app/seffaflik/page.tsx` | 3 | 2 |
| `apps/web/src/components/BusinessCard.tsx` | 3 | 2 |
| `apps/web/src/components/BusinessMap.tsx` | 2 | 1 |
| `apps/web/src/components/LiveCounter.tsx` | 14 | 5 |
| `docs/GUNCELLEMELER.md` | 5 | 0 |
| `packages/shared/src/index.ts` | 20 | 7 |
| `pnpm-lock.yaml` | (bağımlılık kilidi) | |

## 27.11.2026 15:21 · `6067e60` · Kod dökümü güncellendi

| Dosya | + | − |
|---|---:|---:|
| `docs/KOD-DOKUMU.md` | 98 | 1 |

## 27.11.2026 15:21 · `2fdee97` · Web iyileştirmeleri: yasal sayfalar, SEO ve paylaşım görselleri, şeffaflık, etki haritası, esnaf vitrini, kurumsal, aylık rapor, filtreler, paylaşım kartları, erişilebilirlik

| Dosya | + | − |
|---|---:|---:|
| `apps/api/package.json` | 1 | 0 |
| `apps/api/prisma/migrations/20261127100000_web_improvements/migration.sql` | 24 | 0 |
| `apps/api/prisma/schema.prisma` | 19 | 0 |
| `apps/api/prisma/seed.ts` | 17 | 1 |
| `apps/api/src/jobs/consistency-check.ts` | 56 | 0 |
| `apps/api/src/lib/geo.ts` | 13 | 0 |
| `apps/api/src/lib/memory.ts` | 39 | 0 |
| `apps/api/src/lib/opening-hours.test.ts` | 42 | 0 |
| `apps/api/src/lib/story.test.ts` | 27 | 0 |
| `apps/api/src/lib/story.ts` | 42 | 0 |
| `apps/api/src/lib/tc.ts` | 5 | 0 |
| `apps/api/src/routes/business-panel.ts` | 18 | 2 |
| `apps/api/src/routes/businesses.ts` | 16 | 4 |
| `apps/api/src/routes/corporate.ts` | 24 | 0 |
| `apps/api/src/routes/donations.ts` | 2 | 1 |
| `apps/api/src/routes/public.ts` | 148 | 0 |
| `apps/api/src/routes/tracking.ts` | 37 | 0 |
| `apps/api/src/server.ts` | 5 | 0 |
| `apps/web/public/file.svg` | 0 | 1 |
| `apps/web/public/globe.svg` | 0 | 1 |
| `apps/web/public/next.svg` | 0 | 1 |
| `apps/web/public/vercel.svg` | 0 | 1 |
| `apps/web/public/window.svg` | 0 | 1 |
| `apps/web/src/app/api/paylas/etki/route.tsx` | 25 | 0 |
| `apps/web/src/app/api/paylas/sertifika/[code]/route.tsx` | 26 | 0 |
| `apps/web/src/app/apple-icon.png` | bin | bin |
| `apps/web/src/app/cerez/page.tsx` | 36 | 0 |
| `apps/web/src/app/error.tsx` | 16 | 0 |
| `apps/web/src/app/esnaf-vitrini/page.tsx` | 42 | 0 |
| `apps/web/src/app/etki-haritasi/page.tsx` | 35 | 0 |
| `apps/web/src/app/favicon.ico` | bin | bin |
| `apps/web/src/app/giris/isletme/page.tsx` | 1 | 1 |
| `apps/web/src/app/gizlilik/page.tsx` | 59 | 0 |
| `apps/web/src/app/global-error.tsx` | 21 | 0 |
| `apps/web/src/app/globals.css` | 15 | 0 |
| `apps/web/src/app/hesabim/bagislar/[id]/makbuz/page.tsx` | 2 | 2 |
| `apps/web/src/app/hesabim/bagislar/page.tsx` | 13 | 2 |
| `apps/web/src/app/hesabim/page.tsx` | 4 | 4 |
| `apps/web/src/app/hesabim/rapor/page.tsx` | 97 | 0 |
| `apps/web/src/app/icon.png` | bin | bin |
| `apps/web/src/app/isletmeler-icin/page.tsx` | 63 | 0 |
| `apps/web/src/app/kullanim-sartlari/page.tsx` | 63 | 0 |
| `apps/web/src/app/kurumsal/CorporateForm.tsx` | 52 | 0 |
| `apps/web/src/app/kurumsal/page.tsx` | 24 | 0 |
| `apps/web/src/app/kvkk/page.tsx` | 69 | 0 |
| `apps/web/src/app/layout.tsx` | 40 | 16 |
| `apps/web/src/app/nasil-calisir/page.tsx` | 77 | 0 |
| `apps/web/src/app/noktalar/NearbyButton.tsx` | 49 | 0 |
| `apps/web/src/app/noktalar/page.tsx` | 55 | 15 |
| `apps/web/src/app/not-found.tsx` | 18 | 0 |
| `apps/web/src/app/opengraph-image.tsx` | 25 | 0 |
| `apps/web/src/app/page.tsx` | 55 | 6 |
| `apps/web/src/app/panel/page.tsx` | 8 | 4 |
| `apps/web/src/app/q/[slug]/DonateForm.tsx` | 9 | 4 |
| `apps/web/src/app/q/[slug]/layout.tsx` | 20 | 0 |
| `apps/web/src/app/q/[slug]/opengraph-image.tsx` | 37 | 0 |
| `apps/web/src/app/q/[slug]/page.tsx` | 1 | 1 |
| `apps/web/src/app/robots.ts` | 9 | 0 |
| `apps/web/src/app/seffaflik/page.tsx` | 89 | 0 |
| `apps/web/src/app/sertifika/[code]/PrintButton.tsx` | 1 | 1 |
| `apps/web/src/app/sertifika/[code]/page.tsx` | 11 | 3 |
| `apps/web/src/app/sitemap.ts` | 19 | 0 |
| `apps/web/src/app/sss/page.tsx` | 52 | 0 |
| `apps/web/src/components/BadgeChip.tsx` | 9 | 0 |
| `apps/web/src/components/BusinessCard.tsx` | 3 | 1 |
| `apps/web/src/components/BusinessMap.tsx` | 2 | 2 |
| `apps/web/src/components/CookieBanner.tsx` | 50 | 0 |
| `apps/web/src/components/Footer.tsx` | 63 | 0 |
| `apps/web/src/components/HeaderNav.tsx` | 49 | 6 |
| `apps/web/src/components/ImpactMap.tsx` | 29 | 0 |
| `apps/web/src/components/ImpactMapLoader.tsx` | 8 | 0 |
| `apps/web/src/components/LegalPage.tsx` | 33 | 0 |
| `apps/web/src/components/LiveCounter.tsx` | 14 | 0 |
| `apps/web/src/components/NotificationBell.tsx` | 2 | 2 |
| `apps/web/src/components/OpenChip.tsx` | 8 | 0 |
| `apps/web/src/components/OpeningHoursEditor.tsx` | 74 | 0 |
| `apps/web/src/components/ReserveButton.tsx` | 2 | 2 |
| `apps/web/src/components/ShareButtons.tsx` | 56 | 0 |
| `apps/web/src/components/StoryList.tsx` | 17 | 0 |
| `apps/web/src/lib/api.ts` | 9 | 0 |
| `apps/web/src/lib/shareImage.tsx` | 53 | 0 |
| `apps/web/src/lib/site.ts` | 8 | 0 |
| `apps/web/src/lib/types.ts` | 1 | 0 |
| `docs/GUNCELLEMELER.md` | 14 | 0 |
| `docs/ozellikler/web-iyilestirmeleri-spec.md` | 42 | 0 |
| `packages/shared/src/index.ts` | 131 | 0 |

## 26.11.2026 17:31 · `c7f509e` · Kod dökümü güncellendi

| Dosya | + | − |
|---|---:|---:|
| `docs/KOD-DOKUMU.md` | 14 | 1 |

## 26.11.2026 17:31 · `c10aa32` · Alan adı araştırması (docs/alan-adi.md)

| Dosya | + | − |
|---|---:|---:|
| `docs/GUNCELLEMELER.md` | 6 | 0 |
| `docs/alan-adi.md` | 115 | 0 |

## 26.11.2026 17:17 · `2c4cb83` · Kod dökümü güncellendi

| Dosya | + | − |
|---|---:|---:|
| `docs/KOD-DOKUMU.md` | 48 | 1 |

## 26.11.2026 17:17 · `7b1fa8d` · iOS hazırlıkları: app.askida yapılandırması, ikon, eas.json, iOS ödeme dili, hesap silme, mağaza dokümanları ve TestFlight kontrol listesi

| Dosya | + | − |
|---|---:|---:|
| `apps/api/prisma/migrations/20261126190000_account_deletion/migration.sql` | 19 | 0 |
| `apps/api/prisma/schema.prisma` | 7 | 4 |
| `apps/api/src/auth.ts` | 11 | 2 |
| `apps/api/src/routes/auth.ts` | 32 | 0 |
| `apps/api/src/routes/tracking.ts` | 2 | 0 |
| `apps/mobile/EAS-README.md` | 18 | 0 |
| `apps/mobile/app.json` | 24 | 5 |
| `apps/mobile/assets/images/android-icon-background.png` | bin | bin |
| `apps/mobile/assets/images/android-icon-foreground.png` | bin | bin |
| `apps/mobile/assets/images/android-icon-monochrome.png` | bin | bin |
| `apps/mobile/assets/images/favicon.png` | bin | bin |
| `apps/mobile/assets/images/icon.png` | bin | bin |
| `apps/mobile/assets/images/splash-icon.png` | bin | bin |
| `apps/mobile/eas.json` | 24 | 0 |
| `apps/mobile/package.json` | 1 | 0 |
| `apps/mobile/scripts/generate-icons.py` | 77 | 0 |
| `apps/mobile/src/app/_layout.tsx` | 5 | 4 |
| `apps/mobile/src/app/bagislarim.tsx` | 5 | 4 |
| `apps/mobile/src/app/giris/index.tsx` | 3 | 2 |
| `apps/mobile/src/app/hesabim.tsx` | 73 | 8 |
| `apps/mobile/src/app/makbuz/[id].tsx` | 2 | 1 |
| `apps/mobile/src/app/nokta/[id].tsx` | 7 | 5 |
| `apps/mobile/src/app/sertifika.tsx` | 2 | 1 |
| `apps/mobile/src/constants/copy.ts` | 46 | 0 |
| `apps/web/src/app/hesabim/page.tsx` | 66 | 0 |
| `apps/web/src/app/sertifika/[code]/page.tsx` | 12 | 0 |
| `docs/GUNCELLEMELER.md` | 10 | 0 |
| `docs/ios-arastirma.md` | 139 | 0 |
| `docs/ios/app-review-notlari.md` | 72 | 0 |
| `docs/ios/app-store-metadata.md` | 131 | 0 |
| `docs/ios/expo-go-baglanti-qr.png` | bin | bin |
| `docs/ios/gizlilik-etiketi.md` | 54 | 0 |
| `docs/ios/testflight-kontrol-listesi.md` | 113 | 0 |
| `docs/yol-haritasi.md` | 13 | 1 |
| `packages/shared/src/index.ts` | 2 | 0 |
| `pnpm-lock.yaml` | (bağımlılık kilidi) | |

## 26.11.2026 17:03 · `d201f67` · Kod dökümü güncellendi

| Dosya | + | − |
|---|---:|---:|
| `docs/KOD-DOKUMU.md` | 59 | 1 |

## 26.11.2026 17:03 · `ba7b3e3` · Şeffaflık ve takip: Bağışım nerede, bildirimler, komisyon şeffaflığı ve sayaçlar, makbuz ve gönüllülük sertifikası, son saat indirimli satış, bakiye havuzu (API, web, mobil)

| Dosya | + | − |
|---|---:|---:|
| `apps/api/package.json` | 3 | 1 |
| `apps/api/prisma/migrations/20261126170000_transparency_tracking/migration.sql` | 124 | 0 |
| `apps/api/prisma/migrations/20261126180000_reservation_business_fk/migration.sql` | 3 | 0 |
| `apps/api/prisma/schema.prisma` | 139 | 45 |
| `apps/api/src/jobs/pool-cli.ts` | 15 | 0 |
| `apps/api/src/jobs/pool.test.ts` | 145 | 0 |
| `apps/api/src/jobs/pool.ts` | 241 | 0 |
| `apps/api/src/lib/locative.test.ts` | 10 | 0 |
| `apps/api/src/lib/possessive.test.ts` | 12 | 0 |
| `apps/api/src/lib/tx.ts` | 36 | 0 |
| `apps/api/src/routes/business-panel.ts` | 50 | 28 |
| `apps/api/src/routes/businesses.ts` | 73 | 11 |
| `apps/api/src/routes/donations.ts` | 77 | 5 |
| `apps/api/src/routes/reservations.ts` | 203 | 0 |
| `apps/api/src/routes/tracking.ts` | 153 | 0 |
| `apps/api/src/server.ts` | 4 | 0 |
| `apps/mobile/.env.example` | 3 | 0 |
| `apps/mobile/src/app/_layout.tsx` | 5 | 0 |
| `apps/mobile/src/app/bagislarim.tsx` | 149 | 0 |
| `apps/mobile/src/app/bildirimler.tsx` | 69 | 0 |
| `apps/mobile/src/app/hesabim.tsx` | 28 | 2 |
| `apps/mobile/src/app/index.tsx` | 43 | 2 |
| `apps/mobile/src/app/makbuz/[id].tsx` | 89 | 0 |
| `apps/mobile/src/app/nokta/[id].tsx` | 147 | 10 |
| `apps/mobile/src/app/rezervasyonlarim.tsx` | 89 | 0 |
| `apps/mobile/src/app/sertifika.tsx` | 75 | 0 |
| `apps/mobile/src/lib/api.ts` | 3 | 0 |
| `apps/mobile/src/lib/format.ts` | 15 | 0 |
| `apps/web/src/app/hesabim/bagislar/[id]/makbuz/page.tsx` | 74 | 0 |
| `apps/web/src/app/hesabim/bagislar/page.tsx` | 114 | 0 |
| `apps/web/src/app/hesabim/bildirimler/page.tsx` | 54 | 0 |
| `apps/web/src/app/hesabim/page.tsx` | 94 | 1 |
| `apps/web/src/app/layout.tsx` | 2 | 2 |
| `apps/web/src/app/panel/page.tsx` | 113 | 13 |
| `apps/web/src/app/q/[slug]/DonateForm.tsx` | 12 | 2 |
| `apps/web/src/app/q/[slug]/page.tsx` | 12 | 5 |
| `apps/web/src/app/sertifika/[code]/PrintButton.tsx` | 9 | 0 |
| `apps/web/src/app/sertifika/[code]/page.tsx` | 61 | 0 |
| `apps/web/src/components/BusinessCard.tsx` | 6 | 4 |
| `apps/web/src/components/BusinessMap.tsx` | 10 | 2 |
| `apps/web/src/components/HeaderNav.tsx` | 2 | 0 |
| `apps/web/src/components/ListingBadge.tsx` | 16 | 0 |
| `apps/web/src/components/NotificationBell.tsx` | 77 | 0 |
| `apps/web/src/components/ReserveButton.tsx` | 79 | 0 |
| `apps/web/src/lib/format.ts` | 6 | 0 |
| `docs/GUNCELLEMELER.md` | 16 | 0 |
| `packages/shared/src/index.ts` | 225 | 7 |

## 26.11.2026 16:57 · `a7a420e` · Kod dökümü güncellendi

| Dosya | + | − |
|---|---:|---:|
| `docs/KOD-DOKUMU.md` | 231 | 0 |

## 26.11.2026 16:57 · `1593610` · Dokümanlar: rakip analizi, kod dökümü betiği

| Dosya | + | − |
|---|---:|---:|
| `docs/GUNCELLEMELER.md` | 5 | 0 |
| `docs/rakip-analizi.md` | 71 | 0 |
| `scripts/kod-dokumu.sh` | 28 | 0 |

## 26.11.2026 16:52 · `9cfca1b` · Güncelleme günlüğü (docs/GUNCELLEMELER.md) ve şeffaflık/takip özellik tasarımı

| Dosya | + | − |
|---|---:|---:|
| `docs/GUNCELLEMELER.md` | 40 | 0 |
| `docs/ozellikler/seffaflik-ve-takip-spec.md` | 60 | 0 |

## 26.11.2026 16:44 · `094b516` · Yol haritası: web oturumunu httpOnly çereze taşı

| Dosya | + | − |
|---|---:|---:|
| `docs/yol-haritasi.md` | 1 | 0 |

## 26.11.2026 16:43 · `c6a88f6` · Web giriş ve kayıt: e-posta, SMS kodu, Apple/Google (geliştirme modu), işletme girişi ve kaydı, Hesabım; panel ortak girişe geçti

| Dosya | + | − |
|---|---:|---:|
| `apps/web/src/app/giris/isletme-kayit/page.tsx` | 153 | 0 |
| `apps/web/src/app/giris/isletme/page.tsx` | 52 | 0 |
| `apps/web/src/app/giris/kullanici/SocialButtons.tsx` | 98 | 0 |
| `apps/web/src/app/giris/kullanici/page.tsx` | 187 | 0 |
| `apps/web/src/app/giris/page.tsx` | 26 | 0 |
| `apps/web/src/app/hesabim/page.tsx` | 96 | 0 |
| `apps/web/src/app/layout.tsx` | 5 | 4 |
| `apps/web/src/app/panel/page.tsx` | 23 | 36 |
| `apps/web/src/app/q/[slug]/DonateForm.tsx` | 3 | 0 |
| `apps/web/src/components/HeaderNav.tsx` | 23 | 0 |
| `apps/web/src/components/Providers.tsx` | 7 | 0 |
| `apps/web/src/lib/auth.tsx` | 106 | 0 |
| `apps/web/src/lib/authUi.ts` | 58 | 0 |
| `apps/web/src/lib/useAuthFlow.ts` | 33 | 0 |

## 26.11.2026 16:39 · `d41bf83` · Yol haritası: giriş sağlayıcıları ve SMS hız sınırı

| Dosya | + | − |
|---|---:|---:|
| `docs/yol-haritasi.md` | 3 | 1 |

## 26.11.2026 16:39 · `003f008` · Giriş ve kayıt: e-posta, telefon (SMS kodu), Apple ve Google (geliştirme modu), işletme kaydı; mobil ekranlar

| Dosya | + | − |
|---|---:|---:|
| `apps/api/.env.example` | 3 | 0 |
| `apps/api/prisma/migrations/20261126140000_auth_methods/migration.sql` | 32 | 0 |
| `apps/api/prisma/schema.prisma` | 19 | 2 |
| `apps/api/src/env.ts` | 8 | 0 |
| `apps/api/src/routes/auth.ts` | 264 | 13 |
| `apps/api/src/routes/business-panel.ts` | 1 | 1 |
| `apps/api/src/server.ts` | 9 | 1 |
| `apps/api/src/sms/provider.ts` | 10 | 0 |
| `apps/mobile/app.json` | 2 | 1 |
| `apps/mobile/package.json` | 2 | 0 |
| `apps/mobile/src/app/_layout.tsx` | 8 | 0 |
| `apps/mobile/src/app/giris/index.tsx` | 41 | 0 |
| `apps/mobile/src/app/giris/isletme-kayit.tsx` | 152 | 0 |
| `apps/mobile/src/app/giris/isletme.tsx` | 45 | 0 |
| `apps/mobile/src/app/giris/kullanici.tsx` | 292 | 0 |
| `apps/mobile/src/app/hesabim.tsx` | 108 | 0 |
| `apps/mobile/src/app/index.tsx` | 15 | 3 |
| `apps/mobile/src/app/nokta/[id].tsx` | 3 | 2 |
| `apps/mobile/src/components/form.tsx` | 172 | 0 |
| `apps/mobile/src/lib/api.ts` | 14 | 3 |
| `apps/mobile/src/lib/auth.tsx` | 93 | 0 |
| `apps/mobile/src/lib/forms.ts` | 29 | 0 |
| `packages/shared/src/index.ts` | 109 | 0 |
| `pnpm-lock.yaml` | (bağımlılık kilidi) | |

## 26.11.2026 16:03 · `0b0643f` · Harita görünümü (web Leaflet/OSM, mobil react-native-maps), mobilde QR okutma, panelde QR sticker

| Dosya | + | − |
|---|---:|---:|
| `apps/mobile/app.json` | 7 | 0 |
| `apps/mobile/package.json` | 2 | 0 |
| `apps/mobile/src/app/_layout.tsx` | 1 | 0 |
| `apps/mobile/src/app/index.tsx` | 68 | 10 |
| `apps/mobile/src/app/tara.tsx` | 86 | 0 |
| `apps/mobile/src/lib/api.ts` | 2 | 0 |
| `apps/web/package.json` | 11 | 6 |
| `apps/web/src/app/noktalar/page.tsx` | 16 | 6 |
| `apps/web/src/app/panel/page.tsx` | 24 | 1 |
| `apps/web/src/components/BusinessMap.tsx` | 40 | 0 |
| `apps/web/src/components/BusinessMapLoader.tsx` | 8 | 0 |
| `pnpm-lock.yaml` | (bağımlılık kilidi) | |

## 26.11.2026 15:55 · `04a7559` · Mobil Yakınımda ekranı (konum, mesafe, kategori filtresi, askıdaki ürünler), dokümanlar

| Dosya | + | − |
|---|---:|---:|
| `.vscode/settings.json` | 5 | 1 |
| `README.md` | 30 | 1 |
| `apps/mobile/app.json` | 7 | 0 |
| `apps/mobile/package.json` | 1 | 0 |
| `apps/mobile/src/app/index.tsx` | 120 | 18 |
| `apps/mobile/src/app/nokta/[id].tsx` | 22 | 4 |
| `apps/mobile/src/lib/api.ts` | 13 | 2 |
| `docs/proje-ozeti.md` | 9 | 0 |
| `docs/yol-haritasi.md` | 16 | 1 |
| `pnpm-lock.yaml` | (bağımlılık kilidi) | |

## 26.11.2026 15:45 · `4cb9ac1` · Askıya ekle: işletme ürün ilanları (API, web paneli), Node 22, mobil .env

| Dosya | + | − |
|---|---:|---:|
| `apps/api/prisma/migrations/20261126124316_listings/migration.sql` | 32 | 0 |
| `apps/api/prisma/schema.prisma` | 30 | 0 |
| `apps/api/prisma/seed.ts` | 9 | 0 |
| `apps/api/src/routes/business-panel.ts` | 51 | 8 |
| `apps/api/src/routes/businesses.ts` | 33 | 7 |
| `apps/mobile/.env.example` | 1 | 0 |
| `apps/web/src/app/panel/page.tsx` | 94 | 6 |
| `apps/web/src/app/q/[slug]/page.tsx` | 16 | 2 |
| `apps/web/src/components/BusinessCard.tsx` | 16 | 3 |
| `packages/shared/src/index.ts` | 36 | 0 |

## 26.11.2026 15:17 · `2a55e73` · Askıda monorepo başlangıç yapısı: API, web, mobil, ortak paket

| Dosya | + | − |
|---|---:|---:|
| `.gitignore` | 10 | 0 |
| `.npmrc` | 2 | 0 |
| `.nvmrc` | 1 | 0 |
| `.vscode/extensions.json` | 8 | 0 |
| `.vscode/settings.json` | 5 | 0 |
| `README.md` | 70 | 0 |
| `apps/api/.env.example` | 8 | 0 |
| `apps/api/package.json` | 30 | 0 |
| `apps/api/prisma/migrations/20261126121240_init/migration.sql` | 142 | 0 |
| `apps/api/prisma/migrations/migration_lock.toml` | 3 | 0 |
| `apps/api/prisma/schema.prisma` | 119 | 0 |
| `apps/api/prisma/seed.ts` | 46 | 0 |
| `apps/api/src/auth.ts` | 46 | 0 |
| `apps/api/src/db.ts` | 2 | 0 |
| `apps/api/src/env.ts` | 18 | 0 |
| `apps/api/src/lib/geo.ts` | 15 | 0 |
| `apps/api/src/lib/password.ts` | 18 | 0 |
| `apps/api/src/lib/tc.ts` | 12 | 0 |
| `apps/api/src/payments/provider.ts` | 20 | 0 |
| `apps/api/src/routes/auth.ts` | 43 | 0 |
| `apps/api/src/routes/business-panel.ts` | 113 | 0 |
| `apps/api/src/routes/businesses.ts` | 62 | 0 |
| `apps/api/src/routes/donations.ts` | 88 | 0 |
| `apps/api/src/server.ts` | 51 | 0 |
| `apps/api/tsconfig.json` | 13 | 0 |
| `apps/mobile/.claude/settings.json` | 5 | 0 |
| `apps/mobile/.gitignore` | 43 | 0 |
| `apps/mobile/.vscode/extensions.json` | 1 | 0 |
| `apps/mobile/.vscode/settings.json` | 7 | 0 |
| `apps/mobile/AGENTS.md` | 41 | 0 |
| `apps/mobile/CLAUDE.md` | 1 | 0 |
| `apps/mobile/LICENSE` | 21 | 0 |
| `apps/mobile/README.md` | 12 | 0 |
| `apps/mobile/app.json` | 42 | 0 |
| `apps/mobile/assets/expo.icon/Assets/expo-symbol 2.svg` | 3 | 0 |
| `apps/mobile/assets/expo.icon/Assets/grid.png` | bin | bin |
| `apps/mobile/assets/expo.icon/icon.json` | 40 | 0 |
| `apps/mobile/assets/images/android-icon-background.png` | bin | bin |
| `apps/mobile/assets/images/android-icon-foreground.png` | bin | bin |
| `apps/mobile/assets/images/android-icon-monochrome.png` | bin | bin |
| `apps/mobile/assets/images/expo-badge-white.png` | bin | bin |
| `apps/mobile/assets/images/expo-badge.png` | bin | bin |
| `apps/mobile/assets/images/expo-logo.png` | bin | bin |
| `apps/mobile/assets/images/favicon.png` | bin | bin |
| `apps/mobile/assets/images/icon.png` | bin | bin |
| `apps/mobile/assets/images/logo-glow.png` | bin | bin |
| `apps/mobile/assets/images/react-logo.png` | bin | bin |
| `apps/mobile/assets/images/react-logo@2x.png` | bin | bin |
| `apps/mobile/assets/images/react-logo@3x.png` | bin | bin |
| `apps/mobile/assets/images/splash-icon.png` | bin | bin |
| `apps/mobile/assets/images/tabIcons/explore.png` | bin | bin |
| `apps/mobile/assets/images/tabIcons/explore@2x.png` | bin | bin |
| `apps/mobile/assets/images/tabIcons/explore@3x.png` | bin | bin |
| `apps/mobile/assets/images/tabIcons/home.png` | bin | bin |
| `apps/mobile/assets/images/tabIcons/home@2x.png` | bin | bin |
| `apps/mobile/assets/images/tabIcons/home@3x.png` | bin | bin |
| `apps/mobile/assets/images/tutorial-web.png` | bin | bin |
| `apps/mobile/eslint.config.js` | 10 | 0 |
| `apps/mobile/package.json` | 45 | 0 |
| `apps/mobile/src/app/_layout.tsx` | 17 | 0 |
| `apps/mobile/src/app/explore.tsx` | 33 | 0 |
| `apps/mobile/src/app/index.tsx` | 75 | 0 |
| `apps/mobile/src/app/nokta/[id].tsx` | 88 | 0 |
| `apps/mobile/src/constants/theme.ts` | 73 | 0 |
| `apps/mobile/src/lib/api.ts` | 28 | 0 |
| `apps/mobile/tsconfig.json` | 20 | 0 |
| `apps/web/.gitignore` | 41 | 0 |
| `apps/web/README.md` | 36 | 0 |
| `apps/web/eslint.config.mjs` | 25 | 0 |
| `apps/web/next.config.ts` | 8 | 0 |
| `apps/web/package.json` | 29 | 0 |
| `apps/web/postcss.config.mjs` | 5 | 0 |
| `apps/web/public/file.svg` | 1 | 0 |
| `apps/web/public/globe.svg` | 1 | 0 |
| `apps/web/public/next.svg` | 1 | 0 |
| `apps/web/public/vercel.svg` | 1 | 0 |
| `apps/web/public/window.svg` | 1 | 0 |
| `apps/web/src/app/favicon.ico` | bin | bin |
| `apps/web/src/app/globals.css` | 11 | 0 |
| `apps/web/src/app/layout.tsx` | 33 | 0 |
| `apps/web/src/app/noktalar/page.tsx` | 45 | 0 |
| `apps/web/src/app/page.tsx` | 71 | 0 |
| `apps/web/src/app/panel/page.tsx` | 136 | 0 |
| `apps/web/src/app/q/[slug]/DonateForm.tsx` | 56 | 0 |
| `apps/web/src/app/q/[slug]/page.tsx` | 33 | 0 |
| `apps/web/src/components/BusinessCard.tsx` | 24 | 0 |
| `apps/web/src/lib/api.ts` | 34 | 0 |
| `apps/web/tsconfig.json` | 27 | 0 |
| `docker-compose.yml` | 18 | 0 |
| `docs/proje-ozeti.md` | 24 | 0 |
| `docs/yol-haritasi.md` | 36 | 0 |
| `package.json` | 17 | 0 |
| `packages/shared/package.json` | 10 | 0 |
| `packages/shared/src/index.ts` | 85 | 0 |
| `packages/shared/tsconfig.json` | 11 | 0 |
| `pnpm-workspace.yaml` | 8 | 0 |
| `pnpm-lock.yaml` | (bağımlılık kilidi) | |

