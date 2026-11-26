# Güncellemeler

Projede yapılan her değişiklik en yeni üstte olacak şekilde buraya yazılır. Saatler İstanbul saatidir.

## 26 Kasım 2026

### 16:58 · Dokümanlar proje klasöründe
- Rakip analizi raporu `docs/rakip-analizi.md` olarak kaydedildi (hangi maddenin yapıldığı işaretli).
- `docs/KOD-DOKUMU.md`: her commit'te değişen dosyaların dökümü; `scripts/kod-dokumu.sh` ile her commit'ten sonra yenilenir.
- Tüm dokümanlar `~/Masaüstü/askıda/docs/` altında: GUNCELLEMELER.md, KOD-DOKUMU.md, rakip-analizi.md, ozellikler/, proje-ozeti.md, yol-haritasi.md.

### Sürüyor: Şeffaflık ve güven özellikleri
Rakip raporunun (Askıda: Benzer uygulamalar ve farklılaşma önerileri) 1, 2, 4, 5 ve 7. eksikleri ile "Bağışım nerede", şeffaflık sayacı ve gönüllülük sertifikası önerileri. Tasarım: [docs/ozellikler/seffaflik-ve-takip-spec.md](ozellikler/seffaflik-ve-takip-spec.md).

### 16:44 · Web giriş ve kayıt
- Web'de `/giris` sayfaları: bağışçı için e-posta + şifre, telefonla SMS kodu, Apple ve Google ile devam et; işletme için giriş ve "İşletmemi kaydet" formu; `/hesabim` sayfası.
- İşletme paneli ortak girişe geçti; giriş yapmamış kişi giriş sayfasına, giriş sonrası panele yönlendiriliyor. Bağışçı hesabı panele giremiyor. Onay bekleyen işletmeye sarı uyarı.
- Bağış formu, giriş yapılmışsa bağışı hesaba bağlıyor.
- Yol haritasına: web oturumunun httpOnly çereze taşınması.

### 16:39 · Mobil giriş ve kayıt + backend
- API: `/auth/otp/request`, `/auth/otp/verify` (SMS kodu, 5 dk geçerli, 60 sn bekleme, saatte 5 istek, 5 hatalı denemede kilit), `/auth/social` (Apple/Google), `/auth/business/register` (vergi no doğrulaması, yeni işletme onay bekler).
- Geliştirme modu: SMS kodu ekranda gösterilir, Apple/Google test e-postasıyla çalışır (`SMS_PROVIDER=mock`, `SOCIAL_AUTH_MODE=mock`; production bunları reddeder).
- Güvenlik düzeltmesi: sosyal giriş işletme/kasiyer hesaplarına bağlanamaz (inceleme sırasında bulunan hesap ele geçirme açığı kapatıldı).
- Mobil: rol seçimi, kullanıcı girişi (E-posta/Telefon sekmeleri, Apple yalnızca iPhone'da), işletme girişi ve kayıt formu, Hesabım ekranı; oturum güvenli depoda (expo-secure-store).

### 16:03 · Harita ve QR
- Web `/noktalar` sayfasında Liste/Harita (Leaflet + OpenStreetMap).
- Mobil "Yakınımda" ekranında Liste/Harita (react-native-maps).
- Mobil "QR okut" ekranı (expo-camera): kapıdaki QR'dan işletme sayfasına.
- İşletme panelinde yazdırılabilir QR sticker.

### 15:55 · Mobil "Yakınımda"
- Konuma göre mesafe (konum gelmezse 5 sn sonra mesafesiz liste), Tümü/Yemek/Giyim filtreleri, askıdaki ürünler ve son saatleri.
- "GİYİM" gibi Türkçe büyük harfler düzeltildi.
- README'ye Linux kurulum adımları; yol haritası ve proje özetine sunumdaki (pitch deck) maddeler.

### 15:45 · "Askıya ekle" ve Linux kurulumu
- İşletme kendi fazla ürününü adet ve son saatle askıya ekleyebiliyor; kasiyer belirli üründen ya da bağış bakiyesinden düşüyor.
- Node 22 kuruldu (Expo SDK 58 için), disk için npm/pnpm önbellekleri temizlendi; mobil `.env` bilgisayarın yerel IP'sine ayarlandı.

### 15:17 · Başlangıç yapısı
- pnpm monorepo: `apps/api` (Fastify + Prisma + PostgreSQL), `apps/web` (Next.js), `apps/mobile` (Expo), `packages/shared` (ortak şemalar).
- Bağış (idempotency anahtarıyla çift kayıt yok), kasiyerin "Askıdan 1 düş" işlemi (bakiye asla eksiye düşmez), ihtiyaç sahibi için günde 1 hak (T.C. no yalnızca HMAC özeti olarak), %6 komisyon.
- Docker'da PostgreSQL (port 5433), 5 demo işletme.
