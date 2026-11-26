# Bugünden TestFlight'a ve App Store'a — kontrol listesi

Tarih: 26 Kasım 2026. Kim: **siz** = hesap/ödeme/hukuk/kimlik gerektirenler; **Claude** = kod ve belge işleri. ✓ = repoda kontrol edildi, mevcut.

## 0. Şimdi: Expo Go ile pilot (hesapsız, ücretsiz)

1. iPhone'a App Store'dan **Expo Go** kur.
2. Bilgisayar ve iPhone **aynı Wi-Fi**'de olsun; bilgisayarda `pnpm dev:api` ve `pnpm dev:mobile` çalışsın (Node 22).
3. iPhone **kamerasını** `docs/ios/expo-go-baglanti-qr.png` üzerine tut (içerik: `exp://192.168.3.59:8081`), çıkan bağlantıya dokun; Expo Go açılır.
4. API adresi `apps/mobile/.env` içinde `EXPO_PUBLIC_API_URL=http://192.168.3.59:4000` (✓). Bilgisayarın IP'si değişirse hem `.env` hem QR yenilenir; güvenlik duvarında 4000 ve 8081 açık olmalı.

| Expo Go'da çalışır | Expo Go'da çalışmaz |
|---|---|
| Yakınımda (konum), liste, işletme sayfası | Gerçek push bildirimi (iOS için dev build gerekir; Expo Go'da doğrulanamadı) |
| QR okuma (expo-camera), bağış/askıya alma (sahte ödeme), takip, makbuz, sertifika | Apple Pay, Wallet, Widget, Live Activity, App Clip |
| Sosyal giriş (mock modda), SMS (mock) | Universal Links (askida.app/q/...) |
| Haptics, koyu mod, erişilebilirlik | Sign in with Apple'ın gerçek doğrulaması (Expo Go'da kimlik farklı gelir) |

Dikkat: iOS `http://` (şifrelenmemiş) trafiği ATS ile bloklar; Expo Go bu kısıtı gevşetir ve LAN API'si çalışır, ama **TestFlight/App Store build'inde HTTPS zorunlu** (bölüm 5).

## 1. Karar ve hukuk (kodlamadan önce, paralel)

- [ ] **siz:** Avukatla görüş: "ön ödemeli ürün" kurgusu 2860 sayılı Yardım Toplama Kanunu kapsamı dışında mı; gerekirse dernek/vakıf ortaklığı (yol B). Ödeme hizmetleri mevzuatı (6493) ile iyzico/PayTR alt üye işyeri uyumu. Kaynak: [ios-arastirma.md](../ios-arastirma.md) bölüm 2.
- [ ] **siz:** Tüzel kişilik kararı (şahıs/limited şirket). Apple hesabı türü buna bağlı.
- [x] **siz+Claude:** iOS metinlerinde "bağış" yerine "askıya al/ön ödemeli" dili (ürün kararı uygulandı mı kontrolü) — metin taslağı: [app-store-metadata.md](app-store-metadata.md).

## 2. Apple Developer Program ve App Store Connect

- [ ] **siz:** Kayıt: **kurum** hesabı (D-U-N-S numarası gerekir, ücretsiz ama günler sürebilir; satıcı adı şirket unvanı olur) ya da **bireysel** (hızlı; satıcı adı kişi adınız). 99 USD/yıl. 2FA'lı Apple ID. *(Claude hesap açmaz.)*
- [ ] **siz:** App Store Connect > Uygulamalar > Yeni: ad `Askıda`, birincil dil Türkçe, **Bundle ID `app.askida`**, SKU `askida-ios`.
- [x] **Claude:** `apps/mobile/app.json` içine `ios.bundleIdentifier: "app.askida"`, `ios.usesAppleSignIn: true`, `ios.supportsTablet` kararı, `ios.infoPlist` (HTTPS), `buildNumber`. Yapıldı (✓; yalnızca `scheme: "askida"` ve konum/kamera izin metinleri ✓).
- [ ] **siz:** Sertifika/profil: EAS kendi yönetir (`eas credentials`); Apple hesabı girişi sizde.

