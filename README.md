# Askıda

Gıda ve giyimde dijital sosyal yardım platformu. Bağışçı bir lokanta ya da giyim mağazasına "askıda"
porsiyon/ürün bırakır, işletmenin bakiyesi artar; ihtiyaç sahibi kapıdaki Askıda tabelasını görüp
kasiyere söyler, kasiyer tek tuşla bakiyeden düşer. Telefonu olmayan kişiden hiçbir kayıt istenmez.

## Yapı

```
askıda/
├── apps/
│   ├── api/       Backend — Node.js + Fastify + Prisma + PostgreSQL
│   ├── web/       Web sitesi — Next.js (tanıtım, bağış noktaları, QR bağış sayfası, kasiyer paneli)
│   └── mobile/    Mobil uygulama — Expo / React Native (iOS + Android)
├── packages/
│   └── shared/    Ortak tipler, doğrulama şemaları (zod), komisyon ve T.C. kontrolü
├── docs/          Proje özeti, mimari notlar, yol haritası
└── docker-compose.yml   Yerel PostgreSQL
```

Her şey TypeScript; web, mobil ve backend aynı `@askida/shared` sözleşmelerini kullanır.

## Gereksinimler

- **Node.js 24+** (context-mode eklentisi 24.15+ istiyor; proje 22+ ile de çalışır) (Expo SDK 58 bunu istiyor; bilgisayarda şu an 20 var):
  `nvm install 22 && nvm use 22`
- pnpm (kurulu), Docker (kurulu)

## İlk kurulum

```bash
pnpm install
pnpm db:up                         # PostgreSQL'i Docker'da başlatır (port 5433)
cp apps/api/.env.example apps/api/.env   # (zaten oluşturuldu; gizli anahtarlar rastgele üretildi)
pnpm db:migrate                    # tabloları oluşturur
pnpm db:seed                       # 5 demo işletme + kasiyer hesapları
```

## Çalıştırma (üç ayrı terminal)

```bash
pnpm dev:api      # http://localhost:4000   (sağlık: /health)
pnpm dev:web      # http://localhost:3000
pnpm dev:mobile   # Expo; telefonda Expo Go ile QR'ı okutun
```

Telefonda denerken `localhost` telefonun kendisidir. `apps/mobile/.env` dosyasına bilgisayarın
yerel IP'sini yazın: `EXPO_PUBLIC_API_URL=http://192.168.1.x:4000`. Ayrıca `apps/api/.env`
içindeki `CORS_ORIGINS`'e gerekirse adres ekleyin.

**Demo kasiyer:** `kasiyer1@askida.local` / `kasiyer123` → http://localhost:3000/panel

## Şu an çalışanlar

| Özellik | Nerede |
|---|---|
| Bağış noktaları listesi, kategori filtresi (Yemek/Giyim) | web `/noktalar` |
| "Yakınımda": konuma göre mesafe, kategori filtresi, askıdaki ürünler | mobil ana ekran |
| "Askıya ekle": işletme fazla ürününü adet ve isteğe bağlı bitiş saatiyle ekler; kasiyer belirli üründen ya da bağış bakiyesinden düşer | web `/panel` |
| QR sticker sayfası: bakiye görme + uygulamasız bağış | web `/q/<slug>` |
| Mobilden bağış | mobil `nokta/[id]` |
| Kasiyer paneli: bakiye, "Askıdan 1 düş", son bağışlar | web `/panel` |
| Bağışçı kaydı / girişi (JWT) | API `/auth/*` |
| İhtiyaç sahibi tek seferlik kayıt, günlük kota (günde 1) | API `/beneficiaries`, `/panel/redeem` |
| %6 komisyon hesabı | `packages/shared` |

Güvenlik/tutarlılık önlemleri: bakiye veritabanında `CHECK >= 0` ile korunur ve eşzamanlı kasiyer
işlemlerinde eksiye düşmez; bağışlar idempotency anahtarıyla çift kaydedilmez; T.C. no yalnızca
HMAC özeti olarak saklanır, işletmeye gösterilmez ve loglara yazılmaz; ödeme şimdilik sahte
sağlayıcıyla alınır (kart bilgisi hiçbir zaman sunucuya gelmez).

Sıradaki işler için [docs/yol-haritasi.md](docs/yol-haritasi.md).

## Linux'ta geliştirme

```bash
nvm install 22 && nvm use 22      # repoda .nvmrc var; `nvm use` yeterli
pnpm db:up                        # PostgreSQL Docker'da, port 5433
```

**Android emülatör** (AVD adı `BAK_API34`):

```bash
~/Android/Sdk/emulator/emulator -avd BAK_API34 &
pnpm dev:mobile                   # Expo açılınca terminalde `a` tuşuna basın
```

**Gerçek telefon (Expo Go):** Telefon ve bilgisayar aynı Wi-Fi ağında olmalı.
Bilgisayarın IP'sini `hostname -I` ile bulun ve `apps/mobile/.env` dosyasına yazın:

```
EXPO_PUBLIC_API_URL=http://<bilgisayar-IP>:4000
```

Telefon bağlanamazsa güvenlik duvarı (ufw) 4000 ve 8081 portlarını engelliyor olabilir:

```bash
sudo ufw allow 4000,8081/tcp
```

**Tünel ile çalıştırma (her ağda, ör. mobil veri):** `@expo/ngrok` devDependency olarak kurulu.

```bash
cd apps/mobile && npx expo start --tunnel --port 8081
```

`apps/mobile/.env` içinde `EXPO_PUBLIC_API_URL=auto` olmalı: uygulama API adresini yüklendiği Metro adresinden türetir
(`https://<...>.on.expo.app/api`). Metro (`metro.config.js`, yalnızca geliştirmede) `/api/*` isteklerini yerel API'ye
(127.0.0.1:4000, `/api` öneki silinerek) aktarır; yüklenen fotoğraflar da aynı yoldan gelir. Tünel adresi Expo hesabına
göre sabittir (`exp://c-<kullanıcı>-<kod>.on.expo.app`), Expo Go'da bir kez açmak yeter. Gizlilik: tüm trafik
(API istekleri dahil) Expo'nun tünel servisinden geçer; yalnızca geliştirme içindir, gerçek kullanıcı verisiyle kullanmayın.
