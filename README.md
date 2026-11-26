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

- **Node.js 22+** (Expo SDK 58 bunu istiyor; bilgisayarda şu an 20 var):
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
| Bağış noktaları listesi, kategori filtresi (Yemek/Giyim) | web `/noktalar`, mobil ana ekran |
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