## 3. EAS kurulumu

| Adım | Kim | Durum |
|---|---|---|
| `npm i -g eas-cli` (veya `pnpm dlx eas-cli`) | siz | [ ] |
| `eas login` (ücretsiz Expo hesabı) | siz | [ ] |
| `eas init` (app.json'a `extra.eas.projectId` ekler) | siz çalıştırır / Claude yapılandırır | [ ] (projectId yok ✗) |
| `eas.json` oluştur: profiller `development` (developmentClient, internal), `preview` (internal), `production` (autoIncrement); env: `EXPO_PUBLIC_API_URL` | Claude | [x] ✓ (`eas.json` var; env henüz yok) |
| `eas device:create` (internal dağıtım için iPhone UDID kaydı; geliştirme/preview için) | siz | [ ] |
| `eas build -p ios --profile development` (dev client; push/Apple girişi testi) | siz | [ ] |
| `eas build -p ios --profile preview` | siz | [ ] |
| `eas build -p ios --profile production` | siz | [ ] |
| `eas submit -p ios` (TestFlight'a yükler; App Store Connect API key veya Apple girişi) | siz | [ ] |

Ücretsiz EAS planı pilot için yeterli (15 iOS derleme, düşük öncelik). Mac gerekmez.

## 4. Uygulama tarafı hazırlık (store öncesi)

| İş | Kim | Durum |
|---|---|---|
| Sign in with Apple (`expo-apple-authentication`) | Claude | ✓ paket var (`~58.0.3`); `usesAppleSignIn` ayarı ✓ (plugin eklendi); API tarafında doğrulama mock |
| API: `DELETE /me` hesap silme | Claude | ✓ (`apps/api/src/routes/auth.ts`, onay `SİL`) |
| Mobil: "Hesabı sil" butonu | Claude | [x] ✓ (mobil + web; `apps/mobile/src/app/hesabim.tsx`) |
| Apple ile girişte token iptali (revoke) | Claude | [ ] |
| Konum amaç metni (WhenInUse) | Claude | ✓; `locationAlways...` kaldırıldı ✓ (bkz. gizlilik-etiketi.md) |
| Kamera amaç metni | Claude | ✓ |
| Uygulama ikonu/splash | Claude | ✓ (PNG ikon seti, `scripts/generate-icons.py`; 1024×1024 opak) |
| Gizlilik: analitik/ATT yok | Claude | ✓ (SDK yok) |
| Erişilebilirlik/koyu mod | Claude | ✓ `userInterfaceStyle: automatic`; VoiceOver etiketleri sürekli iş |
| `expo-notifications` | Claude | [ ] paket yok ✗ |
| Universal Links yapılandırması (`associatedDomains`) | Claude | [ ] ✗ |

## 5. Alan adı, API, HTTPS

- [ ] **siz:** `askida.app` alan adı (yol haritasında "alınacak").
- [ ] **siz:** Üretim barındırma: API + PostgreSQL (Türkiye/AB veri konumu kararı); ortam değişkenleri: `NODE_ENV=production`, `JWT_SECRET`, `TC_HASH_SECRET` (uzun ve rastgele; `TC_HASH_SECRET` sonradan değişmez), `CORS_ORIGINS`.
- [ ] **siz:** `https://api.askida.app` TLS sertifikası (Let's Encrypt/Cloudflare). **ATS: üretim build'i `http://192.168.x` ile çalışmaz.**
- [ ] **Claude:** production `EXPO_PUBLIC_API_URL=https://api.askida.app` (eas.json env).
- [ ] **Claude+siz:** Sunucu erişim logunda `lat/lng` maskeleme; hız sınırlama (SMS için IP başına, refresh token) yol haritasında.

## 6. Gerçek sağlayıcılar

`apps/api/src/env.ts`: `SMS_PROVIDER` ve `SOCIAL_AUTH_MODE` şu an yalnızca `mock` kabul ediyor; production'da mock uygulamayı başlatmıyor (✓ koruma var).

| Sağlayıcı | Kim | Not |
|---|---|---|
| SMS (Netgsm/İleti Merkezi) | siz hesap + Claude entegrasyon | `SMS_PROVIDER` değerleri genişletilecek |
| Apple ile giriş (gerçek JWT/JWKS doğrulaması, `aud` = `app.askida`) | siz Apple hesabı + Claude | `SOCIAL_AUTH_MODE=real` |
| Google ile giriş (OAuth istemcisi, iOS client ID) | siz Google Cloud + Claude | |
| iyzico / PayTR (alt üye işyeri, webhook, idempotency) | siz sözleşme + Claude | Apple Pay/mobil SDK desteğini sağlayıcıdan **yazılı** sor |
| Push (APNs anahtarı: Apple Developer > Keys > APNs `.p8`; EAS `eas credentials` ile yükler) | siz anahtar / Claude `expo-notifications` | Fiziksel cihaz, dev build şart; arka uçta push token kaydı + gönderim |
| Universal Links: `https://askida.app/.well-known/apple-app-site-association` (içerik `applinks`: `/q/*`), `associatedDomains: ["applinks:askida.app"]` | Claude dosya + kod, siz alan adına yayın | `scheme: askida` mevcut ✓; Expo Go'da çalışmaz |

## 7. Mağaza içeriği

- [ ] Metinler (ad, alt başlık, açıklama, anahtar kelime): [app-store-metadata.md](app-store-metadata.md) — **Claude hazırladı ✓**, siz onaylayın.
- [ ] Gizlilik politikası URL canlı (`askida.app/gizlilik`): taslak [gizlilik-etiketi.md](gizlilik-etiketi.md) — **siz+hukukçu**, Claude web sayfasını yapar.
- [ ] App Privacy etiketi Connect'te doldur — **siz** (cevaplar hazır).
- [ ] Destek URL (`askida.app/destek`) — Claude sayfa, siz alan adı.
- [ ] 6 ekran görüntüsü (6.9" ve 6.5") — **siz** TestFlight build'inden çekersiniz, Claude altyazı/çerçeve hazırlar.
- [ ] Yaş derecelendirmesi formu (4+ beklenir), ihracat uyumluluğu (yalnızca standart HTTPS → "muaf").
- [ ] App Review Notes + demo hesaplar: [app-review-notlari.md](app-review-notlari.md) — **siz** gerçek değerleri girer.

## 8. TestFlight

1. [ ] `eas submit -p ios` ile ilk build yüklenir; Connect'te "işleniyor" bekle (10-30 dk).
2. [ ] **İç test (hızlı, inceleme yok):** Connect kullanıcıları (en çok 100) ekle, TestFlight uygulamasından kur.
3. [ ] **Dış test:** dış grup + genel bağlantı; ilk build için **Beta App Review** (genelde 1-2 gün); test bilgileri ve demo hesap girilir.
4. [ ] Pilot geri bildirimi, hata düzeltme, yeni build.

## 9. App Store gönderimi

- [ ] Hukuki yapı kararı tamam, gerçek ödeme + SMS + Apple/Google giriş canlı, HTTPS API, hesap silme + token iptali çalışıyor.
- [ ] Connect'te sürüm: build seç, metinler, ekran görüntüleri, gizlilik etiketi, review notları, yaş, fiyat (Ücretsiz), ülkeler (Türkiye).
- [ ] "İncelemeye gönder"; ret gelirse [app-review-notlari.md](app-review-notlari.md) bölüm 3'e göre cevap.
- [ ] Sürüm yayın seçeneği: manuel/otomatik; pilot için manuel önerilir.

## Sıra özeti

hukuk kararı → Apple hesabı (D-U-N-S varsa erken başlatın) → bundle id + `eas init` → development build → hesap silme/push/Universal Links kodu → alan adı + HTTPS API → gerçek sağlayıcılar → TestFlight iç → dış → App Store.
